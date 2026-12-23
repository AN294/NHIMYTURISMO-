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
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getAggregateFromServer,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  sum,
  updateDoc,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, provisionEntityAuthAccount } from '../lib/firebase';
import { isValidAngolaCoordinates } from '../lib/geocoding';
import {
  AdminAuditLogDoc,
  AdminCreatedEntityHandoff,
  AdminInviteDoc,
  AdminLevel,
  AdminMemberDoc,
  AdminTwoFactorDoc,
  BadgeProposalType,
  BadgeStatus,
  CategorySlug,
  EntityProfileDoc,
  GpsMarkingMethod,
  HealthSubcategory,
  InviteEmailDeliveryStatus,
  ModerationReportDoc,
  ModerationSourceType,
  ModerationStatus,
  PartnerDoc,
  PartnerGroupDoc,
  PublicEntityDoc,
  ScheduledReportDeliveryStatus,
  ScheduledReportDoc,
  ScheduledReportFrequency,
  ScheduledReportScope,
  SosAlertDoc,
  SosAlertStatus,
  TouristProfileDoc,
  TransportServiceType,
  VerificationStage,
  VerifiedReviewDoc,
} from '../types';
import { buildInitialHealthEntityFields, extractHealthSyncFields } from '../lib/healthHelpers';
import {
  buildInitialTransportEntityFields,
  extractTransportSyncFields,
} from '../lib/transportHelpers';
import {
  DEFAULT_PARTNER_GROUPS,
  hasValidPartnerLogo,
  isValidPartnerWebsiteUrl,
  normalizePartnerWebsiteUrl,
} from '../lib/partnerHelpers';
import {
  invalidatePartnersCache,
  invalidatePublicDirectoryCache,
} from '../lib/cacheInvalidation';

const OWNER_BOOTSTRAP_EMAIL = 'anselmonhimy9@gmail.com';
const TWO_FACTOR_SESSION_PREFIX = 'nhimy_admin_2fa_';

const getTwoFactorSessionKey = (uid: string) => `${TWO_FACTOR_SESSION_PREFIX}${uid}`;

const readTwoFactorSessionOk = (uid?: string | null): boolean => {
  if (!uid || typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(getTwoFactorSessionKey(uid)) === 'verified';
  } catch {
    return false;
  }
};

const writeTwoFactorSessionOk = (uid: string, ok: boolean): void => {
  if (!uid || typeof window === 'undefined') return;
  try {
    if (ok) {
      window.sessionStorage.setItem(getTwoFactorSessionKey(uid), 'verified');
    } else {
      window.sessionStorage.removeItem(getTwoFactorSessionKey(uid));
    }
  } catch {
    // Ignore restricted sessionStorage errors
  }
};

export interface CreateAdminEntityPayload {
  name: string;
  category: CategorySlug;
  healthSubcategory?: HealthSubcategory;
  transportServiceType?: TransportServiceType;
  primaryProvinceId: string;
  otherProvinces?: string[];
  municipality: string;
  referencePoint: string;
  latitude: number;
  longitude: number;
  gpsMethod: GpsMarkingMethod;
  hasValidGps: boolean;
  entrancePhotoUrl: string;
  basePriceAoa: number;
  contactPhone?: string;
  badgeStatus: BadgeStatus;
  badgeActiveUntil: string;
  entityEmail: string;
  initialPassword: string;
  duplicateOverrideIds?: string[];
}

export interface UpdateAdminEntityPayload {
  name: string;
  category: CategorySlug;
  healthSubcategory?: HealthSubcategory;
  transportServiceType?: TransportServiceType;
  primaryProvinceId: string;
  otherProvinces?: string[];
  municipality: string;
  referencePoint: string;
  descriptionPt?: string;
  descriptionEn?: string;
  descriptionFr?: string;
  openingHours?: string;
  contactPhone?: string;
  basePriceAoa: number;
  entrancePhotoUrl: string;
  gpsMethod: GpsMarkingMethod;
  hasValidGps: boolean;
  latitude: number;
  longitude: number;
  isActive: boolean;
  badgeStatus: BadgeStatus;
  badgeActiveUntil: string;
  verificationStage: VerificationStage;
  verificationNote?: string;
  duplicateOverrideIds?: string[];
}

export type BulkEntityAction = 'approve' | 'suspend' | 'grant_badge';

export interface BulkEntityResult {
  action: BulkEntityAction;
  succeeded: { id: string; name: string }[];
  failed: { id: string; name: string; reason: string }[];
}

export interface InviteEmailResult {
  email: string;
  emailDeliveryStatus: InviteEmailDeliveryStatus;
  emailDeliveryError?: string;
  missingConfig?: boolean;
  inviteUrl: string;
}

export interface TwoFactorSetupPayload {
  secret: string;
  otpauthUrl: string;
  qrDataUrl: string;
}

