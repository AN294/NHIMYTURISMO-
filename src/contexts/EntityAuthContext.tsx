import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from 'react';
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { clearEntitySubCache, invalidatePublicDirectoryCache } from '../lib/cacheInvalidation';
import { isValidAngolaCoordinates } from '../lib/geocoding';
import {
  clearPendingEntityInviteToken,
  readPendingEntityInviteToken,
  sha256Hex,
} from '../lib/inviteHelpers';
import { hasValidDoorPhotoUrl } from '../lib/entityStateMachine';
import { buildInitialHealthEntityFields, extractHealthSyncFields } from '../lib/healthHelpers';
import {
  buildInitialTransportEntityFields,
  extractTransportSyncFields,
} from '../lib/transportHelpers';
import {
  updateBookingStatusTransactionally,
  type BookingStatusTransitionResult,
} from '../lib/bookingService';
import { deleteEntityStorageFileIfOwned } from '../lib/entityMediaStorage';
import {
  computeAnonymousComparativeInsights,
  computePromotionPrice,
  expandDateRangeIso,
  withNetworkTimeout,
  type ComparativeInsightsResult,
} from '../lib/entityFaseCHelpers';
import {
  AvailabilityStatus,
  BookingStatus,
  CategorySlug,
  DirectConversationDoc,
  EntityBookingDoc,
  EntityCalendarSlotDoc,
  EntityCatalogItemDoc,
  EntityProfileDoc,
  EntityPromotionDoc,
  EntityReviewDoc,
  EntityStaffAuditLogDoc,
  EntityStaffInviteDoc,
  EntityStaffRoleLabel,
  HealthSubcategory,
  PromotionAvailabilityRule,
  PromotionKind,
  PromotionPriceRuleType,
  PublicEntityDoc,
  SharedBookingDoc,
  TransportServiceType,
  UserAccountDoc,
  VerifiedReviewDoc,
} from '../types';

interface CreateEntityPayload {
  name: string;
  category: CategorySlug;
  healthSubcategory?: HealthSubcategory;
  transportServiceType?: TransportServiceType;
  primaryProvinceId: string;
  municipality: string;
  referencePoint: string;
  basePriceAoa: number;
}

export interface SavePromotionPayload {
  id?: string;
  title: string;
  kind: PromotionKind;
  startDate: string;
  endDate: string;
  serviceItemId: string;
  serviceLabel: string;
  priceRuleType: PromotionPriceRuleType;
  ruleValue: number;
  availabilityStatus: PromotionAvailabilityRule;
  conditions: string;
  active: boolean;
}

export interface ApplyPromotionResult {
  appliedDays: number;
  skippedOccupiedDays: number;
}

interface EntityAuthContextValue {
  authUser: User | null;
  authReady: boolean;
  userAccount: UserAccountDoc | null;
  entityProfile: EntityProfileDoc | null;
  isStaffMember: boolean;
  staffAccessRevoked: boolean;
  staffAuditLogs: EntityStaffAuditLogDoc[];
  catalogItems: EntityCatalogItemDoc[];
  bookings: EntityBookingDoc[];
  conversations: DirectConversationDoc[];
  totalUnreadMessages: number;
  calendarSlots: EntityCalendarSlotDoc[];
  promotions: EntityPromotionDoc[];
  reviews: EntityReviewDoc[];
  loadingData: boolean;
  roleMismatchError: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  clearMustChangePassword: () => Promise<void>;
  logout: () => Promise<void>;
  createInitialEntityProfile: (payload: CreateEntityPayload) => Promise<void>;
  updateEntityProfile: (patch: Partial<EntityProfileDoc>) => Promise<void>;
  addCatalogItem: (item: Omit<EntityCatalogItemDoc, 'id' | 'entityId' | 'ownerUid'>) => Promise<void>;
  updateCatalogItem: (itemId: string, patch: Partial<Omit<EntityCatalogItemDoc, 'id' | 'entityId' | 'ownerUid' | 'itemType'>>) => Promise<void>;
  deleteCatalogItem: (itemId: string) => Promise<void>;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => Promise<BookingStatusTransitionResult>;
  saveCalendarSlot: (slot: {
    date: string;
    serviceItemId: string;
    serviceLabel: string;
    status: AvailabilityStatus;
    priceAoa: number;
    note?: string;
  }) => Promise<void>;
  replyToReview: (reviewId: string, replyText: string) => Promise<void>;
  // Fase C - Item 16: Multiutilizador (máx. 1 gerente/receção)
  inviteStaffMember: (payload: {
    email: string;
    displayName: string;
    roleLabel: EntityStaffRoleLabel;
  }) => Promise<void>;
  revokeStaffMember: () => Promise<void>;
  // Fase C - Item 17: Insights Comparativos Anónimos
  fetchComparativeInsights: () => Promise<ComparativeInsightsResult>;
  // Fase C - Item 19: Promoções & Sazonalidade
  savePromotion: (payload: SavePromotionPayload) => Promise<void>;
  deletePromotion: (promoId: string) => Promise<void>;
  applyPromotionToCalendar: (
    promo: EntityPromotionDoc,
    skipOccupiedDates: boolean
  ) => Promise<ApplyPromotionResult>;
  // Fase C - Item 20: Notificações em tempo real (estado lido por utilizador e entidade)
  notificationReadIds: string[];
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: (notificationIds: string[]) => Promise<void>;
  // Fase C - Item 21: Edição em lote por intervalo e eliminação direta no calendário
  batchUpdateCalendarSlots: (payload: {
    startDate: string;
    endDate: string;
    serviceItemId: string;
    serviceLabel: string;
    status: AvailabilityStatus;
    priceAoa?: number | null;
    note?: string;
    skipOccupiedDates: boolean;
  }) => Promise<{ updatedDays: number; skippedOccupiedDays: number }>;
  deleteCalendarSlot: (slotId: string) => Promise<void>;
  // Fase D - Item 24: Paginação real (cursor startAfter) em reservas e avaliações
  bookingsHasMore: boolean;
  bookingsLoadingMore: boolean;
  loadMoreBookings: () => Promise<void>;
  reviewsHasMore: boolean;
  reviewsLoadingMore: boolean;
  loadMoreReviews: () => Promise<void>;
}

const EntityAuthContext = createContext<EntityAuthContextValue | null>(null);

