import {
  createContext,
  useContext,
  useEffect,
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
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { sanitizeExternalHttpUrl } from '../lib/urlSafety';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { invalidatePublicDirectoryCache } from '../lib/cacheInvalidation';
import {
  CategorySlug,
  DirectConversationDoc,
  Language,
  PaymentMethodSlug,
  ReviewCriteriaRatings,
  SharedBookingDoc,
  TouristBookingDoc,
  TouristFavoriteDoc,
  TouristJourneyPlanDoc,
  TouristProfileDoc,
  TouristReviewDoc,
  UserAccountDoc,
  VerifiedReviewDoc,
} from '../types';

interface CreateTouristProfilePayload {
  fullName: string;
  photoUrl: string;
  country: string;
  preferredLanguage: Language;
  gpsSharingEnabled: boolean;
}

interface FavoriteTargetPayload {
  entityId: string;
  entityName: string;
  category: CategorySlug;
  provinceId: string;
  provinceName: string;
  photoUrl: string;
  basePriceAoa: number;
}

interface CreateBookingRequestPayload {
  entityId: string;
  entityOwnerUid: string;
  entityName: string;
  category: CategorySlug;
  provinceName: string;
  serviceName: string;
  checkInDate: string;
  checkOutDate: string;
  totalAoa: number;
  selectedPaymentMethod: PaymentMethodSlug;
}

interface TouristAuthContextValue {
  authUser: User | null;
  authReady: boolean;
  userAccount: UserAccountDoc | null;
  touristProfile: TouristProfileDoc | null;
  bookings: TouristBookingDoc[];
  conversations: DirectConversationDoc[];
  totalUnreadMessages: number;
  favorites: TouristFavoriteDoc[];
  reviews: TouristReviewDoc[];
  journeyPlan: TouristJourneyPlanDoc | null;
  loadingData: boolean;
  roleMismatchError: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerTouristAccount: (email: string, password: string, fullName: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  createInitialTouristProfile: (payload: CreateTouristProfilePayload) => Promise<void>;
  updateTouristProfile: (
    patch: Partial<Omit<TouristProfileDoc, 'uid' | 'visitsCount'>>
  ) => Promise<void>;
  toggleFavorite: (item: FavoriteTargetPayload) => Promise<boolean>;
  isFavorite: (entityId: string) => boolean;
  createBookingRequest: (payload: CreateBookingRequestPayload) => Promise<string>;
  cancelPendingBooking: (bookingId: string) => Promise<void>;
  attachReceiptToBooking: (
    bookingId: string,
    receiptReference: string,
    receiptUrl: string
  ) => Promise<void>;
  submitUsedServiceReview: (payload: {
    bookingId: string;
    entityId: string;
    entityOwnerUid?: string;
    entityName: string;
    serviceName?: string;
    stayDate?: string;
    criteriaRatings: ReviewCriteriaRatings;
    comment: string;
  }) => Promise<void>;
  saveJourneyPlan: (
    plan: Omit<TouristJourneyPlanDoc, 'id' | 'touristUid'>
  ) => Promise<void>;
}

const TouristAuthContext = createContext<TouristAuthContextValue | null>(null);

export const TouristAuthProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userAccount, setUserAccount] = useState<UserAccountDoc | null>(null);
  const [touristProfile, setTouristProfile] = useState<TouristProfileDoc | null>(null);
  const [bookings, setBookings] = useState<TouristBookingDoc[]>([]);
  const [conversations, setConversations] = useState<DirectConversationDoc[]>([]);
  const [favorites, setFavorites] = useState<TouristFavoriteDoc[]>([]);
  const [reviews, setReviews] = useState<TouristReviewDoc[]>([]);
  const [journeyPlan, setJourneyPlan] = useState<TouristJourneyPlanDoc | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [roleMismatchError, setRoleMismatchError] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setRoleMismatchError(false);
      setUserAccount(null);
      setTouristProfile(null);
      setBookings([]);
      setConversations([]);
      setFavorites([]);
      setReviews([]);
      setJourneyPlan(null);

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
          if (data.role !== 'tourist') {
            setRoleMismatchError(true);
            setUserAccount(data);
          } else {
            setUserAccount(data);
          }
        } else {
          // Verify the user is not an Admin or invited Admin before provisioning a Tourist user doc
          const emailLower = (user.email || '').toLowerCase();
          let isAdminAccount = emailLower === 'anselmonhimy9@gmail.com';
          if (!isAdminAccount) {
            try {
              const adminSnap = await getDoc(doc(db, 'admins', user.uid));
              isAdminAccount = adminSnap.exists();
            } catch {
              isAdminAccount = false;
            }
          }
          if (!isAdminAccount && emailLower) {
            try {
              const invSnap = await getDoc(doc(db, 'adminInvites', emailLower));
              isAdminAccount = invSnap.exists() && !(invSnap.data() as { revoked?: boolean }).revoked;
            } catch {
              isAdminAccount = false;
            }
          }
          if (!isAdminAccount && emailLower) {
            try {
              const staffInvSnap = await getDoc(doc(db, 'entityStaffInvites', emailLower));
              if (staffInvSnap.exists()) {
                const st = (staffInvSnap.data() as { status?: string }).status;
                if (st === 'pending' || st === 'accepted') {
                  isAdminAccount = true;
                }
              }
            } catch {
              // Ignore lookup errors
            }
          }

          if (isAdminAccount) {
            setRoleMismatchError(true);
          } else {
            const newUserDoc: UserAccountDoc = {
              uid: user.uid,
              email: user.email || '',
              displayName: user.displayName || user.email?.split('@')[0] || 'Turista NHIMY',
              role: 'tourist',
            };
            await setDoc(userRef, {
              ...newUserDoc,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setUserAccount(newUserDoc);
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

  // Subscribe strictly to the authenticated tourist's own profile
  useEffect(() => {
    if (
      !authReady ||
      !authUser ||
      !authUser.emailVerified ||
      roleMismatchError ||
      userAccount?.role !== 'tourist'
    ) {
      return;
    }

    const touristId = authUser.uid;
    const profileRef = doc(db, 'tourists', touristId);
    const unsubProfile = onSnapshot(
      profileRef,
      (snap) => {
        if (snap.exists()) {
          setTouristProfile(snap.data() as TouristProfileDoc);
        } else {
          setTouristProfile(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `tourists/${touristId}`);
      }
    );

    return () => unsubProfile();
  }, [authReady, authUser, roleMismatchError, userAccount]);

  // Subscribe to subcollections ONLY once touristProfile exists
  useEffect(() => {
    if (
      !authReady ||
      !authUser ||
      !authUser.emailVerified ||
      !touristProfile ||
      userAccount?.role !== 'tourist'
    ) {
      setBookings([]);
      setConversations([]);
      setFavorites([]);
      setReviews([]);
      setJourneyPlan(null);
      return;
    }

    const touristId = authUser.uid;

    let legacyBookingsList: TouristBookingDoc[] = [];
    let sharedBookingsList: TouristBookingDoc[] = [];
    const mergeBookings = () => {
      const byId: Record<string, TouristBookingDoc> = {};
      for (const b of legacyBookingsList) byId[b.id] = b;
      for (const b of sharedBookingsList) byId[b.id] = b;
      setBookings(Object.values(byId));
    };

    const unsubBookingsLegacy = onSnapshot(
      query(
        collection(db, 'tourists', touristId, 'bookings'),
        where('touristUid', '==', touristId),
        limit(100)
      ),
      (snap) => {
        legacyBookingsList = snap.docs.map((d) => ({
          ...(d.data() as Omit<TouristBookingDoc, 'id'>),
          id: d.id,
        }));
        mergeBookings();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `tourists/${touristId}/bookings`)
    );

    const unsubBookingsShared = onSnapshot(
      query(collection(db, 'bookings'), where('touristUid', '==', touristId), limit(100)),
      (snap) => {
        sharedBookingsList = snap.docs
          .map((d) => ({ ...(d.data() as Omit<SharedBookingDoc, 'id'>), id: d.id }))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
          .map((b) => ({
            id: b.id,
            touristUid: b.touristUid,
            entityId: b.entityId,
            entityOwnerUid: b.entityOwnerUid,
            entityName: b.entityName,
            category: b.category,
            provinceName: b.provinceName,
            serviceName: b.serviceName,
            checkInDate: b.checkInDate,
            checkOutDate: b.checkOutDate,
            totalAoa: b.totalAoa,
            selectedPaymentMethod: b.selectedPaymentMethod,
            status: b.status,
            receiptReference: b.receiptReference,
            receiptUrl: b.receiptUrl,
            usedForTrip: b.usedForTrip,
          }));
        mergeBookings();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'bookings')
    );

    const unsubConversations = onSnapshot(
      query(collection(db, 'conversations'), where('touristUid', '==', touristId), limit(80)),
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

    const unsubFavorites = onSnapshot(
      query(
        collection(db, 'tourists', touristId, 'favorites'),
        where('touristUid', '==', touristId),
        limit(100)
      ),
      (snap) => {
        setFavorites(
          snap.docs.map((d) => ({ ...(d.data() as Omit<TouristFavoriteDoc, 'id'>), id: d.id }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `tourists/${touristId}/favorites`)
    );

    let legacyReviewsList: TouristReviewDoc[] = [];
    let sharedReviewsList: TouristReviewDoc[] = [];
    const mergeReviews = () => {
      const byId: Record<string, TouristReviewDoc> = {};
      for (const r of legacyReviewsList) byId[r.id] = r;
      for (const r of sharedReviewsList) byId[r.id] = r;
      setReviews(Object.values(byId));
    };

    const unsubReviewsLegacy = onSnapshot(
      query(
        collection(db, 'tourists', touristId, 'reviews'),
        where('touristUid', '==', touristId),
        limit(100)
      ),
      (snap) => {
        legacyReviewsList = snap.docs.map((d) => ({
          ...(d.data() as Omit<TouristReviewDoc, 'id'>),
          id: d.id,
        }));
        mergeReviews();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `tourists/${touristId}/reviews`)
    );

    const unsubReviewsShared = onSnapshot(
      query(collection(db, 'reviews'), where('touristUid', '==', touristId), limit(100)),
      (snap) => {
        sharedReviewsList = snap.docs.map((d) => {
          const r = d.data() as Omit<VerifiedReviewDoc, 'id'>;
          return {
            id: d.id,
            touristUid: r.touristUid,
            bookingId: r.bookingId,
            entityId: r.entityId,
            entityName: r.entityName,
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

    const unsubJourneys = onSnapshot(
      query(
        collection(db, 'tourists', touristId, 'journeys'),
        where('touristUid', '==', touristId),
        limit(10)
      ),
      (snap) => {
        if (snap.docs.length > 0) {
          const d = snap.docs[0];
          setJourneyPlan({ ...(d.data() as Omit<TouristJourneyPlanDoc, 'id'>), id: d.id });
        } else {
          setJourneyPlan(null);
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `tourists/${touristId}/journeys`)
    );

    return () => {
      unsubBookingsLegacy();
      unsubBookingsShared();
      unsubConversations();
      unsubFavorites();
      unsubReviewsLegacy();
      unsubReviewsShared();
      unsubJourneys();
    };
  }, [authReady, authUser, touristProfile, userAccount]);

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerTouristAccount = async (email: string, password: string, fullName: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (fullName.trim()) {
      await updateProfile(cred.user, { displayName: fullName.trim() });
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
      const user = auth.currentUser;
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() as UserAccountDoc;
        setUserAccount(data);
        setRoleMismatchError(data.role !== 'tourist');
      } else {
        const emailLower = (user.email || '').toLowerCase();
        let isAdminAccount = emailLower === 'anselmonhimy9@gmail.com';
        if (!isAdminAccount) {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', user.uid));
            isAdminAccount = adminSnap.exists();
          } catch {
            isAdminAccount = false;
          }
        }
        if (!isAdminAccount && emailLower) {
          try {
            const invSnap = await getDoc(doc(db, 'adminInvites', emailLower));
            isAdminAccount = invSnap.exists() && !(invSnap.data() as { revoked?: boolean }).revoked;
          } catch {
            isAdminAccount = false;
          }
        }
        if (isAdminAccount) {
          setRoleMismatchError(true);
        } else {
          const newUserDoc: UserAccountDoc = {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || user.email?.split('@')[0] || 'Turista NHIMY',
            role: 'tourist',
          };
          await setDoc(userRef, {
            ...newUserDoc,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setUserAccount(newUserDoc);
        }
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

  const logout = async () => {
    await signOut(auth);
  };

  const createInitialTouristProfile = async (payload: CreateTouristProfilePayload) => {
    if (!authUser) throw new Error('NOT_AUTHENTICATED');
    const path = `tourists/${authUser.uid}`;
    const docData: TouristProfileDoc = {
      uid: authUser.uid,
      fullName: payload.fullName.trim().slice(0, 120),
      photoUrl: payload.photoUrl.trim().slice(0, 120000),
      country: payload.country.trim().slice(0, 80),
      preferredLanguage: payload.preferredLanguage,
      gpsSharingEnabled: Boolean(payload.gpsSharingEnabled),
      visitsCount: 0,
    };

    try {
      await setDoc(doc(db, 'tourists', authUser.uid), {
        ...docData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const updateTouristProfile = async (
    patch: Partial<Omit<TouristProfileDoc, 'uid' | 'visitsCount'>>
  ) => {
    if (!authUser || !touristProfile) return;
    const path = `tourists/${authUser.uid}`;
    const cleanPatch = Object.fromEntries(
      Object.entries(patch).filter(([, val]) => val !== undefined)
    );
    try {
      await updateDoc(doc(db, 'tourists', authUser.uid), {
        ...cleanPatch,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const isFavorite = (entityId: string) => favorites.some((f) => f.entityId === entityId);

  const toggleFavorite = async (item: FavoriteTargetPayload): Promise<boolean> => {
    if (!authUser || !touristProfile) return false;
    const safeId = item.entityId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
    const path = `tourists/${authUser.uid}/favorites/${safeId}`;
    const existingFav = favorites.find((f) => f.entityId === item.entityId);

    if (existingFav) {
      try {
        await deleteDoc(doc(db, 'tourists', authUser.uid, 'favorites', existingFav.id));
        return false;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
        return true;
      }
    } else {
      try {
        await setDoc(doc(db, 'tourists', authUser.uid, 'favorites', safeId), {
          touristUid: authUser.uid,
          entityId: item.entityId.slice(0, 128),
          entityName: item.entityName.slice(0, 140),
          category: item.category,
          provinceId: item.provinceId.slice(0, 60),
          provinceName: item.provinceName.slice(0, 80),
          photoUrl: item.photoUrl.slice(0, 600),
          basePriceAoa: Math.max(0, Number(item.basePriceAoa) || 0),
          createdAt: serverTimestamp(),
        });
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
        return false;
      }
    }
  };

  const createBookingRequest = async (payload: CreateBookingRequestPayload): Promise<string> => {
    if (!authUser || !touristProfile) {
      throw new Error('NOT_AUTHENTICATED');
    }
    const bookingId = `bkg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `bookings/${bookingId}`;
    try {
      await setDoc(doc(db, 'bookings', bookingId), {
        id: bookingId,
        touristUid: authUser.uid,
        touristName: touristProfile.fullName.slice(0, 120),
        touristCountry: touristProfile.country.slice(0, 80),
        entityId: payload.entityId.slice(0, 128),
        entityOwnerUid: payload.entityOwnerUid.slice(0, 128),
        entityName: payload.entityName.slice(0, 140),
        category: payload.category,
        provinceName: payload.provinceName.slice(0, 80),
        serviceName: payload.serviceName.slice(0, 140),
        checkInDate: payload.checkInDate.slice(0, 20),
        checkOutDate: payload.checkOutDate.slice(0, 20),
        totalAoa: Math.max(0, Number(payload.totalAoa) || 0),
        selectedPaymentMethod: payload.selectedPaymentMethod,
        status: 'pending',
        receiptReference: '',
        receiptUrl: '',
        usedForTrip: false,
        createdAtMs: Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return bookingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  };

  const cancelPendingBooking = async (bookingId: string) => {
    if (!authUser || !touristProfile) return;
    const path = `bookings/${bookingId}`;
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const attachReceiptToBooking = async (
    bookingId: string,
    receiptReference: string,
    receiptUrl: string
  ) => {
    if (!authUser || !touristProfile) return;
    const rawUrl = receiptUrl.trim();
    let safeUrl = '';
    if (rawUrl) {
      const sanitized = sanitizeExternalHttpUrl(rawUrl);
      if (!sanitized) {
        throw new Error('RECEIPT_URL_INVALID');
      }
      safeUrl = sanitized.slice(0, 600);
    }
    const sharedRef = doc(db, 'bookings', bookingId);
    const receiptPayload = {
      receiptReference: receiptReference.trim().slice(0, 120),
      receiptUrl: safeUrl,
      updatedAt: serverTimestamp(),
    };
    try {
      const sharedSnap = await getDoc(sharedRef);
      if (sharedSnap.exists()) {
        await updateDoc(sharedRef, receiptPayload);
      } else {
        await updateDoc(
          doc(db, 'tourists', authUser.uid, 'bookings', bookingId),
          receiptPayload
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
      throw error;
    }
  };

  const submitUsedServiceReview = async (payload: {
    bookingId: string;
    entityId: string;
    entityOwnerUid?: string;
    entityName: string;
    serviceName?: string;
    stayDate?: string;
    criteriaRatings: ReviewCriteriaRatings;
    comment: string;
  }) => {
    if (!authUser || !touristProfile) return;
    const safeBooking = payload.bookingId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    const reviewId = `rev_${safeBooking}`;
    const path = `reviews/${reviewId}`;
    const matchedBooking = bookings.find((b) => b.id === payload.bookingId);
    const clampStar = (n: number) => Math.max(1, Math.min(5, Math.round(n)));
    const cr: ReviewCriteriaRatings = {
      cleanliness: clampStar(payload.criteriaRatings.cleanliness),
      service: clampStar(payload.criteriaRatings.service),
      location: clampStar(payload.criteriaRatings.location),
      value: clampStar(payload.criteriaRatings.value),
    };
    const computedAvg =
      Math.round(((cr.cleanliness + cr.service + cr.location + cr.value) / 4) * 10) / 10;

    try {
      await setDoc(doc(db, 'reviews', reviewId), {
        id: reviewId,
        bookingId: payload.bookingId,
        touristUid: authUser.uid,
        touristName: touristProfile.fullName.slice(0, 120),
        entityId: payload.entityId,
        entityOwnerUid: (
          payload.entityOwnerUid ||
          matchedBooking?.entityOwnerUid ||
          'unclaimed_admin_created'
        ).slice(0, 128),
        entityName: payload.entityName.slice(0, 140),
        serviceName: (payload.serviceName || matchedBooking?.serviceName || payload.entityName).slice(
          0,
          140
        ),
        stayDate: (
          payload.stayDate ||
          matchedBooking?.checkOutDate ||
          matchedBooking?.checkInDate ||
          new Date().toISOString().split('T')[0]
        ).slice(0, 30),
        criteriaRatings: cr,
        rating: computedAvg,
        comment: payload.comment.trim().slice(0, 800),
        replyText: '',
        repliedAt: '',
        createdAtMs: Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      invalidatePublicDirectoryCache();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const saveJourneyPlan = async (plan: Omit<TouristJourneyPlanDoc, 'id' | 'touristUid'>) => {
    if (!authUser || !touristProfile) return;
    const journeyId = journeyPlan?.id || 'active_trip';
    const path = `tourists/${authUser.uid}/journeys/${journeyId}`;
    const payload = {
      touristUid: authUser.uid,
      arrivalDate: plan.arrivalDate.slice(0, 20),
      airport: plan.airport.slice(0, 120),
      arrivalTime: plan.arrivalTime.slice(0, 20),
      destinationProvinceId: plan.destinationProvinceId.slice(0, 60),
      selectedTransportId: plan.selectedTransportId.slice(0, 128),
      selectedTransportName: plan.selectedTransportName.slice(0, 140),
      checkInDate: plan.checkInDate.slice(0, 20),
      checkOutDate: plan.checkOutDate.slice(0, 20),
      selectedStayId: plan.selectedStayId.slice(0, 128),
      selectedStayName: plan.selectedStayName.slice(0, 140),
      interests: plan.interests.slice(0, 10),
      suggestedItineraryAccepted: Boolean(plan.suggestedItineraryAccepted),
      customActivities: plan.customActivities.slice(0, 10),
      returnDate: plan.returnDate.slice(0, 20),
      selectedReturnTransportId: plan.selectedReturnTransportId.slice(0, 128),
      selectedReturnTransportName: plan.selectedReturnTransportName.slice(0, 140),
      wantsAirportGuide: Boolean(plan.wantsAirportGuide),
      selectedAirportGuideId: plan.selectedAirportGuideId.slice(0, 128),
      selectedAirportGuideName: plan.selectedAirportGuideName.slice(0, 140),
      updatedAt: serverTimestamp(),
    };

    try {
      if (journeyPlan) {
        await updateDoc(doc(db, 'tourists', authUser.uid, 'journeys', journeyId), payload);
      } else {
        await setDoc(doc(db, 'tourists', authUser.uid, 'journeys', journeyId), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const totalUnreadMessages = conversations.reduce(
    (sum, conv) => sum + (Number(conv.unreadForTourist) || 0),
    0
  );

  return (
    <TouristAuthContext.Provider
      value={{
        authUser,
        authReady,
        userAccount,
        touristProfile,
        bookings,
        conversations,
        totalUnreadMessages,
        favorites,
        reviews,
        journeyPlan,
        loadingData,
        roleMismatchError,
        signInWithEmail,
        registerTouristAccount,
        sendPasswordReset,
        signInWithGoogle,
        resendVerificationEmail,
        refreshVerificationStatus,
        changeOwnPassword,
        logout,
        createInitialTouristProfile,
        updateTouristProfile,
        toggleFavorite,
        isFavorite,
        createBookingRequest,
        cancelPendingBooking,
        attachReceiptToBooking,
        submitUsedServiceReview,
        saveJourneyPlan,
      }}
    >
      {children}
    </TouristAuthContext.Provider>
  );
};

export const useTouristAuth = () => {
  const ctx = useContext(TouristAuthContext);
  if (!ctx) {
    throw new Error('useTouristAuth must be used inside TouristAuthProvider');
  }
  return ctx;
};