interface AdminAuthContextValue {
  authUser: User | null;
  authReady: boolean;
  adminMember: AdminMemberDoc | null;
  loadingData: boolean;
  unauthorizedError: boolean;
  blockedError: boolean;
  // Mandatory 2FA (Level 1 & Level 2)
  twoFactorDoc: AdminTwoFactorDoc | null;
  twoFactorLoading: boolean;
  twoFactorRequired: boolean;
  twoFactorEnrolled: boolean;
  twoFactorVerified: boolean;
  requestTwoFactorSetup: () => Promise<TwoFactorSetupPayload>;
  completeTwoFactorEnrollment: (secret: string, code: string) => Promise<void>;
  verifyTwoFactorLogin: (code: string) => Promise<void>;
  lockTwoFactorSession: () => Promise<void>;
  resetMemberTwoFactor: (memberUid: string) => Promise<void>;
  // Dashboard data
  entities: EntityProfileDoc[];
  entitiesTotalCount: number | null;
  entitiesHasMore: boolean;
  entitiesLoadingMore: boolean;
  loadMoreEntities: () => Promise<void>;
  touristsCount: number;
  totalTouristVisits: number;
  touristsList: TouristProfileDoc[];
  touristsHasMore: boolean;
  touristsLoadingMore: boolean;
  loadMoreTourists: () => Promise<void>;
  reviewsList: VerifiedReviewDoc[];
  entityCatalogCounts: Record<string, number>;
  moderationReports: ModerationReportDoc[];
  moderationTotalCount: number | null;
  moderationHasMore: boolean;
  moderationLoadingMore: boolean;
  loadMoreModerationReports: () => Promise<void>;
  sosAlerts: SosAlertDoc[];
  sosHasMore: boolean;
  sosLoadingMore: boolean;
  loadMoreSosAlerts: () => Promise<void>;
  teamMembers: AdminMemberDoc[];
  teamInvites: AdminInviteDoc[];
  auditLogs: AdminAuditLogDoc[];
  auditLogsTotalCount: number | null;
  auditLogsHasMore: boolean;
  auditLogsLoadingMore: boolean;
  loadMoreAuditLogs: () => Promise<void>;
  scheduledReports: ScheduledReportDoc[];
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerInvitedAdminAccount: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshLiveCounts: () => Promise<void>;
  // Level 1 & 2 Entity governance
  createEntityByAdmin: (payload: CreateAdminEntityPayload) => Promise<AdminCreatedEntityHandoff>;
  updateEntityByAdmin: (entityId: string, payload: UpdateAdminEntityPayload) => Promise<void>;
  deleteEntityByAdmin: (entityId: string) => Promise<void>;
  bulkUpdateEntities: (
    entityIds: string[],
    action: BulkEntityAction,
    options?: { badgeActiveUntil?: string; verificationConfirmed?: boolean }
  ) => Promise<BulkEntityResult>;
  setEntityBadge: (
    entityId: string,
    badgeStatus: BadgeStatus,
    badgeActiveUntil: string
  ) => Promise<void>;
  toggleEntityActive: (entityId: string, isActive: boolean) => Promise<void>;
  confirmEntityGps: (
    entityId: string,
    payload: {
      latitude: number;
      longitude: number;
      gpsMethod: GpsMarkingMethod;
      entrancePhotoUrl?: string;
      referencePoint?: string;
    }
  ) => Promise<void>;
  updateSosAlertStatus: (
    alertId: string,
    status: SosAlertStatus,
    responderNote: string
  ) => Promise<void>;
  decideBadgeProposal: (
    entityId: string,
    approve: boolean,
    badgeActiveUntil?: string
  ) => Promise<void>;
  // Level 3 (plus 1 & 2) daily operations
  updateVerificationProgress: (
    entityId: string,
    stage: VerificationStage,
    note: string
  ) => Promise<void>;
  proposeBadgeAction: (
    entityId: string,
    proposal: BadgeProposalType,
    reason: string
  ) => Promise<void>;
  // Moderation
  createModerationReport: (payload: {
    targetEntityId: string;
    targetEntityName: string;
    sourceType: ModerationSourceType;
    reporterLabel: string;
    reason: string;
  }) => Promise<void>;
  addOperationalReportNote: (
    reportId: string,
    operationalNote: string,
    moveToUnderReview?: boolean
  ) => Promise<void>;
  moderateReport: (
    reportId: string,
    status: ModerationStatus,
    resolutionNote: string
  ) => Promise<void>;
  // Level 1 EXCLUSIVE Team & Security controls
  inviteTeamMember: (
    email: string,
    displayName: string,
    level: AdminLevel
  ) => Promise<InviteEmailResult>;
  resendInviteEmail: (emailKey: string) => Promise<InviteEmailResult>;
  updateTeamMemberLevel: (memberUid: string, level: AdminLevel) => Promise<void>;
  toggleBlockTeamMember: (memberUid: string, isBlocked: boolean) => Promise<void>;
  revokeInvite: (emailKey: string) => Promise<void>;
  // Multi-group official partners (NHIMY Team exclusive)
  partnerGroups: PartnerGroupDoc[];
  partners: PartnerDoc[];
  seedDefaultPartnerGroups: () => Promise<void>;
  createPartnerGroup: (payload: {
    namePt: string;
    nameEn: string;
    nameFr: string;
  }) => Promise<string>;
  updatePartnerGroup: (
    groupId: string,
    payload: { namePt: string; nameEn: string; nameFr: string }
  ) => Promise<void>;
  deletePartnerGroup: (
    groupId: string,
    options: { mode: 'only_if_empty' | 'reassign' | 'cascade_delete'; targetGroupId?: string }
  ) => Promise<void>;
  createPartner: (payload: {
    groupId: string;
    name: string;
    logoUrl: string;
    descriptionPt: string;
    descriptionEn: string;
    descriptionFr: string;
    websiteUrl: string;
    isActive: boolean;
  }) => Promise<string>;
  updatePartner: (
    partnerId: string,
    payload: {
      groupId: string;
      name: string;
      logoUrl: string;
      descriptionPt: string;
      descriptionEn: string;
      descriptionFr: string;
      websiteUrl: string;
      isActive: boolean;
    }
  ) => Promise<void>;
  deletePartner: (partnerId: string) => Promise<void>;
  togglePartnerActive: (partnerId: string, isActive: boolean) => Promise<void>;
  reorderPartnersInGroup: (groupId: string, orderedPartnerIds: string[]) => Promise<void>;
  // Scheduled PDF reports (Level 1 & Level 2 Provincial managers)
  createScheduledReport: (payload: {
    name: string;
    frequency: ScheduledReportFrequency;
    recipientEmail: string;
    recipientName: string;
    scopeType: ScheduledReportScope;
    provinceId: string;
    enabled: boolean;
    dayOfWeek: number;
    dayOfMonth: number;
  }) => Promise<string>;
  updateScheduledReport: (
    scheduleId: string,
    payload: {
      name: string;
      frequency: ScheduledReportFrequency;
      recipientEmail: string;
      recipientName: string;
      scopeType: ScheduledReportScope;
      provinceId: string;
      enabled: boolean;
      dayOfWeek: number;
      dayOfMonth: number;
    }
  ) => Promise<void>;
  toggleScheduledReportEnabled: (scheduleId: string, enabled: boolean) => Promise<void>;
  deleteScheduledReport: (scheduleId: string) => Promise<void>;
  dispatchScheduledReportPdf: (
    schedule: ScheduledReportDoc,
    reportPayload: Record<string, unknown>
  ) => Promise<{
    ok: boolean;
    status: ScheduledReportDeliveryStatus;
    missingConfig?: boolean;
    error?: string;
    sentAtMs?: number;
  }>;
  downloadReportPdfPreview: (reportPayload: Record<string, unknown>) => Promise<string>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export const AdminAuthProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminMember, setAdminMember] = useState<AdminMemberDoc | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [unauthorizedError, setUnauthorizedError] = useState(false);
  const [blockedError, setBlockedError] = useState(false);

  const [twoFactorDoc, setTwoFactorDoc] = useState<AdminTwoFactorDoc | null>(null);
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);
  const [twoFactorSessionOk, setTwoFactorSessionOkState] = useState(false);
  const loggedChallengeForUidRef = useRef<string | null>(null);

  const [entities, setEntities] = useState<EntityProfileDoc[]>([]);
  const [entitiesTotalCount, setEntitiesTotalCount] = useState<number | null>(null);
  const [entitiesHasMore, setEntitiesHasMore] = useState(false);
  const [entitiesLoadingMore, setEntitiesLoadingMore] = useState(false);
  const entitiesCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const extraEntitiesRef = useRef<EntityProfileDoc[]>([]);

  const [touristsCount, setTouristsCount] = useState<number>(0);
  const [totalTouristVisits, setTotalTouristVisits] = useState<number>(0);
  const [touristsList, setTouristsList] = useState<TouristProfileDoc[]>([]);
  const [touristsHasMore, setTouristsHasMore] = useState(false);
  const [touristsLoadingMore, setTouristsLoadingMore] = useState(false);
  const touristsCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);

  const [reviewsList, setReviewsList] = useState<VerifiedReviewDoc[]>([]);
  const [entityCatalogCounts, setEntityCatalogCounts] = useState<Record<string, number>>({});
  const fetchedCatalogIdsRef = useRef<Set<string>>(new Set());

  const [moderationReports, setModerationReports] = useState<ModerationReportDoc[]>([]);
  const [moderationTotalCount, setModerationTotalCount] = useState<number | null>(null);
  const [moderationHasMore, setModerationHasMore] = useState(false);
  const [moderationLoadingMore, setModerationLoadingMore] = useState(false);
  const moderationCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const extraModerationRef = useRef<ModerationReportDoc[]>([]);

  const [sosAlerts, setSosAlerts] = useState<SosAlertDoc[]>([]);
  const [sosHasMore, setSosHasMore] = useState(false);
  const [sosLoadingMore, setSosLoadingMore] = useState(false);
  const sosCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const extraSosRef = useRef<SosAlertDoc[]>([]);

  const [teamMembers, setTeamMembers] = useState<AdminMemberDoc[]>([]);
  const [teamInvites, setTeamInvites] = useState<AdminInviteDoc[]>([]);

  const [auditLogs, setAuditLogs] = useState<AdminAuditLogDoc[]>([]);
  const [auditLogsTotalCount, setAuditLogsTotalCount] = useState<number | null>(null);
  const [auditLogsHasMore, setAuditLogsHasMore] = useState(false);
  const [auditLogsLoadingMore, setAuditLogsLoadingMore] = useState(false);
  const auditLogsCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const extraAuditLogsRef = useRef<AdminAuditLogDoc[]>([]);

  const [scheduledReports, setScheduledReports] = useState<ScheduledReportDoc[]>([]);
  const [partnerGroups, setPartnerGroups] = useState<PartnerGroupDoc[]>([]);
  const [partners, setPartners] = useState<PartnerDoc[]>([]);

  const twoFactorRequired = Boolean(adminMember && !adminMember.isBlocked && adminMember.level <= 2);
  const twoFactorEnrolled = Boolean(twoFactorDoc?.enabled && twoFactorDoc.totpSecret);
  const twoFactorVerified = Boolean(
    adminMember &&
      !adminMember.isBlocked &&
      (adminMember.level > 2 ||
        (twoFactorEnrolled &&
          Number(twoFactorDoc?.verifiedUntilMs || 0) > Date.now() &&
          twoFactorSessionOk))
  );

  const getFreshIdToken = async (): Promise<string> => {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('AUTH_REQUIRED');
    }
    return user.getIdToken(false);
  };

  const writeAuditLog = async (
    actor: AdminMemberDoc,
    actionType: string,
    targetType: string,
    targetId: string,
    summary: string
  ) => {
    const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `adminAuditLogs/${logId}`;
    try {
      await setDoc(doc(db, 'adminAuditLogs', logId), {
        actorUid: actor.uid,
        actorEmail: actor.email.slice(0, 160),
        actorName: actor.displayName.slice(0, 120),
        actorLevel: actor.level,
        actionType: actionType.slice(0, 60),
        targetType: targetType.slice(0, 40),
        targetId: targetId.slice(0, 128),
        summary: summary.slice(0, 300),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const resolveAdminSession = async (user: User) => {
    const emailLower = (user.email || '').toLowerCase();
    const adminRef = doc(db, 'admins', user.uid);
    const adminSnap = await getDoc(adminRef);

    if (adminSnap.exists()) {
      const member = adminSnap.data() as AdminMemberDoc;
      if (member.isBlocked) {
        setBlockedError(true);
        setAdminMember(null);
        return;
      }
      setAdminMember(member);
      // Update lastLoginAt & record login audit entry
      await updateDoc(adminRef, {
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        member,
        'LOGIN',
        'admin',
        member.uid,
        `Sessão iniciada (${member.email}, Nível ${member.level})`
      );
      return;
    }

    // Bootstrap Level 1 Owner account on first visit
    if (emailLower === OWNER_BOOTSTRAP_EMAIL) {
      const ownerDoc: AdminMemberDoc = {
        uid: user.uid,
        email: emailLower,
        displayName: user.displayName || 'Proprietário NHIMY',
        level: 1,
        isBlocked: false,
        invitedByUid: user.uid,
      };
      await setDoc(adminRef, {
        ...ownerDoc,
        lastLoginAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAdminMember(ownerDoc);
      await writeAuditLog(
        ownerDoc,
        'BOOTSTRAP_OWNER_LOGIN',
        'admin',
        ownerDoc.uid,
        `Conta proprietária Nível 1 ativada (${ownerDoc.email})`
      );
      return;
    }

    // Check if invited by Level 1 Owner
    if (emailLower) {
      const inviteSnap = await getDoc(doc(db, 'adminInvites', emailLower));
      if (inviteSnap.exists()) {
        const invite = inviteSnap.data() as Omit<AdminInviteDoc, 'id'>;
        if (!invite.revoked) {
          const newMember: AdminMemberDoc = {
            uid: user.uid,
            email: emailLower,
            displayName: user.displayName || invite.displayName || emailLower.split('@')[0],
            level: invite.level,
            isBlocked: false,
            invitedByUid: invite.invitedByUid,
          };
          await setDoc(adminRef, {
            ...newMember,
            lastLoginAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setAdminMember(newMember);
          await writeAuditLog(
            newMember,
            'INVITED_MEMBER_ACTIVATED',
            'admin',
            newMember.uid,
            `Membro convidado ativado (${newMember.email}, Nível ${newMember.level})`
          );
          return;
        }
      }
    }

    setUnauthorizedError(true);
    setAdminMember(null);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setUnauthorizedError(false);
      setBlockedError(false);
      setAdminMember(null);
      setTwoFactorDoc(null);
      setTwoFactorLoading(false);
      setTwoFactorSessionOkState(false);
      loggedChallengeForUidRef.current = null;
      setEntities([]);
      setTouristsCount(0);
      setModerationReports([]);
      setSosAlerts([]);
      setTeamMembers([]);
      setTeamInvites([]);
      setAuditLogs([]);
      setPartnerGroups([]);
      setPartners([]);

      if (!user || !user.emailVerified) {
        setAuthReady(true);
        return;
      }

      const emailLower = (user.email || '').toLowerCase();
      if (emailLower !== OWNER_BOOTSTRAP_EMAIL) {
        // Silently check whether this signed-in user already has /admins/{uid} or an unrevoked invite
        try {
          const adminProbe = await getDoc(doc(db, 'admins', user.uid));
          if (!adminProbe.exists()) {
            let hasActiveInvite = false;
            if (emailLower) {
              try {
                const inviteProbe = await getDoc(doc(db, 'adminInvites', emailLower));
                hasActiveInvite = inviteProbe.exists() && !(inviteProbe.data() as { revoked?: boolean }).revoked;
              } catch {
                hasActiveInvite = false;
              }
            }
            if (!hasActiveInvite) {
              setAuthReady(true);
              return;
            }
          }
        } catch {
          setAuthReady(true);
          return;
        }
      }

      setLoadingData(true);
      try {
        await resolveAdminSession(user);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `admins/${user.uid}`);
      } finally {
        setLoadingData(false);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const fetchCatalogCountsForEntities = async (
    targetEntities: EntityProfileDoc[],
    force = false
  ) => {
    if (!adminMember || adminMember.isBlocked) return;
    if (adminMember.level <= 2 && !twoFactorVerified) return;
    const candidates = targetEntities
      .slice(0, 100)
      .filter((e) => force || !fetchedCatalogIdsRef.current.has(e.id));
    if (candidates.length === 0) return;

    candidates.forEach((e) => fetchedCatalogIdsRef.current.add(e.id));
    const entries = await Promise.all(
      candidates.map(async (ent) => {
        try {
          const snap = await getCountFromServer(
            collection(db, 'entities', ent.id, 'catalogItems')
          );
          return [ent.id, snap.data().count] as const;
        } catch {
          // Leave absent (null) so Trust Score marks catalog as N/D instead of inventing 0
          return null;
        }
      })
    );
    const updates: Record<string, number> = {};
    for (const pair of entries) {
      if (pair) updates[pair[0]] = pair[1];
    }
    if (Object.keys(updates).length > 0) {
      setEntityCatalogCounts((prev) => ({ ...prev, ...updates }));
    }
  };

  const ADMIN_ENTITIES_PAGE_SIZE = 50;
  const ADMIN_TOURISTS_PAGE_SIZE = 50;
  const ADMIN_MODERATION_PAGE_SIZE = 40;
  const ADMIN_SOS_PAGE_SIZE = 30;
  const ADMIN_AUDIT_PAGE_SIZE = 40;

  const mergeById = <T extends { id: string }>(primary: T[], extra: T[]): T[] => {
    const map = new Map<string, T>();
    for (const item of extra) map.set(item.id, item);
    for (const item of primary) map.set(item.id, item);
    return Array.from(map.values());
  };

  const refreshLiveCounts = async () => {
    if (!adminMember || adminMember.isBlocked) return;
    if (adminMember.level <= 2 && !twoFactorVerified) return;
    try {
      const touristsRef = collection(db, 'tourists');
      const [
        countSnap,
        aggSnap,
        entCountSnap,
        modCountSnap,
        auditCountSnap,
        touristsSnap,
        reviewsSnap,
      ] = await Promise.all([
        getCountFromServer(touristsRef),
        getAggregateFromServer(touristsRef, { totalVisits: sum('visitsCount') }).catch(() => null),
        getCountFromServer(collection(db, 'entities')).catch(() => null),
        getCountFromServer(collection(db, 'moderationReports')).catch(() => null),
        adminMember.level === 1
          ? getCountFromServer(collection(db, 'adminAuditLogs')).catch(() => null)
          : Promise.resolve(null),
        getDocs(query(touristsRef, orderBy(documentId()), limit(ADMIN_TOURISTS_PAGE_SIZE))).catch(
          () => null
        ),
        getDocs(query(collection(db, 'reviews'), limit(500))).catch(() => null),
      ]);
      setTouristsCount(countSnap.data().count);
      if (aggSnap) {
        setTotalTouristVisits(Math.max(0, Number(aggSnap.data().totalVisits) || 0));
      }
      if (entCountSnap) setEntitiesTotalCount(entCountSnap.data().count);
      if (modCountSnap) setModerationTotalCount(modCountSnap.data().count);
      if (auditCountSnap) setAuditLogsTotalCount(auditCountSnap.data().count);
      if (touristsSnap) {
        touristsCursorRef.current =
          touristsSnap.docs.length > 0 ? touristsSnap.docs[touristsSnap.docs.length - 1] : null;
        setTouristsHasMore(touristsSnap.docs.length >= ADMIN_TOURISTS_PAGE_SIZE);
        setTouristsList(
          touristsSnap.docs.map((d) => ({
            ...(d.data() as Omit<TouristProfileDoc, 'uid'>),
            uid: (d.data() as Partial<TouristProfileDoc>).uid || d.id,
          }))
        );
      }
      if (reviewsSnap) {
        setReviewsList(
          reviewsSnap.docs.map((d) => ({
            ...(d.data() as Omit<VerifiedReviewDoc, 'id'>),
            id: d.id,
          }))
        );
      }
      if (entities.length > 0) {
        await fetchCatalogCountsForEntities(entities, true);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'tourists');
    }
  };

  const loadMoreEntities = async () => {
    if (!adminMember || entitiesLoadingMore || !entitiesCursorRef.current) return;
    setEntitiesLoadingMore(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'entities'),
          orderBy(documentId()),
          startAfter(entitiesCursorRef.current),
          limit(ADMIN_ENTITIES_PAGE_SIZE)
        )
      );
      if (snap.docs.length > 0) {
        entitiesCursorRef.current = snap.docs[snap.docs.length - 1];
        const nextItems = snap.docs.map((d) => ({
          ...(d.data() as Omit<EntityProfileDoc, 'id'>),
          id: d.id,
        }));
        extraEntitiesRef.current = mergeById(nextItems, extraEntitiesRef.current);
        setEntities((prev) => {
          const merged = mergeById(prev, extraEntitiesRef.current);
          void fetchCatalogCountsForEntities(nextItems, false);
          return merged;
        });
      }
      setEntitiesHasMore(snap.docs.length >= ADMIN_ENTITIES_PAGE_SIZE);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'entities');
    } finally {
      setEntitiesLoadingMore(false);
    }
  };

  const loadMoreTourists = async () => {
    if (!adminMember || touristsLoadingMore || !touristsCursorRef.current) return;
    setTouristsLoadingMore(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'tourists'),
          orderBy(documentId()),
          startAfter(touristsCursorRef.current),
          limit(ADMIN_TOURISTS_PAGE_SIZE)
        )
      );
      if (snap.docs.length > 0) {
        touristsCursorRef.current = snap.docs[snap.docs.length - 1];
        const nextItems = snap.docs.map((d) => ({
          ...(d.data() as Omit<TouristProfileDoc, 'uid'>),
          uid: (d.data() as Partial<TouristProfileDoc>).uid || d.id,
        }));
        setTouristsList((prev) => {
          const map = new Map<string, TouristProfileDoc>();
          for (const t of prev) map.set(t.uid, t);
          for (const t of nextItems) map.set(t.uid, t);
          return Array.from(map.values());
        });
      }
      setTouristsHasMore(snap.docs.length >= ADMIN_TOURISTS_PAGE_SIZE);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'tourists');
    } finally {
      setTouristsLoadingMore(false);
    }
  };

  const loadMoreModerationReports = async () => {
    if (!adminMember || moderationLoadingMore || !moderationCursorRef.current) return;
    setModerationLoadingMore(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'moderationReports'),
          orderBy(documentId()),
          startAfter(moderationCursorRef.current),
          limit(ADMIN_MODERATION_PAGE_SIZE)
        )
      );
      if (snap.docs.length > 0) {
        moderationCursorRef.current = snap.docs[snap.docs.length - 1];
        const nextItems = snap.docs.map((d) => ({
          ...(d.data() as Omit<ModerationReportDoc, 'id'>),
          id: d.id,
        }));
        extraModerationRef.current = mergeById(nextItems, extraModerationRef.current);
        setModerationReports((prev) => mergeById(prev, extraModerationRef.current));
      }
      setModerationHasMore(snap.docs.length >= ADMIN_MODERATION_PAGE_SIZE);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'moderationReports');
    } finally {
      setModerationLoadingMore(false);
    }
  };

  const loadMoreSosAlerts = async () => {
    if (!adminMember || sosLoadingMore || !sosCursorRef.current) return;
    setSosLoadingMore(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'sosAlerts'),
          orderBy('createdAt', 'desc'),
          startAfter(sosCursorRef.current),
          limit(ADMIN_SOS_PAGE_SIZE)
        )
      );
      if (snap.docs.length > 0) {
        sosCursorRef.current = snap.docs[snap.docs.length - 1];
        const nextItems = snap.docs.map((d) => ({
          ...(d.data() as Omit<SosAlertDoc, 'id'>),
          id: d.id,
        }));
        extraSosRef.current = mergeById(nextItems, extraSosRef.current);
        setSosAlerts((prev) => mergeById(prev, extraSosRef.current));
      }
      setSosHasMore(snap.docs.length >= ADMIN_SOS_PAGE_SIZE);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'sosAlerts');
    } finally {
      setSosLoadingMore(false);
    }
  };

  const loadMoreAuditLogs = async () => {
    if (!adminMember || adminMember.level !== 1 || auditLogsLoadingMore || !auditLogsCursorRef.current) return;
    setAuditLogsLoadingMore(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'adminAuditLogs'),
          orderBy('createdAt', 'desc'),
          startAfter(auditLogsCursorRef.current),
          limit(ADMIN_AUDIT_PAGE_SIZE)
        )
      );
      if (snap.docs.length > 0) {
        auditLogsCursorRef.current = snap.docs[snap.docs.length - 1];
        const nextItems = snap.docs.map((d) => ({
          ...(d.data() as Omit<AdminAuditLogDoc, 'id'>),
          id: d.id,
        }));
        extraAuditLogsRef.current = mergeById(nextItems, extraAuditLogsRef.current);
        setAuditLogs((prev) => mergeById(prev, extraAuditLogsRef.current));
      }
      setAuditLogsHasMore(snap.docs.length >= ADMIN_AUDIT_PAGE_SIZE);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'adminAuditLogs');
    } finally {
      setAuditLogsLoadingMore(false);
    }
  };

  // Watch own admin doc (for instant 1-click block) + mandatory 2FA doc for Level 1 & Level 2
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified || !adminMember) {
      return;
    }

    const unsubSelf = onSnapshot(
      doc(db, 'admins', adminMember.uid),
      (snap) => {
        if (snap.exists()) {
          const updated = snap.data() as AdminMemberDoc;
          if (updated.isBlocked) {
            setBlockedError(true);
            setAdminMember(null);
            setTwoFactorDoc(null);
            setTwoFactorLoading(false);
          } else {
            setAdminMember(updated);
          }
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `admins/${adminMember.uid}`)
    );

    if (adminMember.isBlocked || adminMember.level > 2) {
      setTwoFactorDoc(null);
      setTwoFactorLoading(false);
      return () => unsubSelf();
    }

    setTwoFactorLoading(true);
    setTwoFactorSessionOkState(readTwoFactorSessionOk(adminMember.uid));

    const unsub2fa = onSnapshot(
      doc(db, 'adminTwoFactor', adminMember.uid),
      (snap) => {
        const docData = snap.exists() ? (snap.data() as AdminTwoFactorDoc) : null;
        setTwoFactorDoc(docData);
        setTwoFactorSessionOkState(readTwoFactorSessionOk(adminMember.uid));
        setTwoFactorLoading(false);

        const sessionValid =
          Boolean(docData?.enabled && docData.totpSecret) &&
          Number(docData?.verifiedUntilMs || 0) > Date.now() &&
          readTwoFactorSessionOk(adminMember.uid);

        if (!sessionValid && loggedChallengeForUidRef.current !== adminMember.uid) {
          loggedChallengeForUidRef.current = adminMember.uid;
          void writeAuditLog(
            adminMember,
            'TWO_FACTOR_CHALLENGE_REQUIRED',
            'adminTwoFactor',
            adminMember.uid,
            docData?.enabled
              ? `Verificação 2FA obrigatória exigida para ${adminMember.email} (Nível ${adminMember.level})`
              : `Ativação inicial de 2FA obrigatória exigida para ${adminMember.email} (Nível ${adminMember.level})`
          ).catch(() => {});
        }
      },
      (error) => {
        setTwoFactorLoading(false);
        handleFirestoreError(error, OperationType.GET, `adminTwoFactor/${adminMember.uid}`);
      }
    );

    return () => {
      unsubSelf();
      unsub2fa();
    };
  }, [authReady, authUser, adminMember?.uid, adminMember?.level, adminMember?.isBlocked]);

  // Real-time listeners for active NHIMY admin members (strictly gated on 2FA for Level 1 & 2)
  useEffect(() => {
    if (
      !authReady ||
      !authUser ||
      !authUser.emailVerified ||
      !adminMember ||
      adminMember.isBlocked ||
      (adminMember.level <= 2 && !twoFactorVerified)
    ) {
      setEntities([]);
      setEntitiesTotalCount(null);
      setEntitiesHasMore(false);
      entitiesCursorRef.current = null;
      extraEntitiesRef.current = [];
      setTouristsCount(0);
      setTotalTouristVisits(0);
      setTouristsList([]);
      setTouristsHasMore(false);
      touristsCursorRef.current = null;
      setReviewsList([]);
      setEntityCatalogCounts({});
      fetchedCatalogIdsRef.current.clear();
      setModerationReports([]);
      setModerationTotalCount(null);
      setModerationHasMore(false);
      moderationCursorRef.current = null;
      extraModerationRef.current = [];
      setSosAlerts([]);
      setSosHasMore(false);
      sosCursorRef.current = null;
      extraSosRef.current = [];
      setTeamMembers([]);
      setTeamInvites([]);
      setAuditLogs([]);
      setAuditLogsTotalCount(null);
      setAuditLogsHasMore(false);
      auditLogsCursorRef.current = null;
      extraAuditLogsRef.current = [];
      setScheduledReports([]);
      setPartnerGroups([]);
      setPartners([]);
      return;
    }

    const unsubEntities = onSnapshot(
      query(collection(db, 'entities'), orderBy(documentId()), limit(ADMIN_ENTITIES_PAGE_SIZE)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as Omit<EntityProfileDoc, 'id'>),
          id: d.id,
        }));
        if (extraEntitiesRef.current.length === 0) {
          entitiesCursorRef.current =
            snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
          setEntitiesHasMore(snap.docs.length >= ADMIN_ENTITIES_PAGE_SIZE);
        }
        const merged = mergeById(list, extraEntitiesRef.current);
        setEntities(merged);
        void fetchCatalogCountsForEntities(list, false);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'entities')
    );

    const unsubModeration = onSnapshot(
      query(
        collection(db, 'moderationReports'),
        orderBy(documentId()),
        limit(ADMIN_MODERATION_PAGE_SIZE)
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as Omit<ModerationReportDoc, 'id'>),
          id: d.id,
        }));
        if (extraModerationRef.current.length === 0) {
          moderationCursorRef.current =
            snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
          setModerationHasMore(snap.docs.length >= ADMIN_MODERATION_PAGE_SIZE);
        }
        setModerationReports(mergeById(list, extraModerationRef.current));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'moderationReports')
    );

    const unsubSos = onSnapshot(
      query(
        collection(db, 'sosAlerts'),
        orderBy('createdAt', 'desc'),
        limit(ADMIN_SOS_PAGE_SIZE)
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as Omit<SosAlertDoc, 'id'>),
          id: d.id,
        }));
        if (extraSosRef.current.length === 0) {
          sosCursorRef.current = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
          setSosHasMore(snap.docs.length >= ADMIN_SOS_PAGE_SIZE);
        }
        setSosAlerts(mergeById(list, extraSosRef.current));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'sosAlerts')
    );

    refreshLiveCounts();

    let unsubTeam = () => {};
    let unsubInvites = () => {};
    let unsubLogs = () => {};

    // Level 1 EXCLUSIVE confidential listeners
    if (adminMember.level === 1) {
      unsubTeam = onSnapshot(
        query(collection(db, 'admins'), limit(100)),
        (snap) => {
          setTeamMembers(snap.docs.map((d) => d.data() as AdminMemberDoc));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'admins')
      );

      unsubInvites = onSnapshot(
        query(collection(db, 'adminInvites'), limit(100)),
        (snap) => {
          setTeamInvites(
            snap.docs.map((d) => ({ ...(d.data() as Omit<AdminInviteDoc, 'id'>), id: d.id }))
          );
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'adminInvites')
      );

      unsubLogs = onSnapshot(
        query(
          collection(db, 'adminAuditLogs'),
          orderBy('createdAt', 'desc'),
          limit(ADMIN_AUDIT_PAGE_SIZE)
        ),
        (snap) => {
          const list = snap.docs.map((d) => ({
            ...(d.data() as Omit<AdminAuditLogDoc, 'id'>),
            id: d.id,
          }));
          if (extraAuditLogsRef.current.length === 0) {
            auditLogsCursorRef.current =
              snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
            setAuditLogsHasMore(snap.docs.length >= ADMIN_AUDIT_PAGE_SIZE);
          }
          setAuditLogs(mergeById(list, extraAuditLogsRef.current));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'adminAuditLogs')
      );
    } else {
      setTeamMembers([]);
      setTeamInvites([]);
      setAuditLogs([]);
    }

    let unsubScheduledReports = () => {};
    if (adminMember.level <= 2) {
      unsubScheduledReports = onSnapshot(
        query(collection(db, 'scheduledReports'), limit(100)),
        (snap) => {
          setScheduledReports(
            snap.docs.map((d) => ({ ...(d.data() as Omit<ScheduledReportDoc, 'id'>), id: d.id }))
          );
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'scheduledReports')
      );
    } else {
      setScheduledReports([]);
    }

    let autoSeedDone = false;
    const unsubPartnerGroups = onSnapshot(
      query(collection(db, 'partnerGroups'), limit(40)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Omit<PartnerGroupDoc, 'id'>), id: d.id }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.namePt.localeCompare(b.namePt));
        setPartnerGroups(list);
        if (snap.empty && !autoSeedDone) {
          autoSeedDone = true;
          const batch = writeBatch(db);
          DEFAULT_PARTNER_GROUPS.forEach((grp) => {
            batch.set(doc(db, 'partnerGroups', grp.id), {
              id: grp.id,
              namePt: grp.namePt,
              nameEn: grp.nameEn,
              nameFr: grp.nameFr,
              sortOrder: grp.sortOrder,
              createdByUid: adminMember.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
          batch
            .commit()
            .then(() =>
              writeAuditLog(
                adminMember,
                'INIT_PARTNER_GROUPS',
                'partnerGroup',
                'default-groups',
                `Grupos padrão de parceiros inicializados (${DEFAULT_PARTNER_GROUPS.length})`
              )
            )
            .catch((err) => {
              console.warn('Auto-seed default partnerGroups skipped:', err);
            });
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'partnerGroups')
    );

    const unsubPartners = onSnapshot(
      query(collection(db, 'partners'), limit(150)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Omit<PartnerDoc, 'id'>), id: d.id }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));
        setPartners(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'partners')
    );

    return () => {
      unsubEntities();
      unsubModeration();
      unsubSos();
      unsubTeam();
      unsubInvites();
      unsubLogs();
      unsubScheduledReports();
      unsubPartnerGroups();
      unsubPartners();
    };
  }, [authReady, authUser, adminMember?.uid, adminMember?.level, adminMember?.isBlocked, twoFactorVerified]);

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerInvitedAdminAccount = async (
    email: string,
    password: string,
    displayName: string
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    await sendEmailVerification(cred.user);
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
      await resolveAdminSession(auth.currentUser);
      setAuthUser({ ...auth.currentUser });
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
    if (adminMember) {
      await writeAuditLog(
        adminMember,
        'PASSWORD_CHANGED',
        'admin',
        adminMember.uid,
        `Password própria alterada por ${adminMember.email}`
      );
    }
  };

  const requestTwoFactorSetup = async (): Promise<TwoFactorSetupPayload> => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    const token = await getFreshIdToken();
    const res = await fetch('/api/admin/2fa/setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
    });
    const data = (await res.json().catch(() => ({}))) as Partial<TwoFactorSetupPayload> & {
      error?: string;
    };
    if (!res.ok || !data.secret || !data.qrDataUrl || !data.otpauthUrl) {
      throw new Error(data.error || 'TWO_FACTOR_SETUP_FAILED');
    }
    return {
      secret: data.secret,
      otpauthUrl: data.otpauthUrl,
      qrDataUrl: data.qrDataUrl,
    };
  };

  const completeTwoFactorEnrollment = async (secret: string, code: string) => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    const cleanCode = code.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanCode)) {
      throw new Error('TWO_FACTOR_INVALID_CODE');
    }
    const token = await getFreshIdToken();
    const res = await fetch('/api/admin/2fa/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        secret,
        code: cleanCode,
        lastVerifiedStep: 0,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      valid?: boolean;
      error?: string;
      verifiedAtMs?: number;
      verifiedUntilMs?: number;
      matchedStep?: number;
      verificationProof?: string;
    };
    if (!res.ok || !data.valid || !data.verifiedAtMs || !data.verifiedUntilMs || !data.verificationProof) {
      await writeAuditLog(
        adminMember,
        'TWO_FACTOR_ENROLLMENT_FAILED',
        'adminTwoFactor',
        adminMember.uid,
        `Falha na ativação 2FA para ${adminMember.email} (${data.error || 'código inválido'})`
      ).catch(() => {});
      throw new Error(data.error || 'TWO_FACTOR_INVALID_CODE');
    }

    await setDoc(doc(db, 'adminTwoFactor', adminMember.uid), {
      uid: adminMember.uid,
      enabled: true,
      totpSecret: secret,
      verifiedAtMs: data.verifiedAtMs,
      verifiedUntilMs: data.verifiedUntilMs,
      verificationProof: data.verificationProof,
      lastVerifiedStep: data.matchedStep || 0,
      enrolledAtMs: data.verifiedAtMs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'admins', adminMember.uid), {
      twoFactorEnabled: true,
      updatedAt: serverTimestamp(),
    });

    writeTwoFactorSessionOk(adminMember.uid, true);
    setTwoFactorSessionOkState(true);

    await writeAuditLog(
      adminMember,
      'TWO_FACTOR_ENABLED',
      'adminTwoFactor',
      adminMember.uid,
      `2FA TOTP ativado e validado para ${adminMember.email} (Nível ${adminMember.level})`
    );
  };

  const verifyTwoFactorLogin = async (code: string) => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    if (!twoFactorDoc?.enabled || !twoFactorDoc.totpSecret) {
      throw new Error('TWO_FACTOR_SETUP_REQUIRED');
    }
    const cleanCode = code.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanCode)) {
      throw new Error('TWO_FACTOR_INVALID_CODE');
    }
    const token = await getFreshIdToken();
    const res = await fetch('/api/admin/2fa/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        secret: twoFactorDoc.totpSecret,
        code: cleanCode,
        lastVerifiedStep: Number(twoFactorDoc.lastVerifiedStep || 0),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      valid?: boolean;
      error?: string;
      verifiedAtMs?: number;
      verifiedUntilMs?: number;
      matchedStep?: number;
      verificationProof?: string;
    };
    if (!res.ok || !data.valid || !data.verifiedAtMs || !data.verifiedUntilMs || !data.verificationProof) {
      await writeAuditLog(
        adminMember,
        'TWO_FACTOR_VERIFICATION_FAILED',
        'adminTwoFactor',
        adminMember.uid,
        `Tentativa 2FA falhada para ${adminMember.email} (${data.error || 'código inválido'})`
      ).catch(() => {});
      throw new Error(data.error || 'TWO_FACTOR_INVALID_CODE');
    }

    await updateDoc(doc(db, 'adminTwoFactor', adminMember.uid), {
      verifiedAtMs: data.verifiedAtMs,
      verifiedUntilMs: data.verifiedUntilMs,
      verificationProof: data.verificationProof,
      lastVerifiedStep: data.matchedStep || 0,
      updatedAt: serverTimestamp(),
    });
    if (!adminMember.twoFactorEnabled) {
      await updateDoc(doc(db, 'admins', adminMember.uid), {
        twoFactorEnabled: true,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    writeTwoFactorSessionOk(adminMember.uid, true);
    setTwoFactorSessionOkState(true);

    await writeAuditLog(
      adminMember,
      'TWO_FACTOR_VERIFIED',
      'adminTwoFactor',
      adminMember.uid,
      `Sessão 2FA validada com sucesso (${adminMember.email}, Nível ${adminMember.level})`
    );
  };

  const lockTwoFactorSession = async () => {
    if (!adminMember || adminMember.level > 2) return;
    writeTwoFactorSessionOk(adminMember.uid, false);
    setTwoFactorSessionOkState(false);
    loggedChallengeForUidRef.current = adminMember.uid;
    if (twoFactorDoc?.enabled) {
      await updateDoc(doc(db, 'adminTwoFactor', adminMember.uid), {
        verifiedUntilMs: 0,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    await writeAuditLog(
      adminMember,
      'TWO_FACTOR_SESSION_LOCKED',
      'adminTwoFactor',
      adminMember.uid,
      `Sessão 2FA bloqueada manualmente por ${adminMember.email}`
    ).catch(() => {});
  };

  const resetMemberTwoFactor = async (memberUid: string) => {
    if (!adminMember || adminMember.level !== 1 || !twoFactorVerified) {
      throw new Error('LEVEL_1_ONLY');
    }
    if (!memberUid || memberUid === adminMember.uid) {
      throw new Error('CANNOT_RESET_OWN_2FA');
    }
    const targetMember = teamMembers.find((m) => m.uid === memberUid);
    await deleteDoc(doc(db, 'adminTwoFactor', memberUid)).catch(() => {});
    await updateDoc(doc(db, 'admins', memberUid), {
      twoFactorEnabled: false,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      adminMember,
      'RESET_MEMBER_TWO_FACTOR',
      'adminTwoFactor',
      memberUid,
      `2FA reposto pelo Nível 1 para ${targetMember?.email || memberUid}`
    );
  };

  const logout = async () => {
    if (adminMember) {
      writeTwoFactorSessionOk(adminMember.uid, false);
      setTwoFactorSessionOkState(false);
      if (adminMember.level <= 2 && twoFactorDoc?.enabled) {
        await updateDoc(doc(db, 'adminTwoFactor', adminMember.uid), {
          verifiedUntilMs: 0,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      try {
        await writeAuditLog(
          adminMember,
          'LOGOUT',
          'admin',
          adminMember.uid,
          `Sessão terminada (${adminMember.email})`
        );
      } catch {
        // Ignore audit failure during sign-out
      }
    }
    await signOut(auth);
  };

  const ALLOWED_PAYMENT_SLUGS = new Set([
    'multicaixa_express',
    'tpa',
    'visa',
    'mastercard',
    'transferencia',
    'local',
  ]);

  const syncPublicEntityRecord = async (entity: Partial<EntityProfileDoc> & { id: string }) => {
    const isEligible =
      entity.isActive !== false &&
      entity.hasValidGps === true &&
      isValidAngolaCoordinates(entity.latitude, entity.longitude);

    const publicRef = doc(db, 'publicEntities', entity.id);
    if (!isEligible) {
      await deleteDoc(publicRef).catch(() => {});
      invalidatePublicDirectoryCache();
      return;
    }

    const filteredMethods = Array.isArray(entity.paymentMethods)
      ? entity.paymentMethods.filter((m) => ALLOWED_PAYMENT_SLUGS.has(m))
      : [];

    const rawPayload: Record<string, unknown> = {
      id: entity.id,
      ownerUid: String(entity.ownerUid || 'unclaimed_admin_created').slice(0, 128),
      name: String(entity.name || 'Entidade').slice(0, 120),
      category: entity.category || 'hoteis',
      primaryProvinceId: entity.primaryProvinceId || 'luanda',
      otherProvinces: Array.isArray(entity.otherProvinces) ? entity.otherProvinces.slice(0, 21) : [],
      municipality: String(entity.municipality || '').slice(0, 120),
      referencePoint: String(entity.referencePoint || '').slice(0, 250),
      descriptionPt: entity.descriptionPt !== undefined ? String(entity.descriptionPt).slice(0, 1500) : undefined,
      descriptionEn: entity.descriptionEn !== undefined ? String(entity.descriptionEn).slice(0, 1500) : undefined,
      descriptionFr: entity.descriptionFr !== undefined ? String(entity.descriptionFr).slice(0, 1500) : undefined,
      latitude: Number(entity.latitude),
      longitude: Number(entity.longitude),
      hasValidGps: true,
      gpsConfirmedByAdmin: Boolean(entity.gpsConfirmedByAdmin),
      gpsMethod: entity.gpsMethod || 'presencial',
      entrancePhotoUrl: String(entity.entrancePhotoUrl || '').slice(0, 600),
      galleryPhotos: Array.isArray(entity.galleryPhotos) ? entity.galleryPhotos.slice(0, 10) : undefined,
      promoVideoUrl: entity.promoVideoUrl !== undefined ? String(entity.promoVideoUrl).slice(0, 600) : undefined,
      badgeStatus: entity.badgeStatus || 'pending',
      badgeActiveUntil: String(entity.badgeActiveUntil || '').slice(0, 40),
      paymentMethods:
        filteredMethods.length > 0 ? filteredMethods : ['multicaixa_express', 'local'],
      paymentInstructions: String(entity.paymentInstructions || '').slice(0, 400),
      basePriceAoa: Math.max(0, Number(entity.basePriceAoa) || 0),
      contactPhone: entity.contactPhone !== undefined ? String(entity.contactPhone).slice(0, 40) : undefined,
      openingHours: entity.openingHours !== undefined ? String(entity.openingHours).slice(0, 120) : undefined,
      dailyDishName: entity.dailyDishName !== undefined ? String(entity.dailyDishName).slice(0, 120) : undefined,
      dailyDishPhotoUrl: entity.dailyDishPhotoUrl !== undefined ? String(entity.dailyDishPhotoUrl).slice(0, 600) : undefined,
      dailyDishPriceAoa: entity.dailyDishPriceAoa !== undefined ? Math.max(0, Number(entity.dailyDishPriceAoa) || 0) : undefined,
      dailyDishAvailableUntil: entity.dailyDishAvailableUntil !== undefined ? String(entity.dailyDishAvailableUntil).slice(0, 20) : undefined,
      dailyDishPublishedDate: entity.dailyDishPublishedDate !== undefined ? String(entity.dailyDishPublishedDate).slice(0, 20) : undefined,
      weeklyMenu: Array.isArray(entity.weeklyMenu) ? entity.weeklyMenu.slice(0, 7) : undefined,
      houseFullOrRoomsMode: entity.houseFullOrRoomsMode,
      houseVideoUrl: entity.houseVideoUrl !== undefined ? String(entity.houseVideoUrl).slice(0, 600) : undefined,
      houseAmenities: Array.isArray(entity.houseAmenities) ? entity.houseAmenities.slice(0, 20) : undefined,
      houseCheckIn: entity.houseCheckIn !== undefined ? String(entity.houseCheckIn).slice(0, 20) : undefined,
      houseCheckOut: entity.houseCheckOut !== undefined ? String(entity.houseCheckOut).slice(0, 20) : undefined,
      houseSmokingAllowed: entity.houseSmokingAllowed,
      housePetsAllowed: entity.housePetsAllowed,
      guideAge: typeof entity.guideAge === 'number' ? entity.guideAge : undefined,
      guideLanguages: Array.isArray(entity.guideLanguages) ? entity.guideLanguages.slice(0, 12) : undefined,
      guideZones: Array.isArray(entity.guideZones) ? entity.guideZones.slice(0, 21) : undefined,
      hotelExtraServices: Array.isArray(entity.hotelExtraServices) ? entity.hotelExtraServices.slice(0, 15) : undefined,
      ...extractHealthSyncFields(entity),
      ...extractTransportSyncFields(entity),
      isActive: true,
      responseCount: Math.max(0, Number(entity.responseCount) || 0),
      totalResponseMs: Math.max(0, Number(entity.totalResponseMs) || 0),
      avgResponseMinutes:
        typeof entity.avgResponseMinutes === 'number' ? Math.max(0, entity.avgResponseMinutes) : 0,
    };

    const publicPayload = Object.fromEntries(
      Object.entries(rawPayload).filter(([, val]) => val !== undefined)
    ) as Omit<PublicEntityDoc, 'id'> & { id: string };

    await setDoc(publicRef, {
      ...publicPayload,
      updatedAt: serverTimestamp(),
    });
    invalidatePublicDirectoryCache();
  };

  const createEntityByAdmin = async (
    payload: CreateAdminEntityPayload
  ): Promise<AdminCreatedEntityHandoff> => {
    if (!adminMember || adminMember.level > 2) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }

    const cleanEmail = payload.entityEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('ADMIN_CREATE_ENTITY_EMAIL_REQUIRED');
    }
    const cleanPassword = payload.initialPassword.trim();
    if (cleanPassword.length < 6) {
      throw new Error('ADMIN_CREATE_ENTITY_PASSWORD_WEAK');
    }

    let linkedUid = '';
    try {
      linkedUid = await provisionEntityAuthAccount(cleanEmail, cleanPassword, payload.name);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const msg = err instanceof Error ? err.message : String(err || '');
      if (code === 'auth/email-already-in-use' || msg.includes('auth/email-already-in-use')) {
        throw new Error('ADMIN_ENTITY_AUTH_EMAIL_IN_USE');
      }
      throw err;
    }

    const entityId = `ent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `entities/${entityId}`;
    const coordsValid =
      payload.hasValidGps && isValidAngolaCoordinates(payload.latitude, payload.longitude);
    const cleanOtherProvinces = Array.isArray(payload.otherProvinces)
      ? Array.from(
          new Set(
            payload.otherProvinces
              .map((p) => p.trim())
              .filter((p) => p && p !== payload.primaryProvinceId)
          )
        ).slice(0, 21)
      : [];

    const newRecord: Record<string, unknown> = {
      id: entityId,
      ownerUid: linkedUid,
      entityEmail: cleanEmail.slice(0, 160),
      mustChangePassword: true,
      name: payload.name.trim().slice(0, 120),
      category: payload.category,
      primaryProvinceId: payload.primaryProvinceId,
      otherProvinces: cleanOtherProvinces,
      municipality: payload.municipality.trim().slice(0, 120),
      referencePoint: payload.referencePoint.trim().slice(0, 250),
      latitude: coordsValid ? Number(payload.latitude) : 0,
      longitude: coordsValid ? Number(payload.longitude) : 0,
      entrancePhotoUrl: payload.entrancePhotoUrl.trim().slice(0, 600),
      badgeStatus: payload.badgeStatus,
      badgeActiveUntil: payload.badgeStatus === 'active' ? payload.badgeActiveUntil.slice(0, 40) : '',
      paymentMethods: ['multicaixa_express', 'local'],
      paymentInstructions: '',
      basePriceAoa: Math.max(0, Number(payload.basePriceAoa) || 0),
      contactPhone: String(payload.contactPhone || '').trim().slice(0, 40),
      openingHours:
        payload.category === 'restaurantes' || payload.category === 'saude'
          ? '08:00 - 22:00'
          : payload.category === 'transportes_experiencias' &&
              payload.transportServiceType === 'combustivel'
            ? '06:00 - 22:00'
            : '',
      ...(payload.category === 'saude'
        ? buildInitialHealthEntityFields(payload.healthSubcategory)
        : {}),
      ...(payload.category === 'transportes_experiencias'
        ? buildInitialTransportEntityFields(payload.transportServiceType)
        : {}),
      isActive: true,
      gpsMethod: payload.gpsMethod,
      hasValidGps: coordsValid,
      gpsConfirmedByAdmin: coordsValid,
      verificationStage: coordsValid
        ? payload.badgeStatus === 'active'
          ? 'approved'
          : 'gps_verified'
        : 'pending_visit',
      verificationNote: coordsValid ? '' : 'Pendente de localização GPS.',
      badgeProposal: 'none',
      badgeProposalReason: '',
      badgeProposedByUid: '',
      responseCount: 0,
      totalResponseMs: 0,
      avgResponseMinutes: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'users', linkedUid), {
        uid: linkedUid,
        email: cleanEmail.slice(0, 160),
        displayName: payload.name.trim().slice(0, 120),
        role: 'entity',
        entityId,
        mustChangePassword: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'entities', entityId), newRecord);
      await syncPublicEntityRecord({
        ...(newRecord as unknown as EntityProfileDoc),
        id: entityId,
      });
      await writeAuditLog(
        adminMember,
        payload.duplicateOverrideIds && payload.duplicateOverrideIds.length > 0
          ? 'CREATE_ENTITY_DUPLICATE_OVERRIDE'
          : 'CREATE_ENTITY',
        'entity',
        entityId,
        payload.duplicateOverrideIds && payload.duplicateOverrideIds.length > 0
          ? `Criação confirmada após aviso de duplicado (${payload.name.trim()} · ${cleanEmail}) · Semelhantes: ${payload.duplicateOverrideIds.slice(0, 5).join(', ')}`
          : `Nova entidade vinculada (${payload.name.trim()} · ${cleanEmail}) · GPS: ${coordsValid ? payload.gpsMethod : 'pendente'} · Selo: ${payload.badgeStatus}`
      );
      return {
        entityId,
        entityName: payload.name.trim(),
        category: payload.category,
        healthSubcategory:
          payload.category === 'saude'
            ? payload.healthSubcategory || 'hospital_clinica'
            : undefined,
        transportServiceType:
          payload.category === 'transportes_experiencias'
            ? payload.transportServiceType || 'transporte_experiencia'
            : undefined,
        primaryProvinceId: payload.primaryProvinceId,
        otherProvinces: cleanOtherProvinces,
        email: cleanEmail,
        initialPassword: cleanPassword,
        loginUrl: `${window.location.origin}/?view=login`,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  };

  const updateEntityByAdmin = async (entityId: string, payload: UpdateAdminEntityPayload) => {
    if (!adminMember || adminMember.level > 2 || !twoFactorVerified) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const existing = entities.find((e) => e.id === entityId);
    if (!existing) {
      throw new Error('ENTITY_NOT_FOUND');
    }
    const cleanName = payload.name.trim().slice(0, 120);
    if (!cleanName) {
      throw new Error('ENTITY_NAME_REQUIRED');
    }
    if (payload.hasValidGps && !isValidAngolaCoordinates(payload.latitude, payload.longitude)) {
      throw new Error('COORDS_OUTSIDE_ANGOLA');
    }

    const cleanOtherProvinces = Array.isArray(payload.otherProvinces)
      ? Array.from(
          new Set(
            payload.otherProvinces
              .map((p) => p.trim())
              .filter((p) => p && p !== payload.primaryProvinceId)
          )
        ).slice(0, 21)
      : existing.otherProvinces || [];

    const coordsValid =
      payload.hasValidGps && isValidAngolaCoordinates(payload.latitude, payload.longitude);
    const nextLat = coordsValid ? Number(Number(payload.latitude).toFixed(6)) : 0;
    const nextLng = coordsValid ? Number(Number(payload.longitude).toFixed(6)) : 0;

    const patch: Record<string, unknown> = {
      name: cleanName,
      category: payload.category,
      primaryProvinceId: payload.primaryProvinceId,
      otherProvinces: cleanOtherProvinces,
      municipality: payload.municipality.trim().slice(0, 120),
      referencePoint: payload.referencePoint.trim().slice(0, 250),
      descriptionPt: String(payload.descriptionPt ?? existing.descriptionPt ?? '').trim().slice(0, 1500),
      descriptionEn: String(payload.descriptionEn ?? existing.descriptionEn ?? '').trim().slice(0, 1500),
      descriptionFr: String(payload.descriptionFr ?? existing.descriptionFr ?? '').trim().slice(0, 1500),
      openingHours: String(payload.openingHours ?? existing.openingHours ?? '').trim().slice(0, 120),
      contactPhone: String(payload.contactPhone ?? existing.contactPhone ?? '').trim().slice(0, 40),
      basePriceAoa: Math.max(0, Number(payload.basePriceAoa) || 0),
      entrancePhotoUrl: payload.entrancePhotoUrl.trim().slice(0, 600),
      gpsMethod: payload.gpsMethod,
      hasValidGps: coordsValid,
      gpsConfirmedByAdmin: coordsValid,
      latitude: nextLat,
      longitude: nextLng,
      isActive: Boolean(payload.isActive),
      badgeStatus: payload.badgeStatus,
      badgeActiveUntil:
        payload.badgeStatus === 'active' ? payload.badgeActiveUntil.trim().slice(0, 40) : '',
      verificationStage: payload.verificationStage,
      verificationNote: String(payload.verificationNote ?? existing.verificationNote ?? '').trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    };

    if (payload.category === 'saude') {
      const nextSub = payload.healthSubcategory || existing.healthSubcategory || 'hospital_clinica';
      if (existing.category !== 'saude') {
        Object.assign(patch, buildInitialHealthEntityFields(nextSub));
      } else {
        patch.healthSubcategory = nextSub;
      }
    }

    if (payload.category === 'transportes_experiencias') {
      const nextType =
        payload.transportServiceType || existing.transportServiceType || 'transporte_experiencia';
      if (existing.category !== 'transportes_experiencias') {
        Object.assign(patch, buildInitialTransportEntityFields(nextType));
      } else {
        patch.transportServiceType = nextType;
      }
    }

    const changedFields: string[] = [];
    if (existing.name !== cleanName) changedFields.push('nome');
    if (existing.category !== payload.category) changedFields.push('categoria');
    if (existing.primaryProvinceId !== payload.primaryProvinceId) changedFields.push('província');
    if ((existing.municipality || '') !== patch.municipality) changedFields.push('município');
    if ((existing.referencePoint || '') !== patch.referencePoint) changedFields.push('morada/ref');
    if ((existing.contactPhone || '') !== patch.contactPhone) changedFields.push('telefone');
    if (Number(existing.basePriceAoa || 0) !== patch.basePriceAoa) changedFields.push('preço');
    if ((existing.entrancePhotoUrl || '') !== patch.entrancePhotoUrl) changedFields.push('foto');
    if ((existing.openingHours || '') !== patch.openingHours) changedFields.push('horário');
    if (
      (existing.descriptionPt || '') !== patch.descriptionPt ||
      (existing.descriptionEn || '') !== patch.descriptionEn ||
      (existing.descriptionFr || '') !== patch.descriptionFr
    ) {
      changedFields.push('descrições');
    }
    if (
      Boolean(existing.hasValidGps) !== coordsValid ||
      Number(existing.latitude || 0) !== nextLat ||
      Number(existing.longitude || 0) !== nextLng
    ) {
      changedFields.push('GPS');
    }
    if ((existing.isActive !== false) !== Boolean(payload.isActive)) changedFields.push('estado ativo');
    if (existing.badgeStatus !== payload.badgeStatus) changedFields.push('selo');
    if ((existing.verificationStage || 'pending_visit') !== payload.verificationStage) {
      changedFields.push('verificação');
    }

    const path = `entities/${entityId}`;
    try {
      await updateDoc(doc(db, 'entities', entityId), patch);
      await syncPublicEntityRecord({
        ...existing,
        ...(patch as Partial<EntityProfileDoc>),
        id: entityId,
      });
      await writeAuditLog(
        adminMember,
        payload.duplicateOverrideIds && payload.duplicateOverrideIds.length > 0
          ? 'UPDATE_ENTITY_DUPLICATE_OVERRIDE'
          : 'UPDATE_ENTITY',
        'entity',
        entityId,
        payload.duplicateOverrideIds && payload.duplicateOverrideIds.length > 0
          ? `Edição confirmada após aviso de duplicado (${cleanName}) · Campos: ${changedFields.join(', ') || 'confirmados'} · Semelhantes: ${payload.duplicateOverrideIds.slice(0, 5).join(', ')}`
          : `Entidade editada (${cleanName}): ${changedFields.length > 0 ? changedFields.join(', ') : 'dados confirmados'}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
      throw error;
    }
  };

  const deleteEntityByAdmin = async (entityId: string) => {
    if (!adminMember || adminMember.level > 2 || !twoFactorVerified) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const existing = entities.find((e) => e.id === entityId);
    const entityLabel = existing ? `${existing.name} (${existing.primaryProvinceId})` : entityId;
    const path = `entities/${entityId}`;

    try {
      const subcollections = ['catalogItems', 'calendar', 'bookings', 'conversations', 'reviews'];
      for (const sub of subcollections) {
        const subSnap = await getDocs(query(collection(db, 'entities', entityId, sub), limit(300)));
        if (!subSnap.empty) {
          const docs = subSnap.docs;
          for (let i = 0; i < docs.length; i += 350) {
            const batch = writeBatch(db);
            docs.slice(i, i + 350).forEach((d) => batch.delete(d.ref));
            await batch.commit();
          }
        }
      }

      await deleteDoc(doc(db, 'publicEntities', entityId)).catch(() => {});
      await deleteDoc(doc(db, 'entities', entityId));
      invalidatePublicDirectoryCache();

      await writeAuditLog(
        adminMember,
        'DELETE_ENTITY',
        'entity',
        entityId,
        `Entidade eliminada definitivamente: ${entityLabel}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
      throw error;
    }
  };

  const bulkUpdateEntities = async (
    entityIds: string[],
    action: BulkEntityAction,
    options?: { badgeActiveUntil?: string; verificationConfirmed?: boolean }
  ): Promise<BulkEntityResult> => {
    if (!adminMember || adminMember.level > 2 || !twoFactorVerified) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const uniqueIds = Array.from(new Set(entityIds.filter(Boolean))).slice(0, 100);
    if (uniqueIds.length === 0) {
      throw new Error('BULK_EMPTY_SELECTION');
    }
    if (action === 'grant_badge' && !options?.verificationConfirmed) {
      throw new Error('BULK_BADGE_CONFIRM_REQUIRED');
    }

    const badgeUntil =
      (options?.badgeActiveUntil || '').trim().slice(0, 40) ||
      new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];

    const succeeded: { id: string; name: string }[] = [];
    const failed: { id: string; name: string; reason: string }[] = [];

    for (const id of uniqueIds) {
      const target = entities.find((e) => e.id === id);
      if (!target) {
        failed.push({ id, name: id, reason: 'Entidade não encontrada.' });
        continue;
      }

      try {
        if (action === 'grant_badge') {
          if (!target.hasValidGps || !isValidAngolaCoordinates(target.latitude, target.longitude)) {
            failed.push({
              id,
              name: target.name,
              reason: 'Sem GPS válido na porta em Angola (regra de tolerância zero).',
            });
            continue;
          }
          await updateDoc(doc(db, 'entities', id), {
            badgeStatus: 'active',
            badgeActiveUntil: badgeUntil,
            verificationStage: 'approved',
            badgeProposal: 'none',
            badgeProposalReason: '',
            badgeProposedByUid: '',
            updatedAt: serverTimestamp(),
          });
          await syncPublicEntityRecord({
            ...target,
            badgeStatus: 'active',
            badgeActiveUntil: badgeUntil,
          });
          succeeded.push({ id, name: target.name });
        } else if (action === 'approve') {
          const nextStage: VerificationStage =
            target.hasValidGps && isValidAngolaCoordinates(target.latitude, target.longitude)
              ? 'approved'
              : target.verificationStage || 'docs_checked';
          await updateDoc(doc(db, 'entities', id), {
            isActive: true,
            verificationStage: nextStage,
            updatedAt: serverTimestamp(),
          });
          await syncPublicEntityRecord({
            ...target,
            isActive: true,
          });
          succeeded.push({ id, name: target.name });
        } else {
          // suspend
          await updateDoc(doc(db, 'entities', id), {
            isActive: false,
            updatedAt: serverTimestamp(),
          });
          await syncPublicEntityRecord({
            ...target,
            isActive: false,
          });
          succeeded.push({ id, name: target.name });
        }
      } catch (err) {
        failed.push({
          id,
          name: target.name,
          reason: err instanceof Error ? err.message : 'Erro ao atualizar entidade.',
        });
      }
    }

    const actionTypeMap: Record<BulkEntityAction, string> = {
      approve: 'BULK_APPROVE_ENTITIES',
      suspend: 'BULK_SUSPEND_ENTITIES',
      grant_badge: 'BULK_GRANT_BADGE',
    };
    const actionLabelMap: Record<BulkEntityAction, string> = {
      approve: 'Aprovação em massa',
      suspend: 'Suspensão em massa',
      grant_badge: `Atribuição de selo em massa (até ${badgeUntil})`,
    };

    if (succeeded.length > 0 || failed.length > 0) {
      await writeAuditLog(
        adminMember,
        actionTypeMap[action],
        'entity',
        succeeded[0]?.id || uniqueIds[0],
        `${actionLabelMap[action]}: ${succeeded.length} sucesso(s), ${failed.length} falha(s) [${succeeded
          .slice(0, 6)
          .map((s) => s.name)
          .join(', ')}${succeeded.length > 6 ? '...' : ''}]`
      ).catch(() => {});
    }

    return { action, succeeded, failed };
  };

  const confirmEntityGps = async (
    entityId: string,
    payload: {
      latitude: number;
      longitude: number;
      gpsMethod: GpsMarkingMethod;
      entrancePhotoUrl?: string;
      referencePoint?: string;
    }
  ) => {
    if (!adminMember || adminMember.level > 2) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const target = entities.find((e) => e.id === entityId);
    if (!target) return;
    if (!isValidAngolaCoordinates(payload.latitude, payload.longitude)) {
      throw new Error('COORDS_OUTSIDE_ANGOLA');
    }

    const path = `entities/${entityId}`;
    const nextStage: VerificationStage =
      target.verificationStage === 'approved' ? 'approved' : 'gps_verified';

    const updatePatch: Record<string, unknown> = {
      latitude: Number(payload.latitude.toFixed(6)),
      longitude: Number(payload.longitude.toFixed(6)),
      gpsMethod: payload.gpsMethod,
      hasValidGps: true,
      gpsConfirmedByAdmin: true,
      verificationStage: nextStage,
      updatedAt: serverTimestamp(),
    };
    if (payload.entrancePhotoUrl !== undefined && payload.entrancePhotoUrl.trim()) {
      updatePatch.entrancePhotoUrl = payload.entrancePhotoUrl.trim().slice(0, 600);
    }
    if (payload.referencePoint !== undefined && payload.referencePoint.trim()) {
      updatePatch.referencePoint = payload.referencePoint.trim().slice(0, 250);
    }

    try {
      await updateDoc(doc(db, 'entities', entityId), updatePatch);
      await syncPublicEntityRecord({
        ...target,
        latitude: Number(payload.latitude.toFixed(6)),
        longitude: Number(payload.longitude.toFixed(6)),
        gpsMethod: payload.gpsMethod,
        hasValidGps: true,
        gpsConfirmedByAdmin: true,
        entrancePhotoUrl:
          payload.entrancePhotoUrl?.trim() || target.entrancePhotoUrl || '',
        referencePoint:
          payload.referencePoint?.trim() || target.referencePoint || '',
      });
      await writeAuditLog(
        adminMember,
        'CONFIRM_ENTITY_GPS',
        'entity',
        entityId,
        `Coordenadas GPS confirmadas (${payload.gpsMethod}: ${payload.latitude.toFixed(4)}, ${payload.longitude.toFixed(4)}) para ${target.name}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const updateSosAlertStatus = async (
    alertId: string,
    status: SosAlertStatus,
    responderNote: string
  ) => {
    if (!adminMember) return;
    const path = `sosAlerts/${alertId}`;
    try {
      await updateDoc(doc(db, 'sosAlerts', alertId), {
        status,
        responderNote: responderNote.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'UPDATE_SOS_ALERT',
        'sos',
        alertId,
        `Alerta SOS atualizado para ${status}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const setEntityBadge = async (
    entityId: string,
    badgeStatus: BadgeStatus,
    badgeActiveUntil: string
  ) => {
    if (!adminMember || adminMember.level > 2) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const target = entities.find((e) => e.id === entityId);
    const path = `entities/${entityId}`;
    try {
      await updateDoc(doc(db, 'entities', entityId), {
        badgeStatus,
        badgeActiveUntil: badgeStatus === 'active' ? badgeActiveUntil.slice(0, 40) : '',
        verificationStage: badgeStatus === 'active' ? 'approved' : 'pending_visit',
        badgeProposal: 'none',
        badgeProposalReason: '',
        badgeProposedByUid: '',
        updatedAt: serverTimestamp(),
      });
      if (target) {
        await syncPublicEntityRecord({
          ...target,
          badgeStatus,
          badgeActiveUntil: badgeStatus === 'active' ? badgeActiveUntil.slice(0, 40) : '',
        });
      }
      await writeAuditLog(
        adminMember,
        'SET_BADGE_STATUS',
        'entity',
        entityId,
        `Selo atualizado para ${badgeStatus}${badgeActiveUntil ? ` até ${badgeActiveUntil}` : ''}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const toggleEntityActive = async (entityId: string, isActive: boolean) => {
    if (!adminMember || adminMember.level > 2) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const target = entities.find((e) => e.id === entityId);
    const path = `entities/${entityId}`;
    try {
      await updateDoc(doc(db, 'entities', entityId), {
        isActive,
        updatedAt: serverTimestamp(),
      });
      if (target) {
        await syncPublicEntityRecord({
          ...target,
          isActive,
        });
      }
      await writeAuditLog(
        adminMember,
        isActive ? 'REACTIVATE_ENTITY' : 'DEACTIVATE_ENTITY',
        'entity',
        entityId,
        isActive ? 'Entidade reativada' : 'Entidade desativada pelo painel'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const decideBadgeProposal = async (
    entityId: string,
    approve: boolean,
    badgeActiveUntil?: string
  ) => {
    if (!adminMember || adminMember.level > 2) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const target = entities.find((e) => e.id === entityId);
    if (!target) return;

    const path = `entities/${entityId}`;
    try {
      let nextBadgeStatus: BadgeStatus = target.badgeStatus;
      let nextUntil = target.badgeActiveUntil;

      if (approve) {
        if (target.badgeProposal === 'remove') {
          nextBadgeStatus = 'expired';
          nextUntil = '';
        } else if (target.badgeProposal === 'grant') {
          nextBadgeStatus = 'active';
          nextUntil = badgeActiveUntil || new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];
        }
      }

      await updateDoc(doc(db, 'entities', entityId), {
        badgeStatus: nextBadgeStatus,
        badgeActiveUntil: nextUntil,
        verificationStage: approve && nextBadgeStatus === 'active' ? 'approved' : target.verificationStage || 'pending_visit',
        badgeProposal: 'none',
        badgeProposalReason: '',
        badgeProposedByUid: '',
        updatedAt: serverTimestamp(),
      });

      await syncPublicEntityRecord({
        ...target,
        badgeStatus: nextBadgeStatus,
        badgeActiveUntil: nextUntil,
      });

      await writeAuditLog(
        adminMember,
        approve ? 'APPROVE_BADGE_PROPOSAL' : 'REJECT_BADGE_PROPOSAL',
        'entity',
        entityId,
        `${approve ? 'Aprovada' : 'Rejeitada'} proposta de selo (${target.badgeProposal}) para ${target.name}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const updateVerificationProgress = async (
    entityId: string,
    stage: VerificationStage,
    note: string
  ) => {
    if (!adminMember) return;
    const path = `entities/${entityId}`;
    try {
      await updateDoc(doc(db, 'entities', entityId), {
        verificationStage: stage,
        verificationNote: note.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'UPDATE_VERIFICATION',
        'entity',
        entityId,
        `Estado de verificação atualizado para ${stage}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const proposeBadgeAction = async (
    entityId: string,
    proposal: BadgeProposalType,
    reason: string
  ) => {
    if (!adminMember) return;
    const path = `entities/${entityId}`;
    try {
      await updateDoc(doc(db, 'entities', entityId), {
        badgeProposal: proposal,
        badgeProposalReason: reason.trim().slice(0, 300),
        badgeProposedByUid: adminMember.uid,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'PROPOSE_BADGE_CHANGE',
        'entity',
        entityId,
        `Proposta (${proposal}) submetida para decisão de Nível 1/2: ${reason.trim().slice(0, 120)}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const createModerationReport = async (payload: {
    targetEntityId: string;
    targetEntityName: string;
    sourceType: ModerationSourceType;
    reporterLabel: string;
    reason: string;
  }) => {
    if (!adminMember) return;
    const reportId = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `moderationReports/${reportId}`;
    try {
      await setDoc(doc(db, 'moderationReports', reportId), {
        targetEntityId: payload.targetEntityId.slice(0, 128),
        targetEntityName: payload.targetEntityName.trim().slice(0, 140),
        sourceType: payload.sourceType,
        reporterLabel: payload.reporterLabel.trim().slice(0, 120),
        reason: payload.reason.trim().slice(0, 600),
        status: 'open',
        operationalNote: '',
        resolutionNote: '',
        createdByUid: adminMember.uid,
        resolvedByUid: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'CREATE_MODERATION_REPORT',
        'moderation',
        reportId,
        `Ocorrência registada contra ${payload.targetEntityName.trim()}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const addOperationalReportNote = async (
    reportId: string,
    operationalNote: string,
    moveToUnderReview = true
  ) => {
    if (!adminMember) return;
    const path = `moderationReports/${reportId}`;
    try {
      await updateDoc(doc(db, 'moderationReports', reportId), {
        operationalNote: operationalNote.trim().slice(0, 400),
        status: moveToUnderReview ? 'under_review' : 'open',
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'NOTE_MODERATION_REPORT',
        'moderation',
        reportId,
        `Nota operacional registada na ocorrência`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const moderateReport = async (
    reportId: string,
    status: ModerationStatus,
    resolutionNote: string
  ) => {
    if (!adminMember || adminMember.level > 2) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const path = `moderationReports/${reportId}`;
    try {
      await updateDoc(doc(db, 'moderationReports', reportId), {
        status,
        resolutionNote: resolutionNote.trim().slice(0, 400),
        resolvedByUid: adminMember.uid,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'MODERATE_REPORT',
        'moderation',
        reportId,
        `Moderação fechada com estado: ${status}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const sendInviteEmailViaServer = async (
    recipientEmail: string,
    recipientName: string,
    level: AdminLevel,
    inviteUrl: string
  ): Promise<{ ok: boolean; status: InviteEmailDeliveryStatus; sentAtMs?: number; error?: string; missingConfig?: boolean }> => {
    try {
      const token = await getFreshIdToken();
      const res = await fetch('/api/admin/send-invite-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          recipientEmail,
          recipientName,
          level,
          inviteUrl,
          inviterName: adminMember?.displayName || 'Proprietário NHIMY',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        status?: InviteEmailDeliveryStatus;
        sentAtMs?: number;
        error?: string;
        missingConfig?: boolean;
      };
      if (!res.ok || !data.ok) {
        return {
          ok: false,
          status: 'failed',
          missingConfig: Boolean(data.missingConfig),
          error: data.error || `HTTP ${res.status}`,
        };
      }
      return {
        ok: true,
        status: 'sent',
        sentAtMs: data.sentAtMs || Date.now(),
      };
    } catch (err) {
      return {
        ok: false,
        status: 'failed',
        error: err instanceof Error ? err.message : 'INVITE_EMAIL_SEND_FAILED',
      };
    }
  };

  const inviteTeamMember = async (
    email: string,
    displayName: string,
    level: AdminLevel
  ): Promise<InviteEmailResult> => {
    if (!adminMember || adminMember.level !== 1 || !twoFactorVerified) {
      throw new Error('LEVEL_1_ONLY');
    }
    const inviteKey = email.trim().toLowerCase();
    const cleanName = displayName.trim().slice(0, 120);
    const inviteUrl = `${window.location.origin}/?view=admin&invite=${encodeURIComponent(inviteKey)}`;
    const path = `adminInvites/${inviteKey}`;

    try {
      await setDoc(doc(db, 'adminInvites', inviteKey), {
        email: inviteKey.slice(0, 160),
        displayName: cleanName,
        level,
        revoked: false,
        invitedByUid: adminMember.uid,
        emailDeliveryStatus: 'pending',
        emailDeliveryError: '',
        emailLastAttemptAtMs: Date.now(),
        emailSentAtMs: 0,
        inviteUrl: inviteUrl.slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'INVITE_TEAM_MEMBER',
        'adminInvite',
        inviteKey,
        `Convite emitido para ${inviteKey} (Nível ${level})`
      );

      const delivery = await sendInviteEmailViaServer(inviteKey, cleanName, level, inviteUrl);

      await updateDoc(doc(db, 'adminInvites', inviteKey), {
        emailDeliveryStatus: delivery.ok ? 'sent' : 'failed',
        emailDeliveryError: delivery.ok ? '' : String(delivery.error || '').slice(0, 300),
        emailLastAttemptAtMs: Date.now(),
        emailSentAtMs: delivery.ok ? delivery.sentAtMs || Date.now() : 0,
        updatedAt: serverTimestamp(),
      });

      await writeAuditLog(
        adminMember,
        delivery.ok ? 'INVITE_EMAIL_SENT' : 'INVITE_EMAIL_FAILED',
        'adminInvite',
        inviteKey,
        delivery.ok
          ? `E-mail de convite enviado automaticamente para ${inviteKey}`
          : `Falha no envio automático de e-mail para ${inviteKey}: ${String(delivery.error || '').slice(0, 160)}`
      ).catch(() => {});

      return {
        email: inviteKey,
        emailDeliveryStatus: delivery.ok ? 'sent' : 'failed',
        emailDeliveryError: delivery.error,
        missingConfig: delivery.missingConfig,
        inviteUrl,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  };

  const resendInviteEmail = async (emailKey: string): Promise<InviteEmailResult> => {
    if (!adminMember || adminMember.level !== 1 || !twoFactorVerified) {
      throw new Error('LEVEL_1_ONLY');
    }
    const cleanKey = emailKey.trim().toLowerCase();
    const path = `adminInvites/${cleanKey}`;
    const existing = teamInvites.find((i) => i.id === cleanKey);
    let inviteData = existing;
    if (!inviteData) {
      const snap = await getDoc(doc(db, 'adminInvites', cleanKey));
      if (!snap.exists()) {
        throw new Error('INVITE_NOT_FOUND');
      }
      inviteData = { ...(snap.data() as Omit<AdminInviteDoc, 'id'>), id: snap.id };
    }

    const inviteUrl =
      inviteData.inviteUrl ||
      `${window.location.origin}/?view=admin&invite=${encodeURIComponent(cleanKey)}`;

    try {
      await updateDoc(doc(db, 'adminInvites', cleanKey), {
        emailDeliveryStatus: 'pending',
        emailDeliveryError: '',
        emailLastAttemptAtMs: Date.now(),
        updatedAt: serverTimestamp(),
      });

      const delivery = await sendInviteEmailViaServer(
        cleanKey,
        inviteData.displayName || cleanKey,
        inviteData.level,
        inviteUrl
      );

      await updateDoc(doc(db, 'adminInvites', cleanKey), {
        emailDeliveryStatus: delivery.ok ? 'sent' : 'failed',
        emailDeliveryError: delivery.ok ? '' : String(delivery.error || '').slice(0, 300),
        emailLastAttemptAtMs: Date.now(),
        emailSentAtMs: delivery.ok ? delivery.sentAtMs || Date.now() : 0,
        updatedAt: serverTimestamp(),
      });

      await writeAuditLog(
        adminMember,
        delivery.ok ? 'RESEND_INVITE_EMAIL' : 'INVITE_EMAIL_FAILED',
        'adminInvite',
        cleanKey,
        delivery.ok
          ? `E-mail de convite reenviado para ${cleanKey}`
          : `Reenvio de e-mail falhou para ${cleanKey}: ${String(delivery.error || '').slice(0, 160)}`
      ).catch(() => {});

      return {
        email: cleanKey,
        emailDeliveryStatus: delivery.ok ? 'sent' : 'failed',
        emailDeliveryError: delivery.error,
        missingConfig: delivery.missingConfig,
        inviteUrl,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
      throw error;
    }
  };

  const updateTeamMemberLevel = async (memberUid: string, level: AdminLevel) => {
    if (!adminMember || adminMember.level !== 1) {
      throw new Error('LEVEL_1_ONLY');
    }
    const path = `admins/${memberUid}`;
    try {
      await updateDoc(doc(db, 'admins', memberUid), {
        level,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'UPDATE_MEMBER_LEVEL',
        'admin',
        memberUid,
        `Nível do membro alterado para Nível ${level}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const toggleBlockTeamMember = async (memberUid: string, isBlocked: boolean) => {
    if (!adminMember || adminMember.level !== 1) {
      throw new Error('LEVEL_1_ONLY');
    }
    const path = `admins/${memberUid}`;
    try {
      await updateDoc(doc(db, 'admins', memberUid), {
        isBlocked,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        isBlocked ? 'BLOCK_TEAM_MEMBER' : 'UNBLOCK_TEAM_MEMBER',
        'admin',
        memberUid,
        isBlocked
          ? 'Conta bloqueada em 1 clique por saída da equipa'
          : 'Acesso de conta reativado pelo Nível 1'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const revokeInvite = async (emailKey: string) => {
    if (!adminMember || adminMember.level !== 1) {
      throw new Error('LEVEL_1_ONLY');
    }
    const path = `adminInvites/${emailKey}`;
    try {
      await deleteDoc(doc(db, 'adminInvites', emailKey));
      await writeAuditLog(
        adminMember,
        'REVOKE_INVITE',
        'adminInvite',
        emailKey,
        `Convite revogado para ${emailKey}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const seedDefaultPartnerGroups = async () => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    const existingIds = new Set(partnerGroups.map((g) => g.id));
    const missing = DEFAULT_PARTNER_GROUPS.filter((g) => !existingIds.has(g.id));
    if (missing.length === 0) return;

    const batch = writeBatch(db);
    const maxOrder = partnerGroups.reduce((m, g) => Math.max(m, g.sortOrder ?? 0), -1);
    missing.forEach((grp, idx) => {
      batch.set(doc(db, 'partnerGroups', grp.id), {
        id: grp.id,
        namePt: grp.namePt,
        nameEn: grp.nameEn,
        nameFr: grp.nameFr,
        sortOrder: maxOrder + 1 + idx,
        createdByUid: adminMember.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    try {
      await batch.commit();
      invalidatePartnersCache();
      await writeAuditLog(
        adminMember,
        'SEED_PARTNER_GROUPS',
        'partnerGroup',
        'defaults',
        `${missing.length} grupos de parceiros sugeridos inicializados`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'partnerGroups');
    }
  };

  const createPartnerGroup = async (payload: {
    namePt: string;
    nameEn: string;
    nameFr: string;
  }): Promise<string> => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    const namePt = payload.namePt.trim().slice(0, 80);
    const nameEn = (payload.nameEn.trim() || namePt).slice(0, 80);
    const nameFr = (payload.nameFr.trim() || namePt).slice(0, 80);
    if (!namePt) {
      throw new Error('PARTNER_GROUP_NAME_REQUIRED');
    }
    const groupId = `grp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const nextOrder =
      partnerGroups.length === 0
        ? 0
        : partnerGroups.reduce((max, g) => Math.max(max, g.sortOrder ?? 0), -1) + 1;
    const path = `partnerGroups/${groupId}`;
    try {
      await setDoc(doc(db, 'partnerGroups', groupId), {
        id: groupId,
        namePt,
        nameEn,
        nameFr,
        sortOrder: nextOrder,
        createdByUid: adminMember.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      invalidatePartnersCache();
      await writeAuditLog(
        adminMember,
        'CREATE_PARTNER_GROUP',
        'partnerGroup',
        groupId,
        `Grupo de parceiros criado: ${namePt}`
      );
      return groupId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  };

  const updatePartnerGroup = async (
    groupId: string,
    payload: { namePt: string; nameEn: string; nameFr: string }
  ) => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    const namePt = payload.namePt.trim().slice(0, 80);
    const nameEn = (payload.nameEn.trim() || namePt).slice(0, 80);
    const nameFr = (payload.nameFr.trim() || namePt).slice(0, 80);
    if (!namePt) {
      throw new Error('PARTNER_GROUP_NAME_REQUIRED');
    }
    const path = `partnerGroups/${groupId}`;
    try {
      await updateDoc(doc(db, 'partnerGroups', groupId), {
        namePt,
        nameEn,
        nameFr,
        updatedAt: serverTimestamp(),
      });
      invalidatePartnersCache();
      await writeAuditLog(
        adminMember,
        'UPDATE_PARTNER_GROUP',
        'partnerGroup',
        groupId,
        `Grupo de parceiros renomeado: ${namePt}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deletePartnerGroup = async (
    groupId: string,
    options: { mode: 'only_if_empty' | 'reassign' | 'cascade_delete'; targetGroupId?: string }
  ) => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    const targetGroup = partnerGroups.find((g) => g.id === groupId);
    const linkedPartners = partners.filter((p) => p.groupId === groupId);

    if (linkedPartners.length > 0 && options.mode === 'only_if_empty') {
      throw new Error('GROUP_HAS_PARTNERS');
    }

    const batch = writeBatch(db);
    if (linkedPartners.length > 0 && options.mode === 'reassign') {
      const destId = options.targetGroupId || '';
      if (!destId || destId === groupId || !partnerGroups.some((g) => g.id === destId)) {
        throw new Error('TARGET_PARTNER_GROUP_REQUIRED');
      }
      const destBaseOrder =
        partners
          .filter((p) => p.groupId === destId)
          .reduce((max, p) => Math.max(max, p.sortOrder ?? 0), -1) + 1;
      linkedPartners.forEach((partner, idx) => {
        batch.update(doc(db, 'partners', partner.id), {
          groupId: destId,
          sortOrder: destBaseOrder + idx,
          updatedAt: serverTimestamp(),
        });
      });
    } else if (linkedPartners.length > 0 && options.mode === 'cascade_delete') {
      linkedPartners.forEach((partner) => {
        batch.delete(doc(db, 'partners', partner.id));
      });
    }

    batch.delete(doc(db, 'partnerGroups', groupId));

    const path = `partnerGroups/${groupId}`;
    try {
      await batch.commit();
      invalidatePartnersCache();
      await writeAuditLog(
        adminMember,
        'DELETE_PARTNER_GROUP',
        'partnerGroup',
        groupId,
        `Grupo removido (${targetGroup?.namePt || groupId}) · modo: ${options.mode} · parceiros afetados: ${linkedPartners.length}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const createPartner = async (payload: {
    groupId: string;
    name: string;
    logoUrl: string;
    descriptionPt: string;
    descriptionEn: string;
    descriptionFr: string;
    websiteUrl: string;
    isActive: boolean;
  }): Promise<string> => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    const cleanName = payload.name.trim().slice(0, 120);
    if (!cleanName) throw new Error('PARTNER_NAME_REQUIRED');
    const cleanLogo = payload.logoUrl.trim();
    if (!hasValidPartnerLogo(cleanLogo)) {
      throw new Error('PARTNER_LOGO_REQUIRED');
    }
    const descPt = payload.descriptionPt.trim().slice(0, 200);
    if (!descPt) throw new Error('PARTNER_DESC_REQUIRED');
    const descEn = (payload.descriptionEn.trim() || descPt).slice(0, 200);
    const descFr = (payload.descriptionFr.trim() || descPt).slice(0, 200);
    const normalizedUrl = normalizePartnerWebsiteUrl(payload.websiteUrl);
    if (!isValidPartnerWebsiteUrl(normalizedUrl)) {
      throw new Error('PARTNER_WEBSITE_INVALID');
    }
    if (!partnerGroups.some((g) => g.id === payload.groupId)) {
      throw new Error('TARGET_PARTNER_GROUP_REQUIRED');
    }

    const partnerId = `prt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const groupPartners = partners.filter((p) => p.groupId === payload.groupId);
    const nextOrder =
      groupPartners.length === 0
        ? 0
        : groupPartners.reduce((max, p) => Math.max(max, p.sortOrder ?? 0), -1) + 1;

    const path = `partners/${partnerId}`;
    try {
      await setDoc(doc(db, 'partners', partnerId), {
        id: partnerId,
        groupId: payload.groupId,
        name: cleanName,
        logoUrl: cleanLogo,
        descriptionPt: descPt,
        descriptionEn: descEn,
        descriptionFr: descFr,
        websiteUrl: normalizedUrl,
        isActive: Boolean(payload.isActive),
        sortOrder: nextOrder,
        createdByUid: adminMember.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      invalidatePartnersCache();
      await writeAuditLog(
        adminMember,
        'CREATE_PARTNER',
        'partner',
        partnerId,
        `Parceiro adicionado: ${cleanName} (grupo ${payload.groupId})`
      );
      return partnerId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  };

  const updatePartner = async (
    partnerId: string,
    payload: {
      groupId: string;
      name: string;
      logoUrl: string;
      descriptionPt: string;
      descriptionEn: string;
      descriptionFr: string;
      websiteUrl: string;
      isActive: boolean;
    }
  ) => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    const existing = partners.find((p) => p.id === partnerId);
    const cleanName = payload.name.trim().slice(0, 120);
    if (!cleanName) throw new Error('PARTNER_NAME_REQUIRED');
    const cleanLogo = payload.logoUrl.trim();
    if (!hasValidPartnerLogo(cleanLogo)) {
      throw new Error('PARTNER_LOGO_REQUIRED');
    }
    const descPt = payload.descriptionPt.trim().slice(0, 200);
    if (!descPt) throw new Error('PARTNER_DESC_REQUIRED');
    const descEn = (payload.descriptionEn.trim() || descPt).slice(0, 200);
    const descFr = (payload.descriptionFr.trim() || descPt).slice(0, 200);
    const normalizedUrl = normalizePartnerWebsiteUrl(payload.websiteUrl);
    if (!isValidPartnerWebsiteUrl(normalizedUrl)) {
      throw new Error('PARTNER_WEBSITE_INVALID');
    }
    if (!partnerGroups.some((g) => g.id === payload.groupId)) {
      throw new Error('TARGET_PARTNER_GROUP_REQUIRED');
    }

    let nextOrder = existing?.sortOrder ?? 0;
    if (existing && existing.groupId !== payload.groupId) {
      const targetGroupPartners = partners.filter((p) => p.groupId === payload.groupId);
      nextOrder =
        targetGroupPartners.length === 0
          ? 0
          : targetGroupPartners.reduce((max, p) => Math.max(max, p.sortOrder ?? 0), -1) + 1;
    }

    const path = `partners/${partnerId}`;
    try {
      await updateDoc(doc(db, 'partners', partnerId), {
        groupId: payload.groupId,
        name: cleanName,
        logoUrl: cleanLogo,
        descriptionPt: descPt,
        descriptionEn: descEn,
        descriptionFr: descFr,
        websiteUrl: normalizedUrl,
        isActive: Boolean(payload.isActive),
        sortOrder: nextOrder,
        updatedAt: serverTimestamp(),
      });
      invalidatePartnersCache();
      await writeAuditLog(
        adminMember,
        'UPDATE_PARTNER',
        'partner',
        partnerId,
        `Parceiro atualizado: ${cleanName}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deletePartner = async (partnerId: string) => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    const existing = partners.find((p) => p.id === partnerId);
    const path = `partners/${partnerId}`;
    try {
      await deleteDoc(doc(db, 'partners', partnerId));
      invalidatePartnersCache();
      await writeAuditLog(
        adminMember,
        'DELETE_PARTNER',
        'partner',
        partnerId,
        `Parceiro removido: ${existing?.name || partnerId}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const togglePartnerActive = async (partnerId: string, isActive: boolean) => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    const existing = partners.find((p) => p.id === partnerId);
    const path = `partners/${partnerId}`;
    try {
      await updateDoc(doc(db, 'partners', partnerId), {
        isActive,
        updatedAt: serverTimestamp(),
      });
      invalidatePartnersCache();
      await writeAuditLog(
        adminMember,
        isActive ? 'ACTIVATE_PARTNER' : 'PAUSE_PARTNER',
        'partner',
        partnerId,
        `Parceiro ${isActive ? 'ativado' : 'pausado'}: ${existing?.name || partnerId}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const reorderPartnersInGroup = async (groupId: string, orderedPartnerIds: string[]) => {
    if (!adminMember || adminMember.isBlocked) {
      throw new Error('ADMIN_REQUIRED');
    }
    const batch = writeBatch(db);
    orderedPartnerIds.forEach((partnerId, idx) => {
      batch.update(doc(db, 'partners', partnerId), {
        sortOrder: idx,
        updatedAt: serverTimestamp(),
      });
    });
    const path = `partners/reorder_${groupId}`;
    try {
      await batch.commit();
      invalidatePartnersCache();
      await writeAuditLog(
        adminMember,
        'REORDER_PARTNERS',
        'partnerGroup',
        groupId,
        `Ordem dos parceiros atualizada no grupo ${groupId} (${orderedPartnerIds.length} itens)`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  // ==========================================
  // Scheduled PDF Reports (Fase B - Item 14)
  // ==========================================

  const createScheduledReport = async (payload: {
    name: string;
    frequency: ScheduledReportFrequency;
    recipientEmail: string;
    recipientName: string;
    scopeType: ScheduledReportScope;
    provinceId: string;
    enabled: boolean;
    dayOfWeek: number;
    dayOfMonth: number;
  }): Promise<string> => {
    if (!adminMember || adminMember.level > 2 || !twoFactorVerified) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const cleanName = payload.name.trim().slice(0, 120);
    const cleanEmail = payload.recipientEmail.trim().toLowerCase().slice(0, 160);
    const cleanRecipientName = payload.recipientName.trim().slice(0, 120);
    if (cleanName.length < 2) throw new Error('REPORT_SCHEDULE_NAME_REQUIRED');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !cleanRecipientName) {
      throw new Error('REPORT_SCHEDULE_RECIPIENT_INVALID');
    }
    const scheduleId = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `scheduledReports/${scheduleId}`;
    const cleanProvinceId = payload.scopeType === 'province' ? payload.provinceId.trim().slice(0, 60) : '';
    const dayOfWeek = Math.min(7, Math.max(1, Math.round(Number(payload.dayOfWeek) || 1)));
    const dayOfMonth = Math.min(28, Math.max(1, Math.round(Number(payload.dayOfMonth) || 1)));

    try {
      await setDoc(doc(db, 'scheduledReports', scheduleId), {
        id: scheduleId,
        name: cleanName,
        frequency: payload.frequency,
        recipientEmail: cleanEmail,
        recipientName: cleanRecipientName,
        scopeType: payload.scopeType,
        provinceId: cleanProvinceId,
        enabled: Boolean(payload.enabled),
        dayOfWeek,
        dayOfMonth,
        lastDeliveryStatus: 'pending',
        lastDeliveryError: '',
        lastSentAtMs: 0,
        lastAttemptAtMs: 0,
        lastPdfPeriodLabel: '',
        createdByUid: adminMember.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'CREATE_REPORT_SCHEDULE',
        'scheduledReport',
        scheduleId,
        `Agendamento criado: ${cleanName} (${payload.frequency}) -> ${cleanEmail} [${payload.scopeType === 'province' ? cleanProvinceId : 'nacional'}]`
      );
      return scheduleId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  };

  const updateScheduledReport = async (
    scheduleId: string,
    payload: {
      name: string;
      frequency: ScheduledReportFrequency;
      recipientEmail: string;
      recipientName: string;
      scopeType: ScheduledReportScope;
      provinceId: string;
      enabled: boolean;
      dayOfWeek: number;
      dayOfMonth: number;
    }
  ) => {
    if (!adminMember || adminMember.level > 2 || !twoFactorVerified) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const cleanName = payload.name.trim().slice(0, 120);
    const cleanEmail = payload.recipientEmail.trim().toLowerCase().slice(0, 160);
    const cleanRecipientName = payload.recipientName.trim().slice(0, 120);
    if (cleanName.length < 2) throw new Error('REPORT_SCHEDULE_NAME_REQUIRED');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !cleanRecipientName) {
      throw new Error('REPORT_SCHEDULE_RECIPIENT_INVALID');
    }
    const cleanProvinceId = payload.scopeType === 'province' ? payload.provinceId.trim().slice(0, 60) : '';
    const dayOfWeek = Math.min(7, Math.max(1, Math.round(Number(payload.dayOfWeek) || 1)));
    const dayOfMonth = Math.min(28, Math.max(1, Math.round(Number(payload.dayOfMonth) || 1)));
    const path = `scheduledReports/${scheduleId}`;
    try {
      await updateDoc(doc(db, 'scheduledReports', scheduleId), {
        name: cleanName,
        frequency: payload.frequency,
        recipientEmail: cleanEmail,
        recipientName: cleanRecipientName,
        scopeType: payload.scopeType,
        provinceId: cleanProvinceId,
        enabled: Boolean(payload.enabled),
        dayOfWeek,
        dayOfMonth,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'UPDATE_REPORT_SCHEDULE',
        'scheduledReport',
        scheduleId,
        `Agendamento atualizado: ${cleanName} (${payload.frequency}) -> ${cleanEmail}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
      throw error;
    }
  };

  const toggleScheduledReportEnabled = async (scheduleId: string, enabled: boolean) => {
    if (!adminMember || adminMember.level > 2 || !twoFactorVerified) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const path = `scheduledReports/${scheduleId}`;
    try {
      await updateDoc(doc(db, 'scheduledReports', scheduleId), {
        enabled: Boolean(enabled),
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'UPDATE_REPORT_SCHEDULE',
        'scheduledReport',
        scheduleId,
        `Agendamento ${enabled ? 'ativado' : 'pausado'}: ${scheduleId}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
      throw error;
    }
  };

  const deleteScheduledReport = async (scheduleId: string) => {
    if (!adminMember || adminMember.level > 2 || !twoFactorVerified) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const existing = scheduledReports.find((r) => r.id === scheduleId);
    const path = `scheduledReports/${scheduleId}`;
    try {
      await deleteDoc(doc(db, 'scheduledReports', scheduleId));
      await writeAuditLog(
        adminMember,
        'DELETE_REPORT_SCHEDULE',
        'scheduledReport',
        scheduleId,
        `Agendamento removido: ${existing?.name || scheduleId}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
      throw error;
    }
  };

  const downloadReportPdfPreview = async (reportPayload: Record<string, unknown>): Promise<string> => {
    if (!adminMember || adminMember.level > 2 || !twoFactorVerified) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const token = await getFreshIdToken();
    const res = await fetch('/api/admin/reports/preview-pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(reportPayload),
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || `PDF_PREVIEW_FAILED_HTTP_${res.status}`);
    }
    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = /filename="([^"]+)"/.exec(disposition);
    const fileName = match?.[1] || `nhimy-relatorio-${new Date().toISOString().slice(0, 10)}.pdf`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return fileName;
  };

  const dispatchScheduledReportPdf = async (
    schedule: ScheduledReportDoc,
    reportPayload: Record<string, unknown>
  ): Promise<{
    ok: boolean;
    status: ScheduledReportDeliveryStatus;
    missingConfig?: boolean;
    error?: string;
    sentAtMs?: number;
  }> => {
    if (!adminMember || adminMember.level > 2 || !twoFactorVerified) {
      throw new Error('LEVEL_1_OR_2_REQUIRED');
    }
    const attemptAtMs = Date.now();
    const periodLabel = String(reportPayload.periodLabel || '').slice(0, 120);
    try {
      const token = await getFreshIdToken();
      const res = await fetch('/api/admin/reports/send-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...reportPayload,
          recipientEmail: schedule.recipientEmail,
          recipientName: schedule.recipientName,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        status?: ScheduledReportDeliveryStatus;
        missingConfig?: boolean;
        error?: string;
        sentAtMs?: number;
      };
      if (!res.ok || !data.ok) {
        const errMsg = String(data.error || `HTTP ${res.status}`).slice(0, 500);
        await updateDoc(doc(db, 'scheduledReports', schedule.id), {
          lastDeliveryStatus: 'failed',
          lastDeliveryError: errMsg,
          lastAttemptAtMs: attemptAtMs,
          lastPdfPeriodLabel: periodLabel,
          updatedAt: serverTimestamp(),
        });
        await writeAuditLog(
          adminMember,
          'SEND_SCHEDULED_REPORT_FAILED',
          'scheduledReport',
          schedule.id,
          `Falha ao enviar PDF "${schedule.name}" -> ${schedule.recipientEmail}: ${errMsg.slice(0, 160)}`
        );
        return {
          ok: false,
          status: 'failed',
          missingConfig: Boolean(data.missingConfig),
          error: errMsg,
        };
      }

      const sentAtMs = Number(data.sentAtMs || Date.now());
      await updateDoc(doc(db, 'scheduledReports', schedule.id), {
        lastDeliveryStatus: 'sent',
        lastDeliveryError: '',
        lastSentAtMs: sentAtMs,
        lastAttemptAtMs: attemptAtMs,
        lastPdfPeriodLabel: periodLabel,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(
        adminMember,
        'SEND_SCHEDULED_REPORT_PDF',
        'scheduledReport',
        schedule.id,
        `PDF enviado com sucesso: "${schedule.name}" -> ${schedule.recipientEmail} (${periodLabel})`
      );
      return {
        ok: true,
        status: 'sent',
        sentAtMs,
      };
    } catch (err) {
      const errMsg = (err instanceof Error ? err.message : 'PDF_SEND_FAILED').slice(0, 500);
      await updateDoc(doc(db, 'scheduledReports', schedule.id), {
        lastDeliveryStatus: 'failed',
        lastDeliveryError: errMsg,
        lastAttemptAtMs: attemptAtMs,
        lastPdfPeriodLabel: periodLabel,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      await writeAuditLog(
        adminMember,
        'SEND_SCHEDULED_REPORT_FAILED',
        'scheduledReport',
        schedule.id,
        `Erro de rede ao enviar PDF "${schedule.name}": ${errMsg.slice(0, 160)}`
      ).catch(() => {});
      return {
        ok: false,
        status: 'failed',
        error: errMsg,
      };
    }
  };

  return (
    <AdminAuthContext.Provider
      value={{
        authUser,
        authReady,
        adminMember,
        loadingData,
        unauthorizedError,
        blockedError,
        twoFactorDoc,
        twoFactorLoading,
        twoFactorRequired,
        twoFactorEnrolled,
        twoFactorVerified,
        requestTwoFactorSetup,
        completeTwoFactorEnrollment,
        verifyTwoFactorLogin,
        lockTwoFactorSession,
        resetMemberTwoFactor,
        entities,
        entitiesTotalCount,
        entitiesHasMore,
        entitiesLoadingMore,
        loadMoreEntities,
        touristsCount,
        totalTouristVisits,
        touristsList,
        touristsHasMore,
        touristsLoadingMore,
        loadMoreTourists,
        reviewsList,
        entityCatalogCounts,
        moderationReports,
        moderationTotalCount,
        moderationHasMore,
        moderationLoadingMore,
        loadMoreModerationReports,
        sosAlerts,
        sosHasMore,
        sosLoadingMore,
        loadMoreSosAlerts,
        teamMembers,
        teamInvites,
        auditLogs,
        auditLogsTotalCount,
        auditLogsHasMore,
        auditLogsLoadingMore,
        loadMoreAuditLogs,
        scheduledReports,
        signInWithEmail,
        registerInvitedAdminAccount,
        sendPasswordReset,
        signInWithGoogle,
        resendVerificationEmail,
        refreshVerificationStatus,
        changeOwnPassword,
        logout,
        refreshLiveCounts,
        createEntityByAdmin,
        updateEntityByAdmin,
        deleteEntityByAdmin,
        bulkUpdateEntities,
        setEntityBadge,
        toggleEntityActive,
        confirmEntityGps,
        updateSosAlertStatus,
        decideBadgeProposal,
        updateVerificationProgress,
        proposeBadgeAction,
        createModerationReport,
        addOperationalReportNote,
        moderateReport,
        inviteTeamMember,
        resendInviteEmail,
        updateTeamMemberLevel,
        toggleBlockTeamMember,
        revokeInvite,
        partnerGroups,
        partners,
        seedDefaultPartnerGroups,
        createPartnerGroup,
        updatePartnerGroup,
        deletePartnerGroup,
        createPartner,
        updatePartner,
        deletePartner,
        togglePartnerActive,
        reorderPartnersInGroup,
        createScheduledReport,
        updateScheduledReport,
        toggleScheduledReportEnabled,
        deleteScheduledReport,
        dispatchScheduledReportPdf,
        downloadReportPdfPreview,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
};