export const EntityAuthProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userAccount, setUserAccount] = useState<UserAccountDoc | null>(null);
  const [entityProfile, setEntityProfile] = useState<EntityProfileDoc | null>(null);
  const [catalogItems, setCatalogItems] = useState<EntityCatalogItemDoc[]>([]);
  const [bookings, setBookings] = useState<EntityBookingDoc[]>([]);
  const [conversations, setConversations] = useState<DirectConversationDoc[]>([]);
  const [calendarSlots, setCalendarSlots] = useState<EntityCalendarSlotDoc[]>([]);
  const [promotions, setPromotions] = useState<EntityPromotionDoc[]>([]);
  const [staffAuditLogs, setStaffAuditLogs] = useState<EntityStaffAuditLogDoc[]>([]);
  const [reviews, setReviews] = useState<EntityReviewDoc[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [roleMismatchError, setRoleMismatchError] = useState(false);
  const [staffAccessRevoked, setStaffAccessRevoked] = useState(false);
  const [notificationReadIds, setNotificationReadIds] = useState<string[]>([]);
  const [bookingsHasMore, setBookingsHasMore] = useState(false);
  const [bookingsLoadingMore, setBookingsLoadingMore] = useState(false);
  const bookingsCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const extraSharedBookingsRef = useRef<EntityBookingDoc[]>([]);

  const [reviewsHasMore, setReviewsHasMore] = useState(false);
  const [reviewsLoadingMore, setReviewsLoadingMore] = useState(false);
  const reviewsCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const extraSharedReviewsRef = useRef<EntityReviewDoc[]>([]);

  const isStaffMember = userAccount?.role === 'entity_staff';

  const appendStaffAuditLog = async (
    entityId: string,
    payload: {
      actorRole: 'owner' | 'staff';
      actionType: string;
      targetEmail: string;
      summary: string;
    }
  ) => {
    if (!authUser) return;
    const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      await setDoc(doc(db, 'entities', entityId, 'staffAuditLogs', logId), {
        id: logId,
        entityId,
        actorUid: authUser.uid,
        actorEmail: (authUser.email || 'conta@nhimy.ao').slice(0, 160),
        actorRole: payload.actorRole,
        actionType: payload.actionType.slice(0, 60),
        targetEmail: payload.targetEmail.slice(0, 160),
        summary: payload.summary.slice(0, 300),
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-fatal audit logging failure
    }
  };

  // Sync Firebase Auth state and load/initialize UserAccountDoc (supporting entity owner & entity_staff)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setRoleMismatchError(false);
      setStaffAccessRevoked(false);
      setUserAccount(null);
      setEntityProfile(null);
      setCatalogItems([]);
      setBookings([]);
      setConversations([]);
      setCalendarSlots([]);
      setPromotions([]);
      setStaffAuditLogs([]);
      setReviews([]);
      setNotificationReadIds([]);

      if (!user) {
        setAuthReady(true);
        return;
      }

      if (!user.emailVerified) {
        setAuthReady(true);
        return;
      }

      setLoadingData(true);
      const userPath = `users/${user.uid}`;
      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);

        if (snap.exists()) {
          const data = snap.data() as UserAccountDoc;
          if (data.role !== 'entity' && data.role !== 'entity_staff') {
            setRoleMismatchError(true);
            setUserAccount(data);
          } else {
            setUserAccount(data);
          }
        } else {
          // Check if this verified email holds a pending entityInvite (token hashed) or entityStaffInvite
          const emailLower = (user.email || '').trim().toLowerCase();
          if (emailLower) {
            let claimedEntityOwner = false;
            const pendingToken = readPendingEntityInviteToken();
            if (pendingToken) {
              try {
                const tokenHash = await sha256Hex(pendingToken);
                const entityInvRef = doc(db, 'entityInvites', tokenHash);
                const entityInvSnap = await getDoc(entityInvRef);
                if (entityInvSnap.exists()) {
                  const invData = entityInvSnap.data() as {
                    entityId: string;
                    entityName: string;
                    email: string;
                    status: string;
                    revoked: boolean;
                    expiresAtMs: number;
                  };
                  if (
                    invData.status === 'pending' &&
                    !invData.revoked &&
                    invData.expiresAtMs > Date.now() &&
                    invData.email.trim().toLowerCase() === emailLower
                  ) {
                    const displayName = (
                      user.displayName ||
                      invData.entityName ||
                      emailLower.split('@')[0]
                    ).slice(0, 120);
                    const newEntityUser: UserAccountDoc = {
                      uid: user.uid,
                      email: user.email || emailLower,
                      displayName,
                      role: 'entity',
                      entityId: invData.entityId,
                    };
                    const batch = writeBatch(db);
                    batch.set(userRef, {
                      ...newEntityUser,
                      entityInviteHash: tokenHash,
                      createdAt: serverTimestamp(),
                      updatedAt: serverTimestamp(),
                    });
                    batch.update(doc(db, 'entities', invData.entityId), {
                      ownerUid: user.uid,
                      entityInviteHash: tokenHash,
                      updatedAt: serverTimestamp(),
                    });
                    batch.update(entityInvRef, {
                      status: 'used',
                      usedByUid: user.uid,
                      usedAtMs: Date.now(),
                      updatedAt: serverTimestamp(),
                    });
                    await batch.commit();
                    clearPendingEntityInviteToken();
                    setUserAccount(newEntityUser);
                    claimedEntityOwner = true;
                  }
                }
              } catch {
                // Convite expirado, revogado ou já utilizado
              }
            }

            if (!claimedEntityOwner) {
              try {
                const invRef = doc(db, 'entityStaffInvites', emailLower);
                const invSnap = await getDoc(invRef);
                if (invSnap.exists()) {
                  const inv = invSnap.data() as EntityStaffInviteDoc;
                  if (inv.status === 'pending' && inv.entityId) {
                    const displayName = (
                      user.displayName ||
                      inv.displayName ||
                      emailLower.split('@')[0]
                    ).slice(0, 120);
                    const newStaffUser: UserAccountDoc = {
                      uid: user.uid,
                      email: user.email || emailLower,
                      displayName,
                      role: 'entity_staff',
                      entityId: inv.entityId,
                    };
                    await setDoc(userRef, {
                      ...newStaffUser,
                      createdAt: serverTimestamp(),
                      updatedAt: serverTimestamp(),
                    });
                    await updateDoc(doc(db, 'entities', inv.entityId), {
                      staffUid: user.uid,
                      staffDisplayName: displayName,
                      staffStatus: 'active',
                      updatedAt: serverTimestamp(),
                    });
                    await updateDoc(invRef, {
                      status: 'accepted',
                      updatedAt: serverTimestamp(),
                    });
                    await setDoc(
                      doc(
                        db,
                        'entities',
                        inv.entityId,
                        'staffAuditLogs',
                        `log_${Date.now()}_acc`
                      ),
                      {
                        id: `log_${Date.now()}_acc`,
                        entityId: inv.entityId,
                        actorUid: user.uid,
                        actorEmail: emailLower,
                        actorRole: 'staff',
                        actionType: 'staff_invite_accepted',
                        targetEmail: emailLower,
                        summary: `${displayName} (${inv.roleLabel}) aceitou o convite e ativou o acesso.`,
                        createdAt: serverTimestamp(),
                      }
                    ).catch(() => {});
                    setUserAccount(newStaffUser);
                  }
                }
              } catch {
                // No pending staff invite or permission denied
              }
            }
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, userPath);
      } finally {
        setLoadingData(false);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Subscribe strictly to the authenticated entity's own profile (owner or active staff)
  useEffect(() => {
    if (
      !authReady ||
      !authUser ||
      !authUser.emailVerified ||
      roleMismatchError ||
      (userAccount?.role !== 'entity' && userAccount?.role !== 'entity_staff')
    ) {
      return;
    }

    const entityId = userAccount?.entityId || authUser.uid;
    const entityDocRef = doc(db, 'entities', entityId);

    const unsubEntity = onSnapshot(
      entityDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as EntityProfileDoc;
          if (userAccount?.role === 'entity_staff') {
            if (data.staffUid !== authUser.uid || data.staffStatus !== 'active') {
              setStaffAccessRevoked(true);
              setEntityProfile(null);
              return;
            }
          }
          setStaffAccessRevoked(false);
          setEntityProfile(data);
        } else {
          if (userAccount?.role === 'entity_staff') {
            setStaffAccessRevoked(true);
          }
          setEntityProfile(null);
        }
      },
      (error) => {
        if (userAccount?.role === 'entity_staff') {
          setStaffAccessRevoked(true);
          setEntityProfile(null);
          return;
        }
        handleFirestoreError(error, OperationType.GET, `entities/${entityId}`);
      }
    );

    return () => unsubEntity();
  }, [authReady, authUser, roleMismatchError, userAccount]);

  // Subscribe to subcollections ONLY once entityProfile exists
  useEffect(() => {
    if (
      !authReady ||
      !authUser ||
      !authUser.emailVerified ||
      !entityProfile ||
      staffAccessRevoked ||
      (userAccount?.role !== 'entity' && userAccount?.role !== 'entity_staff')
    ) {
      setCatalogItems([]);
      setBookings([]);
      setBookingsHasMore(false);
      bookingsCursorRef.current = null;
      extraSharedBookingsRef.current = [];
      setConversations([]);
      setCalendarSlots([]);
      setPromotions([]);
      setStaffAuditLogs([]);
      setReviews([]);
      setReviewsHasMore(false);
      reviewsCursorRef.current = null;
      extraSharedReviewsRef.current = [];
      return;
    }

    const entityId = entityProfile.id;
    const isStaff = userAccount?.role === 'entity_staff';

    const qCatalog = isStaff
      ? query(
          collection(db, 'entities', entityId, 'catalogItems'),
          where('entityId', '==', entityId),
          limit(100)
        )
      : query(
          collection(db, 'entities', entityId, 'catalogItems'),
          where('ownerUid', '==', authUser.uid),
          limit(100)
        );
    const unsubCatalog = onSnapshot(
      qCatalog,
      (snap) => {
        setCatalogItems(
          snap.docs.map((d) => ({ ...(d.data() as Omit<EntityCatalogItemDoc, 'id'>), id: d.id }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `entities/${entityId}/catalogItems`)
    );

    const ENTITY_BOOKINGS_PAGE_SIZE = 50;
    const ENTITY_REVIEWS_PAGE_SIZE = 50;

    let legacyBookingsList: EntityBookingDoc[] = [];
    let sharedBookingsList: EntityBookingDoc[] = [];
    const mergeBookings = () => {
      const byId: Record<string, EntityBookingDoc> = {};
      for (const b of extraSharedBookingsRef.current) byId[b.id] = b;
      for (const b of legacyBookingsList) byId[b.id] = b;
      for (const b of sharedBookingsList) byId[b.id] = b;
      setBookings(
        Object.values(byId).sort((a, b) => (b.createdDate || '').localeCompare(a.createdDate || ''))
      );
    };

    const qBookingsLegacy = isStaff
      ? query(
          collection(db, 'entities', entityId, 'bookings'),
          where('entityId', '==', entityId),
          limit(100)
        )
      : query(
          collection(db, 'entities', entityId, 'bookings'),
          where('ownerUid', '==', authUser.uid),
          limit(100)
        );
    const unsubBookingsLegacy = onSnapshot(
      qBookingsLegacy,
      (snap) => {
        legacyBookingsList = snap.docs.map((d) => ({
          ...(d.data() as Omit<EntityBookingDoc, 'id'>),
          id: d.id,
        }));
        mergeBookings();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `entities/${entityId}/bookings`)
    );

    const qBookingsShared = isStaff
      ? query(
          collection(db, 'bookings'),
          where('entityId', '==', entityId),
          orderBy(documentId()),
          limit(ENTITY_BOOKINGS_PAGE_SIZE)
        )
      : query(
          collection(db, 'bookings'),
          where('entityOwnerUid', '==', authUser.uid),
          orderBy(documentId()),
          limit(ENTITY_BOOKINGS_PAGE_SIZE)
        );
    const unsubBookingsShared = onSnapshot(
      qBookingsShared,
      (snap) => {
        if (extraSharedBookingsRef.current.length === 0) {
          bookingsCursorRef.current =
            snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
          setBookingsHasMore(snap.docs.length >= ENTITY_BOOKINGS_PAGE_SIZE);
        }
        sharedBookingsList = snap.docs
          .map((d) => ({ ...(d.data() as Omit<SharedBookingDoc, 'id'>), id: d.id }))
          .filter((b) => b.entityId === entityId)
          .map((b) => ({
            id: b.id,
            entityId: b.entityId,
            ownerUid: b.entityOwnerUid,
            touristUid: b.touristUid,
            touristName: b.touristName,
            touristCountry: b.touristCountry,
            serviceName: b.serviceName,
            checkInDate: b.checkInDate,
            checkOutDate: b.checkOutDate,
            totalAoa: b.totalAoa,
            selectedPaymentMethod: b.selectedPaymentMethod,
            status: b.status,
            usedForTrip: b.usedForTrip,
            receiptReference: b.receiptReference,
            receiptUrl: b.receiptUrl,
            createdDate: new Date(b.createdAtMs || Date.now()).toISOString().split('T')[0],
          }));
        mergeBookings();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'bookings')
    );

    const qConversations = isStaff
      ? query(
          collection(db, 'conversations'),
          where('entityId', '==', entityId),
          limit(100)
        )
      : query(
          collection(db, 'conversations'),
          where('entityOwnerUid', '==', authUser.uid),
          limit(100)
        );
    const unsubConversations = onSnapshot(
      qConversations,
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as Omit<DirectConversationDoc, 'id'>),
          id: d.id,
        }));
        list.sort((a, b) => (b.lastMessageAtMs || 0) - (a.lastMessageAtMs || 0));
        setConversations(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'conversations')
    );

    const qCalendar = isStaff
      ? query(
          collection(db, 'entities', entityId, 'calendar'),
          where('entityId', '==', entityId),
          limit(180)
        )
      : query(
          collection(db, 'entities', entityId, 'calendar'),
          where('ownerUid', '==', authUser.uid),
          limit(180)
        );
    const unsubCalendar = onSnapshot(
      qCalendar,
      (snap) => {
        setCalendarSlots(
          snap.docs.map((d) => ({ ...(d.data() as Omit<EntityCalendarSlotDoc, 'id'>), id: d.id }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `entities/${entityId}/calendar`)
    );

    const qPromotions = query(
      collection(db, 'entities', entityId, 'promotions'),
      limit(60)
    );
    const unsubPromotions = onSnapshot(
      qPromotions,
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as Omit<EntityPromotionDoc, 'id'>),
          id: d.id,
        }));
        list.sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
        setPromotions(list);
      },
      () => setPromotions([])
    );

    let unsubStaffLogs = () => {};
    if (!isStaff) {
      const qStaffLogs = query(
        collection(db, 'entities', entityId, 'staffAuditLogs'),
        limit(50)
      );
      unsubStaffLogs = onSnapshot(
        qStaffLogs,
        (snap) => {
          const list = snap.docs.map((d) => ({
            ...(d.data() as Omit<EntityStaffAuditLogDoc, 'id'>),
            id: d.id,
          }));
          list.sort((a, b) => {
            const ta = (a.createdAt as { toMillis?: () => number })?.toMillis?.() || 0;
            const tb = (b.createdAt as { toMillis?: () => number })?.toMillis?.() || 0;
            return tb - ta;
          });
          setStaffAuditLogs(list);
        },
        () => setStaffAuditLogs([])
      );
    }

    let legacyReviewsList: EntityReviewDoc[] = [];
    let sharedReviewsList: EntityReviewDoc[] = [];
    const mergeReviews = () => {
      const byId: Record<string, EntityReviewDoc> = {};
      for (const r of extraSharedReviewsRef.current) byId[r.id] = r;
      for (const r of legacyReviewsList) byId[r.id] = r;
      for (const r of sharedReviewsList) byId[r.id] = r;
      setReviews(Object.values(byId));
    };

    const qReviewsLegacy = isStaff
      ? query(
          collection(db, 'entities', entityId, 'reviews'),
          where('entityId', '==', entityId),
          limit(100)
        )
      : query(
          collection(db, 'entities', entityId, 'reviews'),
          where('ownerUid', '==', authUser.uid),
          limit(100)
        );
    const unsubReviewsLegacy = onSnapshot(
      qReviewsLegacy,
      (snap) => {
        legacyReviewsList = snap.docs.map((d) => ({
          ...(d.data() as Omit<EntityReviewDoc, 'id'>),
          id: d.id,
        }));
        mergeReviews();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `entities/${entityId}/reviews`)
    );

    const qReviewsShared = query(
      collection(db, 'reviews'),
      where('entityId', '==', entityId),
      orderBy(documentId()),
      limit(ENTITY_REVIEWS_PAGE_SIZE)
    );
    const unsubReviewsShared = onSnapshot(
      qReviewsShared,
      (snap) => {
        if (extraSharedReviewsRef.current.length === 0) {
          reviewsCursorRef.current =
            snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
          setReviewsHasMore(snap.docs.length >= ENTITY_REVIEWS_PAGE_SIZE);
        }
        sharedReviewsList = snap.docs.map((d) => {
          const r = d.data() as Omit<VerifiedReviewDoc, 'id'>;
          return {
            id: d.id,
            bookingId: r.bookingId,
            entityId: r.entityId,
            ownerUid: r.entityOwnerUid,
            touristName: r.touristName,
            serviceName: r.serviceName,
            stayDate: r.stayDate,
            criteriaRatings: r.criteriaRatings,
            rating: r.rating,
            comment: r.comment,
            replyText: r.replyText || undefined,
            repliedAt: r.repliedAt || undefined,
          };
        });
        mergeReviews();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'reviews')
    );

    const readsStorageKey = `nhimy_entity_notif_reads_${entityId}_${authUser.uid}`;
    try {
      const cachedRaw = window.localStorage.getItem(readsStorageKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (Array.isArray(parsed)) {
          setNotificationReadIds(parsed.filter((x): x is string => typeof x === 'string').slice(0, 200));
        }
      }
    } catch {
      // Ignore storage errors
    }
    const unsubNotifReads = onSnapshot(
      doc(db, 'entities', entityId, 'notificationReads', authUser.uid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as { readIds?: unknown };
        if (Array.isArray(data.readIds)) {
          const clean = data.readIds
            .filter((x): x is string => typeof x === 'string')
            .slice(-200);
          setNotificationReadIds(clean);
          try {
            window.localStorage.setItem(readsStorageKey, JSON.stringify(clean));
          } catch {
            // Ignore storage errors
          }
        }
      },
      () => {
        // Keep cached local reads on slow/offline network
      }
    );

    return () => {
      unsubCatalog();
      unsubBookingsLegacy();
      unsubBookingsShared();
      unsubConversations();
      unsubCalendar();
      unsubPromotions();
      unsubStaffLogs();
      unsubReviewsLegacy();
      unsubReviewsShared();
      unsubNotifReads();
    };
  }, [authReady, authUser, entityProfile, staffAccessRevoked, userAccount]);

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const refreshVerificationStatus = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const verified = auth.currentUser.emailVerified;
    if (verified) {
      const user = auth.currentUser;
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() as UserAccountDoc;
        setUserAccount(data);
        setRoleMismatchError(data.role !== 'entity' && data.role !== 'entity_staff');
      }
      setAuthUser({ ...user });
    }
    return verified;
  };

  const changeOwnPassword = async (currentPassword: string, newPassword: string) => {
    const user = auth.currentUser;
    if (!user || !user.email) {
      throw new Error('NO_EMAIL_USER');
    }
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
  };

  const clearMustChangePassword = async () => {
    if (!authUser) return;
    try {
      await updateDoc(doc(db, 'users', authUser.uid), {
        mustChangePassword: false,
        updatedAt: serverTimestamp(),
      });
      if (entityProfile) {
        await updateDoc(doc(db, 'entities', entityProfile.id), {
          mustChangePassword: false,
          updatedAt: serverTimestamp(),
        });
      }
      setUserAccount((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${authUser.uid}`);
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const createInitialEntityProfile = async (payload: CreateEntityPayload) => {
    if (!authUser) throw new Error('NOT_AUTHENTICATED');
    const entityId = userAccount?.entityId || authUser.uid;
    const path = `entities/${entityId}`;

    const initialDoc: EntityProfileDoc = {
      id: entityId,
      ownerUid: authUser.uid,
      name: payload.name.trim().slice(0, 120),
      category: payload.category,
      primaryProvinceId: payload.primaryProvinceId,
      otherProvinces: [],
      municipality: payload.municipality.trim().slice(0, 120),
      referencePoint: payload.referencePoint.trim().slice(0, 250),
      latitude: -8.8383,
      longitude: 13.2344,
      entrancePhotoUrl: '',
      badgeStatus: 'pending',
      badgeActiveUntil: '',
      paymentMethods: ['multicaixa_express', 'local'],
      paymentInstructions: '',
      basePriceAoa: Math.max(0, Number(payload.basePriceAoa) || 0),
      contactPhone: '',
      openingHours:
        payload.category === 'restaurantes' || payload.category === 'saude'
          ? '08:00 - 22:00'
          : payload.category === 'transportes_experiencias' &&
              payload.transportServiceType === 'combustivel'
            ? '06:00 - 22:00'
            : '',
      houseFullOrRoomsMode: payload.category === 'alojamentos' ? 'both' : undefined,
      houseAmenities: [],
      houseCheckIn: '14:00',
      houseCheckOut: '11:00',
      houseSmokingAllowed: false,
      housePetsAllowed: false,
      guideAge: payload.category === 'guias' ? 28 : undefined,
      guideLanguages: payload.category === 'guias' ? ['Português'] : [],
      guideZones: [],
      hotelExtraServices: [],
      ...(payload.category === 'saude'
        ? buildInitialHealthEntityFields(payload.healthSubcategory)
        : {}),
      ...(payload.category === 'transportes_experiencias'
        ? buildInitialTransportEntityFields(payload.transportServiceType)
        : {}),
      responseCount: 0,
      totalResponseMs: 0,
      avgResponseMinutes: 0,
    };

    // Strip undefined keys before sending to Firestore
    const cleanDoc = Object.fromEntries(
      Object.entries(initialDoc).filter(([, val]) => val !== undefined)
    );

    try {
      await setDoc(doc(db, 'entities', entityId), {
        ...cleanDoc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const updateEntityProfile = async (patch: Partial<EntityProfileDoc>) => {
    if (!authUser || !entityProfile) return;
    if (isStaffMember) {
      throw new Error('STAFF_OWNER_ONLY_ACTION');
    }
    const path = `entities/${entityProfile.id}`;
    const cleanPatch: Partial<EntityProfileDoc> = Object.fromEntries(
      Object.entries(patch).filter(([, val]) => val !== undefined)
    ) as Partial<EntityProfileDoc>;

    // Entidade nunca pode definir dispensa de alvará (exclusivo Admin L1/L2)
    delete cleanPatch.alvaraNotApplicable;
    delete cleanPatch.alvaraNotApplicableReason;
    delete cleanPatch.alvaraNotApplicableByUid;
    delete cleanPatch.alvaraNotApplicableAtMs;

    if (cleanPatch.nif !== undefined) {
      const normalizedNif = String(cleanPatch.nif || '')
        .trim()
        .toUpperCase()
        .replace(/[\s.-]+/g, '');
      if (normalizedNif && !/^(\d{10}|\d{9}[A-Z]{2}\d{3})$/.test(normalizedNif)) {
        throw new Error('INVALID_ANGOLA_NIF');
      }
      cleanPatch.nif = normalizedNif;
    }

    if (cleanPatch.alvaraExpiresAt !== undefined) {
      const rawExp = String(cleanPatch.alvaraExpiresAt || '').trim();
      if (rawExp && !/^\d{4}-\d{2}-\d{2}$/.test(rawExp)) {
        throw new Error('INVALID_ALVARA_DATE');
      }
      cleanPatch.alvaraExpiresAt = rawExp;
    }

    if (cleanPatch.staffCount !== undefined) {
      const n = Number(cleanPatch.staffCount);
      cleanPatch.staffCount = Number.isFinite(n) && n >= 0 ? Math.min(100000, Math.floor(n)) : 0;
    }

    if (cleanPatch.capacityValue !== undefined) {
      const n = Number(cleanPatch.capacityValue);
      cleanPatch.capacityValue = Number.isFinite(n) && n >= 0 ? Math.min(100000, Math.floor(n)) : 0;
    }

    const licenseFieldsChanged =
      (cleanPatch.alvaraNumber !== undefined &&
        cleanPatch.alvaraNumber.trim() !== String(entityProfile.alvaraNumber || '').trim()) ||
      (cleanPatch.alvaraExpiresAt !== undefined &&
        cleanPatch.alvaraExpiresAt !== String(entityProfile.alvaraExpiresAt || '')) ||
      (cleanPatch.alvaraStoragePath !== undefined &&
        cleanPatch.alvaraStoragePath !== String(entityProfile.alvaraStoragePath || ''));

    const complianceFieldsTouched =
      cleanPatch.nif !== undefined ||
      cleanPatch.alvaraNumber !== undefined ||
      cleanPatch.alvaraExpiresAt !== undefined ||
      cleanPatch.alvaraStoragePath !== undefined ||
      cleanPatch.staffCount !== undefined ||
      cleanPatch.capacityValue !== undefined;
    if (complianceFieldsTouched) {
      cleanPatch.complianceUpdatedAtMs = Date.now();
    }

    const prevLat = Number(entityProfile.latitude || 0);
    const prevLng = Number(entityProfile.longitude || 0);
    const hasLatPatch = cleanPatch.latitude !== undefined;
    const hasLngPatch = cleanPatch.longitude !== undefined;
    const nextLat = hasLatPatch ? Number(cleanPatch.latitude || 0) : prevLat;
    const nextLng = hasLngPatch ? Number(cleanPatch.longitude || 0) : prevLng;
    const gpsCoordsChanged =
      (hasLatPatch && Math.abs(nextLat - prevLat) > 0.00001) ||
      (hasLngPatch && Math.abs(nextLng - prevLng) > 0.00001);
    const gpsMethodChanged =
      cleanPatch.gpsMethod !== undefined &&
      cleanPatch.gpsMethod !== entityProfile.gpsMethod;
    const gpsInvalidated = cleanPatch.hasValidGps === false;
    const gpsChanged = gpsCoordsChanged || gpsMethodChanged || gpsInvalidated;

    if (gpsChanged) {
      cleanPatch.gpsConfirmedByAdmin = false;
      cleanPatch.verificationStage = 'pending_visit';
    }

    const mergedCandidate: EntityProfileDoc = { ...entityProfile, ...cleanPatch };
    const cleanDoorPhoto = String(mergedCandidate.entrancePhotoUrl || '').trim().slice(0, 600);
    const hasValidDoorPhoto = hasValidDoorPhotoUrl(cleanDoorPhoto);

    // Entidade nunca pode autopromover para VERIFIED/REJECTED/SUSPENDED/EXPIRED_DOCUMENTS
    if (
      gpsChanged ||
      licenseFieldsChanged ||
      (!hasValidDoorPhoto && entityProfile.entityStatus !== 'SUSPENDED')
    ) {
      cleanPatch.entityStatus =
        mergedCandidate.hasValidGps === true && hasValidDoorPhoto
          ? 'PENDING_VERIFICATION'
          : 'PENDING_DATA';
      cleanPatch.entityStatusUpdatedAt = serverTimestamp();
    } else if (
      hasValidDoorPhoto &&
      mergedCandidate.hasValidGps === true &&
      (entityProfile.entityStatus === 'DRAFT' ||
        entityProfile.entityStatus === 'PENDING_DATA' ||
        entityProfile.entityStatus === 'REJECTED')
    ) {
      cleanPatch.entityStatus = 'PENDING_VERIFICATION';
      cleanPatch.entityStatusUpdatedAt = serverTimestamp();
    } else if (cleanPatch.entityStatus !== undefined) {
      if (
        cleanPatch.entityStatus !== 'PENDING_DATA' &&
        cleanPatch.entityStatus !== 'PENDING_VERIFICATION'
      ) {
        delete cleanPatch.entityStatus;
      } else {
        cleanPatch.entityStatusUpdatedAt = serverTimestamp();
      }
    }

    const merged: EntityProfileDoc = { ...entityProfile, ...cleanPatch };

    try {
      await updateDoc(doc(db, 'entities', entityProfile.id), {
        ...cleanPatch,
        updatedAt: serverTimestamp(),
      });

      // Live-sync apenas campos não-GPS para /publicEntities/{id} JÁ existente,
      // confirmado pelo Admin e com foto real da porta obrigatória.
      // A entidade nunca cria diretamente em /publicEntities nem altera coordenadas públicas.
      const canSyncExistingPublic =
        !gpsChanged &&
        merged.isActive !== false &&
        merged.hasValidGps === true &&
        isValidAngolaCoordinates(merged.latitude, merged.longitude) &&
        merged.gpsConfirmedByAdmin === true &&
        hasValidDoorPhoto;

      if (canSyncExistingPublic) {
        const pubRef = doc(db, 'publicEntities', entityProfile.id);
        const pubSnap = await getDoc(pubRef);
        if (pubSnap.exists()) {
          const pubData = pubSnap.data();
          if (pubData.gpsConfirmedByAdmin === true) {
            const ALLOWED_PAYMENTS = new Set([
              'multicaixa_express',
              'tpa',
              'visa',
              'mastercard',
              'transferencia',
              'local',
            ]);
            const filteredMethods = Array.isArray(merged.paymentMethods)
              ? merged.paymentMethods.filter((m) => ALLOWED_PAYMENTS.has(m))
              : ['multicaixa_express', 'local'];

            const editablePublicFields: Record<string, unknown> = {
              name: String(merged.name || 'Entidade').slice(0, 120),
              primaryProvinceId: merged.primaryProvinceId || 'luanda',
              otherProvinces: Array.isArray(merged.otherProvinces)
                ? merged.otherProvinces.slice(0, 21)
                : [],
              municipality: String(merged.municipality || '').slice(0, 120),
              referencePoint: String(merged.referencePoint || '').slice(0, 250),
              descriptionPt:
                merged.descriptionPt !== undefined
                  ? String(merged.descriptionPt).slice(0, 1500)
                  : undefined,
              descriptionEn:
                merged.descriptionEn !== undefined
                  ? String(merged.descriptionEn).slice(0, 1500)
                  : undefined,
              descriptionFr:
                merged.descriptionFr !== undefined
                  ? String(merged.descriptionFr).slice(0, 1500)
                  : undefined,
              entrancePhotoUrl: cleanDoorPhoto,
              galleryPhotos: Array.isArray(merged.galleryPhotos)
                ? merged.galleryPhotos.slice(0, 10)
                : undefined,
              promoVideoUrl:
                merged.promoVideoUrl !== undefined
                  ? String(merged.promoVideoUrl).slice(0, 600)
                  : undefined,
              paymentMethods:
                filteredMethods.length > 0 ? filteredMethods : ['multicaixa_express', 'local'],
              paymentInstructions: String(merged.paymentInstructions || '').slice(0, 400),
              basePriceAoa: Math.max(0, Number(merged.basePriceAoa) || 0),
              contactPhone:
                merged.contactPhone !== undefined
                  ? String(merged.contactPhone).slice(0, 40)
                  : undefined,
              openingHours:
                merged.openingHours !== undefined
                  ? String(merged.openingHours).slice(0, 120)
                  : undefined,
              dailyDishName:
                merged.dailyDishName !== undefined
                  ? String(merged.dailyDishName).slice(0, 120)
                  : undefined,
              dailyDishPhotoUrl:
                merged.dailyDishPhotoUrl !== undefined
                  ? String(merged.dailyDishPhotoUrl).slice(0, 600)
                  : undefined,
              dailyDishPriceAoa:
                merged.dailyDishPriceAoa !== undefined
                  ? Math.max(0, Number(merged.dailyDishPriceAoa) || 0)
                  : undefined,
              dailyDishAvailableUntil:
                merged.dailyDishAvailableUntil !== undefined
                  ? String(merged.dailyDishAvailableUntil).slice(0, 20)
                  : undefined,
              dailyDishPublishedDate:
                merged.dailyDishPublishedDate !== undefined
                  ? String(merged.dailyDishPublishedDate).slice(0, 20)
                  : undefined,
              weeklyMenu: Array.isArray(merged.weeklyMenu) ? merged.weeklyMenu.slice(0, 7) : undefined,
              houseFullOrRoomsMode: merged.houseFullOrRoomsMode,
              houseVideoUrl:
                merged.houseVideoUrl !== undefined
                  ? String(merged.houseVideoUrl).slice(0, 600)
                  : undefined,
              houseAmenities: Array.isArray(merged.houseAmenities)
                ? merged.houseAmenities.slice(0, 20)
                : undefined,
              houseCheckIn:
                merged.houseCheckIn !== undefined
                  ? String(merged.houseCheckIn).slice(0, 20)
                  : undefined,
              houseCheckOut:
                merged.houseCheckOut !== undefined
                  ? String(merged.houseCheckOut).slice(0, 20)
                  : undefined,
              houseSmokingAllowed: merged.houseSmokingAllowed,
              housePetsAllowed: merged.housePetsAllowed,
              guideAge: typeof merged.guideAge === 'number' ? merged.guideAge : undefined,
              guideLanguages: Array.isArray(merged.guideLanguages)
                ? merged.guideLanguages.slice(0, 12)
                : undefined,
              guideZones: Array.isArray(merged.guideZones) ? merged.guideZones.slice(0, 21) : undefined,
              hotelExtraServices: Array.isArray(merged.hotelExtraServices)
                ? merged.hotelExtraServices.slice(0, 15)
                : undefined,
              ...extractHealthSyncFields(merged),
              ...extractTransportSyncFields(merged),
            };

            const cleanPublicFields = Object.fromEntries(
              Object.entries(editablePublicFields).filter(([, val]) => val !== undefined)
            );

            await updateDoc(pubRef, {
              ...cleanPublicFields,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
      invalidatePublicDirectoryCache();
      clearEntitySubCache(entityProfile.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const addCatalogItem = async (
    item: Omit<EntityCatalogItemDoc, 'id' | 'entityId' | 'ownerUid'>
  ) => {
    if (!authUser || !entityProfile) return;
    const itemId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `entities/${entityProfile.id}/catalogItems/${itemId}`;

    const cleanItem = Object.fromEntries(
      Object.entries({
        ...item,
        entityId: entityProfile.id,
        ownerUid: entityProfile.ownerUid,
      }).filter(([, val]) => val !== undefined)
    );

    try {
      await setDoc(doc(db, 'entities', entityProfile.id, 'catalogItems', itemId), {
        ...cleanItem,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      clearEntitySubCache(entityProfile.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const updateCatalogItem = async (
    itemId: string,
    patch: Partial<Omit<EntityCatalogItemDoc, 'id' | 'entityId' | 'ownerUid' | 'itemType'>>
  ) => {
    if (!authUser || !entityProfile) return;
    const path = `entities/${entityProfile.id}/catalogItems/${itemId}`;
    const cleanPatch = Object.fromEntries(
      Object.entries(patch).filter(([, val]) => val !== undefined)
    );
    try {
      await updateDoc(doc(db, 'entities', entityProfile.id, 'catalogItems', itemId), {
        ...cleanPatch,
        updatedAt: serverTimestamp(),
      });
      clearEntitySubCache(entityProfile.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteCatalogItem = async (itemId: string) => {
    if (!authUser || !entityProfile) return;
    const path = `entities/${entityProfile.id}/catalogItems/${itemId}`;
    const targetItem = catalogItems.find((item) => item.id === itemId);
    try {
      await deleteDoc(doc(db, 'entities', entityProfile.id, 'catalogItems', itemId));
      clearEntitySubCache(entityProfile.id);
      if (targetItem?.photoUrl) {
        void deleteEntityStorageFileIfOwned(targetItem.photoUrl, entityProfile.id);
      }
      if (targetItem?.videoUrl) {
        void deleteEntityStorageFileIfOwned(targetItem.videoUrl, entityProfile.id);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const updateBookingStatus = async (
    bookingId: string,
    status: BookingStatus
  ): Promise<BookingStatusTransitionResult> => {
    if (!authUser || !entityProfile) {
      throw new Error('NOT_AUTHENTICATED');
    }
    return updateBookingStatusTransactionally({
      bookingId,
      entityId: entityProfile.id,
      nextStatus: status,
      actorRole: 'entity',
    });
  };

  const saveCalendarSlot = async (slot: {
    date: string;
    serviceItemId: string;
    serviceLabel: string;
    status: AvailabilityStatus;
    priceAoa: number;
    note?: string;
  }) => {
    if (!authUser || !entityProfile) return;
    const safeServiceKey = slot.serviceItemId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    const slotId = `${slot.date}_${safeServiceKey}`;
    const path = `entities/${entityProfile.id}/calendar/${slotId}`;
    const noteText = (slot.note || '').trim().slice(0, 160);
    try {
      await withNetworkTimeout(
        setDoc(doc(db, 'entities', entityProfile.id, 'calendar', slotId), {
          entityId: entityProfile.id,
          ownerUid: entityProfile.ownerUid,
          date: slot.date,
          serviceItemId: slot.serviceItemId,
          serviceLabel: slot.serviceLabel.slice(0, 120),
          status: slot.status,
          priceAoa: Math.max(0, Number(slot.priceAoa) || 0),
          ...(noteText ? { note: noteText } : {}),
          updatedAt: serverTimestamp(),
        })
      );
      clearEntitySubCache(entityProfile.id);
    } catch (error) {
      if (error instanceof Error && (error.message === 'NETWORK_OFFLINE' || error.message === 'NETWORK_TIMEOUT')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  // Fase C - Item 20: Marcar notificações como lidas (sincronizado no Firestore + cache local)
  const persistNotificationReadIds = async (nextIds: string[]) => {
    if (!authUser || !entityProfile) return;
    const clean = Array.from(new Set(nextIds.map((id) => String(id).slice(0, 160)))).slice(-200);
    setNotificationReadIds(clean);
    const readsStorageKey = `nhimy_entity_notif_reads_${entityProfile.id}_${authUser.uid}`;
    try {
      window.localStorage.setItem(readsStorageKey, JSON.stringify(clean));
    } catch {
      // Ignore storage errors
    }
    try {
      await setDoc(doc(db, 'entities', entityProfile.id, 'notificationReads', authUser.uid), {
        entityId: entityProfile.id,
        readerUid: authUser.uid,
        readIds: clean,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Local state stays updated even if offline or on slow connection
    }
  };

  const markNotificationRead = async (notificationId: string) => {
    if (!notificationId || notificationReadIds.includes(notificationId)) return;
    await persistNotificationReadIds([...notificationReadIds, notificationId]);
  };

  const markAllNotificationsRead = async (ids: string[]) => {
    if (!ids.length) return;
    await persistNotificationReadIds([...notificationReadIds, ...ids]);
  };

  // Fase C - Item 21: Edição em lote por intervalo + eliminação de blocos no calendário
  const batchUpdateCalendarSlots = async (payload: {
    startDate: string;
    endDate: string;
    serviceItemId: string;
    serviceLabel: string;
    status: AvailabilityStatus;
    priceAoa?: number | null;
    note?: string;
    skipOccupiedDates: boolean;
  }): Promise<{ updatedDays: number; skippedOccupiedDays: number }> => {
    if (!authUser || !entityProfile) throw new Error('NOT_AUTHENTICATED');
    const rangeCheck = expandDateRangeIso(payload.startDate, payload.endDate);
    if (rangeCheck.error) {
      throw new Error(rangeCheck.error);
    }

    const safeServiceKey = payload.serviceItemId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    const existingBySlotId = new Map<string, EntityCalendarSlotDoc>();
    for (const s of calendarSlots) {
      existingBySlotId.set(s.id, s);
    }

    const hasCustomPrice =
      payload.priceAoa !== undefined &&
      payload.priceAoa !== null &&
      Number.isFinite(Number(payload.priceAoa)) &&
      Number(payload.priceAoa) >= 0;
    const baseItem = catalogItems.find((i) => i.id === payload.serviceItemId);
    const fallbackPrice =
      baseItem && baseItem.priceAoa > 0
        ? baseItem.priceAoa
        : Number(entityProfile.basePriceAoa) || 0;
    const noteText = (payload.note || '').trim().slice(0, 160);

    const batch = writeBatch(db);
    let updatedDays = 0;
    let skippedOccupiedDays = 0;

    for (const dateStr of rangeCheck.dates) {
      const slotId = `${dateStr}_${safeServiceKey}`;
      const existingSlot = existingBySlotId.get(slotId);
      if (payload.skipOccupiedDates && existingSlot?.status === 'occupied') {
        skippedOccupiedDays += 1;
        continue;
      }

      const slotPrice = hasCustomPrice
        ? Math.max(0, Number(payload.priceAoa))
        : existingSlot?.priceAoa ?? fallbackPrice;
      const slotNote = noteText || existingSlot?.note || '';

      batch.set(doc(db, 'entities', entityProfile.id, 'calendar', slotId), {
        entityId: entityProfile.id,
        ownerUid: entityProfile.ownerUid,
        date: dateStr,
        serviceItemId: payload.serviceItemId,
        serviceLabel: (payload.serviceLabel || entityProfile.name).slice(0, 120),
        status: payload.status,
        priceAoa: slotPrice,
        ...(slotNote ? { note: slotNote.slice(0, 160) } : {}),
        updatedAt: serverTimestamp(),
      });
      updatedDays += 1;
    }

    if (updatedDays > 0) {
      await withNetworkTimeout(batch.commit());
      clearEntitySubCache(entityProfile.id);

      if (isStaffMember) {
        await appendStaffAuditLog(entityProfile.id, {
          actorRole: 'staff',
          actionType: 'calendar_batch_updated',
          targetEmail: authUser.email || '',
          summary: `Editou em lote ${updatedDays} dia(s) (${payload.startDate} → ${payload.endDate}, estado: ${payload.status}).`,
        });
      }
    }

    return { updatedDays, skippedOccupiedDays };
  };

  const deleteCalendarSlot = async (slotId: string) => {
    if (!authUser || !entityProfile) throw new Error('NOT_AUTHENTICATED');
    const path = `entities/${entityProfile.id}/calendar/${slotId}`;
    try {
      await withNetworkTimeout(
        deleteDoc(doc(db, 'entities', entityProfile.id, 'calendar', slotId))
      );
      clearEntitySubCache(entityProfile.id);
      if (isStaffMember) {
        await appendStaffAuditLog(entityProfile.id, {
          actorRole: 'staff',
          actionType: 'calendar_slot_deleted',
          targetEmail: authUser.email || '',
          summary: `Eliminou registo do calendário (${slotId}).`,
        });
      }
    } catch (error) {
      if (error instanceof Error && (error.message === 'NETWORK_OFFLINE' || error.message === 'NETWORK_TIMEOUT')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const replyToReview = async (reviewId: string, replyText: string) => {
    if (!authUser || !entityProfile) return;
    if (isStaffMember) {
      throw new Error('STAFF_OWNER_ONLY_ACTION');
    }
    const sharedRef = doc(db, 'reviews', reviewId);
    const replyPayload = {
      replyText: replyText.trim().slice(0, 600),
      repliedAt: new Date().toISOString().split('T')[0],
      updatedAt: serverTimestamp(),
    };
    try {
      const sharedSnap = await getDoc(sharedRef);
      if (sharedSnap.exists()) {
        await updateDoc(sharedRef, replyPayload);
      } else {
        await updateDoc(
          doc(db, 'entities', entityProfile.id, 'reviews', reviewId),
          replyPayload
        );
      }
      invalidatePublicDirectoryCache();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
    }
  };

  // Fase C - Item 16: Convite e revogação de até 1 membro de equipa (gerente/receção)
  const inviteStaffMember = async (payload: {
    email: string;
    displayName: string;
    roleLabel: EntityStaffRoleLabel;
  }) => {
    if (!authUser || !entityProfile) throw new Error('NOT_AUTHENTICATED');
    if (isStaffMember) throw new Error('STAFF_OWNER_ONLY_ACTION');
    if (entityProfile.staffStatus === 'active' || entityProfile.staffStatus === 'invited') {
      throw new Error('STAFF_LIMIT_REACHED');
    }
    const normalizedEmail = payload.email.trim().toLowerCase();
    const displayName = payload.displayName.trim().slice(0, 120);
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new Error('STAFF_INVALID_EMAIL');
    }
    if (normalizedEmail === (authUser.email || '').trim().toLowerCase()) {
      throw new Error('STAFF_SELF_INVITE');
    }
    if (displayName.length < 2) {
      throw new Error('STAFF_INVALID_NAME');
    }

    const invRef = doc(db, 'entityStaffInvites', normalizedEmail);
    const existingInvSnap = await getDoc(invRef).catch(() => null);
    if (existingInvSnap?.exists()) {
      const ex = existingInvSnap.data() as EntityStaffInviteDoc;
      if (ex.entityId !== entityProfile.id && ex.status !== 'revoked') {
        throw new Error('STAFF_EMAIL_ALREADY_ASSIGNED');
      }
      await updateDoc(invRef, {
        displayName,
        roleLabel: payload.roleLabel,
        status: 'pending',
        invitedByUid: authUser.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(invRef, {
        email: normalizedEmail,
        entityId: entityProfile.id,
        entityName: entityProfile.name.slice(0, 120),
        entityOwnerUid: authUser.uid,
        displayName,
        roleLabel: payload.roleLabel,
        status: 'pending',
        invitedByUid: authUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await updateDoc(doc(db, 'entities', entityProfile.id), {
      staffUid: '',
      staffEmail: normalizedEmail,
      staffDisplayName: displayName,
      staffStatus: 'invited',
      staffRoleLabel: payload.roleLabel,
      updatedAt: serverTimestamp(),
    });

    await appendStaffAuditLog(entityProfile.id, {
      actorRole: 'owner',
      actionType: 'staff_invited',
      targetEmail: normalizedEmail,
      summary: `Convite emitido para ${displayName} (${payload.roleLabel === 'gerente' ? 'Gerente' : 'Receção'}).`,
    });
  };

  const revokeStaffMember = async () => {
    if (!authUser || !entityProfile) throw new Error('NOT_AUTHENTICATED');
    if (isStaffMember) throw new Error('STAFF_OWNER_ONLY_ACTION');
    const prevEmail = (entityProfile.staffEmail || '').trim().toLowerCase();
    const prevName = entityProfile.staffDisplayName || prevEmail || 'Colaborador';

    await updateDoc(doc(db, 'entities', entityProfile.id), {
      staffUid: '',
      staffStatus: 'revoked',
      updatedAt: serverTimestamp(),
    });

    if (prevEmail) {
      try {
        await updateDoc(doc(db, 'entityStaffInvites', prevEmail), {
          status: 'revoked',
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Invite may already be deleted
      }
    }

    await appendStaffAuditLog(entityProfile.id, {
      actorRole: 'owner',
      actionType: 'staff_revoked',
      targetEmail: prevEmail,
      summary: `Acesso revogado para ${prevName}.`,
    });
  };

  // Fase C - Item 17: Insights comparativos anónimos (zero PII de outras entidades)
  const fetchComparativeInsights = async (): Promise<ComparativeInsightsResult> => {
    if (!entityProfile) {
      throw new Error('NO_ENTITY_PROFILE');
    }
    const qPeers = query(
      collection(db, 'publicEntities'),
      where('category', '==', entityProfile.category),
      limit(150)
    );
    const snap = await getDocs(qPeers);
    const publicDocs = snap.docs.map((d) => d.data() as PublicEntityDoc);
    return computeAnonymousComparativeInsights(entityProfile, publicDocs);
  };

  // Fase C - Item 19: Promoções & Sazonalidade ligadas ao calendário
  const savePromotion = async (payload: SavePromotionPayload) => {
    if (!authUser || !entityProfile) throw new Error('NOT_AUTHENTICATED');
    const rangeCheck = expandDateRangeIso(payload.startDate, payload.endDate);
    if (rangeCheck.error) {
      throw new Error(rangeCheck.error);
    }
    const promoId =
      payload.id || `promo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const promoRef = doc(db, 'entities', entityProfile.id, 'promotions', promoId);

    const commonFields = {
      title: payload.title.trim().slice(0, 120),
      kind: payload.kind,
      startDate: payload.startDate,
      endDate: payload.endDate,
      serviceItemId: payload.serviceItemId || 'general',
      serviceLabel: (payload.serviceLabel || entityProfile.name).slice(0, 120),
      priceRuleType: payload.priceRuleType,
      ruleValue: Math.max(0, Number(payload.ruleValue) || 0),
      availabilityStatus: payload.availabilityStatus,
      conditions: payload.conditions.trim().slice(0, 400),
      active: Boolean(payload.active),
    };

    try {
      if (payload.id) {
        await updateDoc(promoRef, {
          ...commonFields,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(promoRef, {
          id: promoId,
          entityId: entityProfile.id,
          ownerUid: entityProfile.ownerUid,
          ...commonFields,
          lastAppliedAtMs: 0,
          lastAppliedDaysCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        payload.id ? OperationType.UPDATE : OperationType.CREATE,
        `entities/${entityProfile.id}/promotions/${promoId}`
      );
    }
  };

  const deletePromotion = async (promoId: string) => {
    if (!authUser || !entityProfile) return;
    try {
      await deleteDoc(doc(db, 'entities', entityProfile.id, 'promotions', promoId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `entities/${entityProfile.id}/promotions/${promoId}`
      );
    }
  };

  const applyPromotionToCalendar = async (
    promo: EntityPromotionDoc,
    skipOccupiedDates: boolean
  ): Promise<ApplyPromotionResult> => {
    if (!authUser || !entityProfile) throw new Error('NOT_AUTHENTICATED');
    const rangeCheck = expandDateRangeIso(promo.startDate, promo.endDate);
    if (rangeCheck.error) {
      throw new Error(rangeCheck.error);
    }

    const baseItem = catalogItems.find((i) => i.id === promo.serviceItemId);
    const referencePrice =
      baseItem && baseItem.priceAoa > 0
        ? baseItem.priceAoa
        : Number(entityProfile.basePriceAoa) || 0;
    const computedPrice = computePromotionPrice(
      referencePrice,
      promo.priceRuleType,
      promo.ruleValue
    );

    const safeServiceKey = promo.serviceItemId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    const existingBySlotId = new Map<string, EntityCalendarSlotDoc>();
    for (const s of calendarSlots) {
      existingBySlotId.set(s.id, s);
    }

    const batch = writeBatch(db);
    let appliedDays = 0;
    let skippedOccupiedDays = 0;

    for (const dateStr of rangeCheck.dates) {
      const slotId = `${dateStr}_${safeServiceKey}`;
      const existingSlot = existingBySlotId.get(slotId);
      if (skipOccupiedDates && existingSlot?.status === 'occupied') {
        skippedOccupiedDays += 1;
        continue;
      }

      const nextStatus: AvailabilityStatus =
        promo.availabilityStatus === 'unchanged'
          ? existingSlot?.status || 'available'
          : promo.availabilityStatus;

      batch.set(doc(db, 'entities', entityProfile.id, 'calendar', slotId), {
        entityId: entityProfile.id,
        ownerUid: entityProfile.ownerUid,
        date: dateStr,
        serviceItemId: promo.serviceItemId,
        serviceLabel: promo.serviceLabel.slice(0, 120),
        status: nextStatus,
        priceAoa: computedPrice,
        updatedAt: serverTimestamp(),
      });
      appliedDays += 1;
    }

    batch.update(doc(db, 'entities', entityProfile.id, 'promotions', promo.id), {
      lastAppliedAtMs: Date.now(),
      lastAppliedDaysCount: appliedDays,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    clearEntitySubCache(entityProfile.id);

    if (isStaffMember) {
      await appendStaffAuditLog(entityProfile.id, {
        actorRole: 'staff',
        actionType: 'promotion_applied',
        targetEmail: authUser.email || '',
        summary: `Aplicou regra "${promo.title}" (${appliedDays} dia(s)) ao calendário.`,
      });
    }

    return { appliedDays, skippedOccupiedDays };
  };

  const totalUnreadMessages = conversations.reduce(
    (sum, conv) => sum + (Number(conv.unreadForEntity) || 0),
    0
  );

  return (
    <EntityAuthContext.Provider
      value={{
        authUser,
        authReady,
        userAccount,
        entityProfile,
        isStaffMember,
        staffAccessRevoked,
        staffAuditLogs,
        catalogItems,
        bookings,
        conversations,
        totalUnreadMessages,
        calendarSlots,
        promotions,
        reviews,
        loadingData,
        roleMismatchError,
        signInWithEmail,
        sendPasswordReset,
        signInWithGoogle,
        resendVerificationEmail,
        refreshVerificationStatus,
        changeOwnPassword,
        clearMustChangePassword,
        logout,
        createInitialEntityProfile,
        updateEntityProfile,
        addCatalogItem,
        updateCatalogItem,
        deleteCatalogItem,
        updateBookingStatus,
        saveCalendarSlot,
        replyToReview,
        inviteStaffMember,
        revokeStaffMember,
        fetchComparativeInsights,
        savePromotion,
        deletePromotion,
        applyPromotionToCalendar,
        notificationReadIds,
        markNotificationRead,
        markAllNotificationsRead,
        batchUpdateCalendarSlots,
        deleteCalendarSlot,
        bookingsHasMore,
        bookingsLoadingMore,
        loadMoreBookings: async () => {
          if (!authUser || !entityProfile || bookingsLoadingMore || !bookingsCursorRef.current) return;
          setBookingsLoadingMore(true);
          try {
            const isStaff = userAccount?.role === 'entity_staff';
            const snap = await getDocs(
              isStaff
                ? query(
                    collection(db, 'bookings'),
                    where('entityId', '==', entityProfile.id),
                    orderBy(documentId()),
                    startAfter(bookingsCursorRef.current),
                    limit(50)
                  )
                : query(
                    collection(db, 'bookings'),
                    where('entityOwnerUid', '==', authUser.uid),
                    orderBy(documentId()),
                    startAfter(bookingsCursorRef.current),
                    limit(50)
                  )
            );
            if (snap.docs.length > 0) {
              bookingsCursorRef.current = snap.docs[snap.docs.length - 1];
              const mapped = snap.docs
                .map((d) => ({ ...(d.data() as Omit<SharedBookingDoc, 'id'>), id: d.id }))
                .filter((b) => b.entityId === entityProfile.id)
                .map((b): EntityBookingDoc => ({
                  id: b.id,
                  entityId: b.entityId,
                  ownerUid: b.entityOwnerUid,
                  touristUid: b.touristUid,
                  touristName: b.touristName,
                  touristCountry: b.touristCountry,
                  serviceName: b.serviceName,
                  checkInDate: b.checkInDate,
                  checkOutDate: b.checkOutDate,
                  totalAoa: b.totalAoa,
                  selectedPaymentMethod: b.selectedPaymentMethod,
                  status: b.status,
                  usedForTrip: b.usedForTrip,
                  receiptReference: b.receiptReference,
                  receiptUrl: b.receiptUrl,
                  createdDate: new Date(b.createdAtMs || Date.now()).toISOString().split('T')[0],
                }));
              const map = new Map<string, EntityBookingDoc>();
              for (const b of extraSharedBookingsRef.current) map.set(b.id, b);
              for (const b of mapped) map.set(b.id, b);
              extraSharedBookingsRef.current = Array.from(map.values());
              setBookings((prev) => {
                const merged = new Map<string, EntityBookingDoc>();
                for (const b of extraSharedBookingsRef.current) merged.set(b.id, b);
                for (const b of prev) merged.set(b.id, b);
                return Array.from(merged.values()).sort((a, b) =>
                  (b.createdDate || '').localeCompare(a.createdDate || '')
                );
              });
            }
            setBookingsHasMore(snap.docs.length >= 50);
          } catch (error) {
            handleFirestoreError(error, OperationType.LIST, 'bookings');
          } finally {
            setBookingsLoadingMore(false);
          }
        },
        reviewsHasMore,
        reviewsLoadingMore,
        loadMoreReviews: async () => {
          if (!authUser || !entityProfile || reviewsLoadingMore || !reviewsCursorRef.current) return;
          setReviewsLoadingMore(true);
          try {
            const snap = await getDocs(
              query(
                collection(db, 'reviews'),
                where('entityId', '==', entityProfile.id),
                orderBy(documentId()),
                startAfter(reviewsCursorRef.current),
                limit(50)
              )
            );
            if (snap.docs.length > 0) {
              reviewsCursorRef.current = snap.docs[snap.docs.length - 1];
              const mapped: EntityReviewDoc[] = snap.docs.map((d) => {
                const r = d.data() as Omit<VerifiedReviewDoc, 'id'>;
                return {
                  id: d.id,
                  bookingId: r.bookingId,
                  entityId: r.entityId,
                  ownerUid: r.entityOwnerUid,
                  touristName: r.touristName,
                  serviceName: r.serviceName,
                  stayDate: r.stayDate,
                  criteriaRatings: r.criteriaRatings,
                  rating: r.rating,
                  comment: r.comment,
                  replyText: r.replyText || undefined,
                  repliedAt: r.repliedAt || undefined,
                };
              });
              const map = new Map<string, EntityReviewDoc>();
              for (const r of extraSharedReviewsRef.current) map.set(r.id, r);
              for (const r of mapped) map.set(r.id, r);
              extraSharedReviewsRef.current = Array.from(map.values());
              setReviews((prev) => {
                const merged = new Map<string, EntityReviewDoc>();
                for (const r of extraSharedReviewsRef.current) merged.set(r.id, r);
                for (const r of prev) merged.set(r.id, r);
                return Array.from(merged.values());
              });
            }
            setReviewsHasMore(snap.docs.length >= 50);
          } catch (error) {
            handleFirestoreError(error, OperationType.LIST, 'reviews');
          } finally {
            setReviewsLoadingMore(false);
          }
        },
      }}
    >
      {children}
    </EntityAuthContext.Provider>
  );
};

export const useEntityAuth = () => {
  const ctx = useContext(EntityAuthContext);
  if (!ctx) {
    throw new Error('useEntityAuth must be used inside EntityAuthProvider');
  }
  return ctx;
};
