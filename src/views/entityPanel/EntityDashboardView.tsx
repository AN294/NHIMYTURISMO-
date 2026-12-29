import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useTranslation, useTranslateError } from '../../i18n';
import { getLocalizedProvince } from '../../i18n/angolaTranslations';
import { extendedTranslations } from '../../i18n/extendedTranslations';
import { useEntityAuth } from '../../contexts/EntityAuthContext';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { db } from '../../lib/firebase';
import { geocodeAddressInAngola, isValidAngolaCoordinates } from '../../lib/geocoding';
import { getHealthSubcategoryLabel, isValidHealthSubcategory } from '../../lib/healthHelpers';
import { NhimyGoogleMap } from '../../components/gps/NhimyGoogleMap';
import { ChatConversationWorkspace } from '../../components/chat/ChatConversationWorkspace';
import { AutoTranslatedText } from '../../components/common/AutoTranslatedText';
import { LoadMoreBar } from '../../components/common/LoadMoreBar';
import {
  formatResponseTimeLabel,
  formatWaitingDuration,
  SLOW_REPLY_THRESHOLD_MS,
} from '../../lib/chatService';
import { formatAnonymizedName } from '../../lib/privacyLabels';
import { CategorySpecificModule } from './CategorySpecificModule';
import { EntityLoginView } from './EntityLoginView';
import { EntityMediaUploader } from '../../components/entity/EntityMediaUploader';
import { ProfileChecklistCard } from '../../components/entity/ProfileChecklistCard';
import { EntityTrustScoreCard } from '../../components/entity/EntityTrustScoreCard';
import { EntityGuideRequestsCard } from '../../components/entity/EntityGuideRequestsCard';
import { EntityInsightsCard } from '../../components/entity/EntityInsightsCard';
import { AssistedTranslationPanel } from '../../components/entity/AssistedTranslationPanel';
import { PromotionsSeasonalitySection } from '../../components/entity/PromotionsSeasonalitySection';
import { EntityComplianceSection } from '../../components/entity/EntityComplianceSection';
import { EntityMonthlyClosingCard } from '../../components/entity/EntityMonthlyClosingCard';
import { EntityStaffManager } from '../../components/entity/EntityStaffManager';
import { EntityNotificationsBell } from '../../components/entity/EntityNotificationsBell';
import {
  buildBookingsCsvRows,
  buildEntityNotifications,
  buildReviewsCsvRows,
  downloadEntityPdfExport,
  downloadUtf8CsvWithBom,
  expandDateRangeIso,
  isOfflineOrWeakNetworkError,
  MAX_PROMOTION_APPLY_DAYS,
  slugifyExportFileName,
  type BookingExportRow,
  type ReviewExportRow,
} from '../../lib/entityFaseCHelpers';
import {
  deleteEntityStorageFileIfOwned,
  isEntityStorageUrl,
} from '../../lib/entityMediaStorage';
import { sanitizeExternalHttpUrl } from '../../lib/urlSafety';
import {
  AvailabilityStatus,
  EntityDetailRecord,
  GpsMarkingMethod,
  HealthSubcategory,
  PaymentMethodSlug,
  SosAlertDoc,
} from '../../types';
import {
  AlertTriangle,
  Award,
  Calendar,
  CalendarRange,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileDown,
  FileText,
  Film,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Layers,
  LocateFixed,
  LogOut,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';

type DashboardTab =
  | 'overview'
  | 'public-content'
  | 'category'
  | 'messages'
  | 'bookings'
  | 'calendar'
  | 'reviews'
  | 'gps'
  | 'payments'
  | 'account';

interface EntityDashboardViewProps {
  onBackToHome: () => void;
  onPreviewPublicPage: (entityDetail: EntityDetailRecord) => void;
}

export const EntityDashboardView: React.FC<EntityDashboardViewProps> = ({
  onBackToHome,
  onPreviewPublicPage,
}) => {
  const { t, language } = useTranslation();
  const translateError = useTranslateError();
  const numberLocale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';

  const paymentOptions: { slug: PaymentMethodSlug; label: string }[] = [
    { slug: 'multicaixa_express', label: 'Multicaixa Express' },
    { slug: 'tpa', label: 'TPA (Multicaixa)' },
    { slug: 'visa', label: 'Visa' },
    { slug: 'mastercard', label: 'Mastercard' },
    { slug: 'transferencia', label: t.ext.entityPanel.paymentBankTransfer },
    { slug: 'local', label: t.ext.entityPanel.paymentCashOnSite },
  ];
  const {
    authUser,
    authReady,
    userAccount,
    entityProfile,
    isStaffMember,
    staffAccessRevoked,
    catalogItems,
    bookings,
    conversations,
    totalUnreadMessages,
    calendarSlots,
    reviews,
    roleMismatchError,
    logout,
    updateEntityProfile,
    updateBookingStatus,
    saveCalendarSlot,
    replyToReview,
    changeOwnPassword,
    clearMustChangePassword,
    notificationReadIds,
    markNotificationRead,
    markAllNotificationsRead,
    batchUpdateCalendarSlots,
    deleteCalendarSlot,
    bookingsHasMore,
    bookingsLoadingMore,
    loadMoreBookings,
    reviewsHasMore,
    reviewsLoadingMore,
    loadMoreReviews,
  } = useEntityAuth();

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [updatingBookingId, setUpdatingBookingId] = useState<string | null>(null);
  const [bookingActionNotice, setBookingActionNotice] = useState<{
    type: 'error' | 'warning';
    text: string;
  } | null>(null);
  const [mediaNotice, setMediaNotice] = useState<{
    type: 'ok' | 'warn';
    text: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Calendar editor state
  const todayIso = new Date().toISOString().split('T')[0];
  const [calDate, setCalDate] = useState(todayIso);
  const [calServiceId, setCalServiceId] = useState('general');
  const [calStatus, setCalStatus] = useState<AvailabilityStatus>('available');
  const [calPriceAoa, setCalPriceAoa] = useState(String(entityProfile?.basePriceAoa || 45000));
  const [calNote, setCalNote] = useState('');
  const [calBusy, setCalBusy] = useState(false);
  const [calNotice, setCalNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Calendar batch edit & delete state (Fase C - Item 21)
  const [batchStartDate, setBatchStartDate] = useState(todayIso);
  const [batchEndDate, setBatchEndDate] = useState(todayIso);
  const [batchServiceId, setBatchServiceId] = useState('general');
  const [batchStatus, setBatchStatus] = useState<AvailabilityStatus>('occupied');
  const [batchPriceAoa, setBatchPriceAoa] = useState('');
  const [batchNote, setBatchNote] = useState('');
  const [batchSkipOccupied, setBatchSkipOccupied] = useState(true);
  const [batchBusy, setBatchBusy] = useState(false);
  const [confirmDeleteSlotId, setConfirmDeleteSlotId] = useState<string | null>(null);
  const [deletingSlotId, setDeletingSlotId] = useState<string | null>(null);

  // Bookings filter & export state (Fase C - Item 22)
  const [bkSearch, setBkSearch] = useState('');
  const [bkStatusFilter, setBkStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled'>('all');
  const [bkDateFrom, setBkDateFrom] = useState('');
  const [bkDateTo, setBkDateTo] = useState('');
  const [bkExporting, setBkExporting] = useState<'csv' | 'pdf' | null>(null);
  const [bkExportNotice, setBkExportNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Reviews filter & export state (Fase C - Item 22)
  const [revSearch, setRevSearch] = useState('');
  const [revRatingFilter, setRevRatingFilter] = useState<'all' | '5' | '4plus' | '3plus' | 'low'>('all');
  const [revReplyFilter, setRevReplyFilter] = useState<'all' | 'replied' | 'unreplied'>('all');
  const [revExporting, setRevExporting] = useState<'csv' | 'pdf' | null>(null);
  const [revExportNotice, setRevExportNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [openGuideRequestsCount, setOpenGuideRequestsCount] = useState(0);

  // Real-time notifications derived exclusively from live Firestore state (Fase C - Item 20)
  const entityNotifications = useMemo(() => {
    if (!entityProfile) return [];
    return buildEntityNotifications({
      entity: entityProfile,
      bookings,
      reviews,
      isStaffMember,
      openGuideRequestsCount,
      nowMs,
      language,
    });
  }, [entityProfile, bookings, reviews, isStaffMember, openGuideRequestsCount, nowMs, language]);

  const sortedCalendarSlots = useMemo(
    () =>
      [...calendarSlots].sort(
        (a, b) =>
          (a.date || '').localeCompare(b.date || '') ||
          (a.serviceLabel || '').localeCompare(b.serviceLabel || '')
      ),
    [calendarSlots]
  );

  const filteredBookings = useMemo(() => {
    const q = bkSearch.trim().toLowerCase();
    return bookings.filter((bk) => {
      if (bkStatusFilter !== 'all' && bk.status !== bkStatusFilter) return false;
      const refDate = bk.checkInDate || bk.createdDate || '';
      if (bkDateFrom && refDate && refDate < bkDateFrom) return false;
      if (bkDateTo && refDate && refDate > bkDateTo) return false;
      if (q) {
        const hay = `${bk.id} ${bk.touristName} ${bk.touristCountry || ''} ${bk.serviceName} ${bk.receiptReference || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, bkSearch, bkStatusFilter, bkDateFrom, bkDateTo]);

  const filteredReviews = useMemo(() => {
    const q = revSearch.trim().toLowerCase();
    return reviews.filter((rev) => {
      if (revRatingFilter === '5' && rev.rating < 4.9) return false;
      if (revRatingFilter === '4plus' && rev.rating < 4) return false;
      if (revRatingFilter === '3plus' && rev.rating < 3) return false;
      if (revRatingFilter === 'low' && rev.rating > 2.5) return false;
      if (revReplyFilter === 'replied' && !rev.replyText?.trim()) return false;
      if (revReplyFilter === 'unreplied' && Boolean(rev.replyText?.trim())) return false;
      if (q) {
        const hay = `${rev.touristName} ${rev.serviceName || ''} ${rev.comment} ${rev.replyText || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reviews, revSearch, revRatingFilter, revReplyFilter]);

  const [gpsLat, setGpsLat] = useState<number>(entityProfile?.latitude ?? -8.8383);
  const [gpsLng, setGpsLng] = useState<number>(entityProfile?.longitude ?? 13.2344);
  const [gpsDraftMethod, setGpsDraftMethod] = useState<GpsMarkingMethod>(
    entityProfile?.gpsMethod || 'painel'
  );
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [incomingSosAlerts, setIncomingSosAlerts] = useState<SosAlertDoc[]>([]);
  const [entrancePhotoUrl, setEntrancePhotoUrl] = useState(
    entityProfile?.entrancePhotoUrl || ''
  );
  const [referencePoint, setReferencePoint] = useState(entityProfile?.referencePoint || '');
  const [municipality, setMunicipality] = useState(entityProfile?.municipality || '');
  const [primaryProvId, setPrimaryProvId] = useState(
    entityProfile?.primaryProvinceId || 'luanda'
  );
  const [otherProvinces, setOtherProvinces] = useState<string[]>(
    entityProfile?.otherProvinces || []
  );

  // Subscribe to SOS alerts directed at this entity owner
  useEffect(() => {
    if (!authUser?.uid) {
      setIncomingSosAlerts([]);
      return;
    }
    const q = query(
      collection(db, 'sosAlerts'),
      where('targetEntityOwnerUid', '==', authUser.uid),
      limit(40)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setIncomingSosAlerts(
          snap.docs.map((d) => ({ ...(d.data() as Omit<SosAlertDoc, 'id'>), id: d.id }))
        );
      },
      () => {}
    );
    return () => unsub();
  }, [authUser?.uid]);

  // Payment methods local state
  const [selectedPayments, setSelectedPayments] = useState<PaymentMethodSlug[]>(
    entityProfile?.paymentMethods || ['multicaixa_express', 'local']
  );
  const [paymentInstructions, setPaymentInstructions] = useState(
    entityProfile?.paymentInstructions || ''
  );

  // Account password update state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{
    type: 'ok' | 'err';
    msg: string;
  } | null>(null);

  // Review reply drafts
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Public page content state
  const [galleryPhotosList, setGalleryPhotosList] = useState<string[]>(
    entityProfile?.galleryPhotos || []
  );
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [promoVideoUrl, setPromoVideoUrl] = useState(entityProfile?.promoVideoUrl || '');
  const [descriptionPt, setDescriptionPt] = useState(entityProfile?.descriptionPt || '');
  const [descriptionEn, setDescriptionEn] = useState(entityProfile?.descriptionEn || '');
  const [descriptionFr, setDescriptionFr] = useState(entityProfile?.descriptionFr || '');
  const [openingHoursDraft, setOpeningHoursDraft] = useState(
    entityProfile?.openingHours || ''
  );
  const [basePriceDraft, setBasePriceDraft] = useState(
    String(entityProfile?.basePriceAoa ?? 0)
  );
  const [contactPhoneDraft, setContactPhoneDraft] = useState(
    entityProfile?.contactPhone || ''
  );

  // Sync local form fields when switching into tabs or profile loads
  const syncGpsFromProfile = () => {
    if (!entityProfile) return;
    setGpsLat(entityProfile.latitude);
    setGpsLng(entityProfile.longitude);
    setEntrancePhotoUrl(entityProfile.entrancePhotoUrl);
    setReferencePoint(entityProfile.referencePoint);
    setMunicipality(entityProfile.municipality);
    setPrimaryProvId(entityProfile.primaryProvinceId);
    setOtherProvinces(entityProfile.otherProvinces || []);
  };

  const syncPaymentsFromProfile = () => {
    if (!entityProfile) return;
    setSelectedPayments(entityProfile.paymentMethods || []);
    setPaymentInstructions(entityProfile.paymentInstructions || '');
    setPaymentError(null);
  };

  const syncPublicContentFromProfile = () => {
    if (!entityProfile) return;
    setEntrancePhotoUrl(entityProfile.entrancePhotoUrl || '');
    setGalleryPhotosList(entityProfile.galleryPhotos || []);
    setPromoVideoUrl(entityProfile.promoVideoUrl || '');
    setDescriptionPt(entityProfile.descriptionPt || '');
    setDescriptionEn(entityProfile.descriptionEn || '');
    setDescriptionFr(entityProfile.descriptionFr || '');
    setOpeningHoursDraft(entityProfile.openingHours || '');
    setBasePriceDraft(String(entityProfile.basePriceAoa ?? 0));
    setContactPhoneDraft(entityProfile.contactPhone || '');
  };

  // Show Login / Verification / Role Gate / Onboarding / Revoked Staff Gate if not ready
  if (
    !authReady ||
    !authUser ||
    !authUser.emailVerified ||
    roleMismatchError ||
    staffAccessRevoked ||
    (userAccount?.role !== 'entity' && userAccount?.role !== 'entity_staff') ||
    !entityProfile
  ) {
    return <EntityLoginView onBackToHome={onBackToHome} />;
  }

  // Real metrics strictly derived from Firestore records (zero invented numbers)
  const bookingsTodayCount = bookings.filter((b) => b.createdDate === todayIso).length;
  const newMessagesCount = totalUnreadMessages;
  const slowReplyConversations = conversations.filter(
    (c) =>
      c.awaitingEntityReplySinceMs > 0 &&
      nowMs - c.awaitingEntityReplySinceMs >= SLOW_REPLY_THRESHOLD_MS
  );

  const rawProvinceObj =
    ANGOLA_PROVINCES.find((p) => p.id === entityProfile.primaryProvinceId) ||
    ANGOLA_PROVINCES[0];
  const provinceObj = getLocalizedProvince(rawProvinceObj, language);

  const notifySaved = (customMsg?: string) => {
    setSavedNotice(customMsg || t.entityPanel.savedSuccess);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleUseDeviceGps = () => {
    if (!('geolocation' in navigator)) {
      setGeoError(translateError('GPS_UNSUPPORTED'));
      return;
    }
    setGeoBusy(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLat(Number(pos.coords.latitude.toFixed(6)));
        setGpsLng(Number(pos.coords.longitude.toFixed(6)));
        setGpsDraftMethod('painel');
        setGeoBusy(false);
      },
      () => {
        setGeoBusy(false);
        setGeoError(translateError('GPS_ENTITY_FETCH_FAIL'));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleGeocodeEntityAddress = async () => {
    const provName =
      ANGOLA_PROVINCES.find((p) => p.id === primaryProvId)?.name || primaryProvId;
    const queryStr = [referencePoint, municipality, provName, 'Angola']
      .filter(Boolean)
      .join(', ');
    setGeoBusy(true);
    setGeoError(null);
    try {
      const res = await geocodeAddressInAngola(queryStr);
      setGpsLat(Number(res.latitude.toFixed(6)));
      setGpsLng(Number(res.longitude.toFixed(6)));
      setGpsDraftMethod('endereco');
    } catch (err) {
      setGeoError(translateError(err));
    } finally {
      setGeoBusy(false);
    }
  };

  const handleAcknowledgeSos = async (alertId: string) => {
    await updateDoc(doc(db, 'sosAlerts', alertId), {
      status: 'acknowledged',
      responderNote: `${t.ext.entityPanel.sosAckDefaultNote}${entityProfile.name}`,
      updatedAt: serverTimestamp(),
    });
    notifySaved();
  };

  // Build live EntityDetailRecord for "Ver a minha página como o turista vê"
  const buildLivePublicPreview = (): EntityDetailRecord => {
    const fallbackImg =
      entityProfile.entrancePhotoUrl ||
      provinceObj.imageUrl ||
      '/images/hotel_praia_morena_benguela_1794563554350.jpg';

    const avgRating =
      reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0;

    const fallbackDescription = `${entityProfile.name} — ${entityProfile.referencePoint || provinceObj.name}.`;
    const storedGallery = (entityProfile.galleryPhotos || [])
      .map((u) => u.trim())
      .filter(Boolean);
    const mergedGalleryUrls = Array.from(
      new Set([
        fallbackImg,
        ...storedGallery,
        ...catalogItems.filter((c) => Boolean(c.photoUrl)).map((c) => c.photoUrl),
      ])
    ).slice(0, 8);

    return {
      id: entityProfile.id,
      isTestSample: false,
      name: entityProfile.name,
      category: entityProfile.category,
      primaryProvinceId: entityProfile.primaryProvinceId,
      primaryProvinceName: provinceObj.name,
      otherProvinces: entityProfile.otherProvinces || [],
      municipality: entityProfile.municipality || provinceObj.capital,
      referencePoint: entityProfile.referencePoint || provinceObj.capital,
      description: {
        pt: entityProfile.descriptionPt?.trim() || fallbackDescription,
        en: entityProfile.descriptionEn?.trim() || entityProfile.descriptionPt?.trim() || fallbackDescription,
        fr: entityProfile.descriptionFr?.trim() || entityProfile.descriptionPt?.trim() || fallbackDescription,
      },
      coverPhotoUrl: fallbackImg,
      entrancePhotoUrl: fallbackImg,
      galleryPhotos: mergedGalleryUrls.map((url) => ({
        url,
        caption: {
          pt: entityProfile.name,
          en: entityProfile.name,
          fr: entityProfile.name,
        },
      })),
      hasPromoVideoPlaceholder: !entityProfile.promoVideoUrl?.trim(),
      promoVideoUrl: entityProfile.promoVideoUrl?.trim() || undefined,
      verifiedBadge: entityProfile.badgeStatus === 'active',
      verifiedDate: entityProfile.badgeActiveUntil || undefined,
      rating: avgRating,
      reviewsCount: reviews.length,
      ownerUid: entityProfile.ownerUid,
      contactPhone: entityProfile.contactPhone?.trim() || undefined,
      paymentMethods: entityProfile.paymentMethods || [],
      paymentInstructions: entityProfile.paymentInstructions || '',
      openingHours: entityProfile.openingHours || undefined,
      avgResponseMinutes: entityProfile.avgResponseMinutes ?? null,
      responseCount: entityProfile.responseCount || 0,
      reviews: reviews.map((r) => ({
        id: r.id,
        touristName: r.touristName,
        stayDate: r.stayDate || r.repliedAt || '',
        serviceName: r.serviceName,
        rating: r.rating,
        criteriaRatings: r.criteriaRatings,
        comment: r.comment,
        replyText: r.replyText,
        repliedAt: r.repliedAt,
        isVerifiedBooking: true,
      })),
      latitude: entityProfile.latitude,
      longitude: entityProfile.longitude,
      basePriceAoa: entityProfile.basePriceAoa || 0,
      basePriceUnit:
        entityProfile.category === 'saude'
          ? {
              pt:
                entityProfile.healthSubcategory === 'ambulancia'
                  ? extendedTranslations.pt.ext.health.unitPerCall
                  : extendedTranslations.pt.ext.health.unitPerService,
              en:
                entityProfile.healthSubcategory === 'ambulancia'
                  ? extendedTranslations.en.ext.health.unitPerCall
                  : extendedTranslations.en.ext.health.unitPerService,
              fr:
                entityProfile.healthSubcategory === 'ambulancia'
                  ? extendedTranslations.fr.ext.health.unitPerCall
                  : extendedTranslations.fr.ext.health.unitPerService,
            }
          : {
              pt:
                entityProfile.category === 'hoteis'
                  ? extendedTranslations.pt.ext.verified.unitPerNight
                  : entityProfile.category === 'alojamentos'
                    ? 'por dia'
                    : extendedTranslations.pt.ext.entityPage.dynamicBasePriceUnit,
              en:
                entityProfile.category === 'hoteis'
                  ? extendedTranslations.en.ext.verified.unitPerNight
                  : entityProfile.category === 'alojamentos'
                    ? 'per day'
                    : extendedTranslations.en.ext.entityPage.dynamicBasePriceUnit,
              fr:
                entityProfile.category === 'hoteis'
                  ? extendedTranslations.fr.ext.verified.unitPerNight
                  : entityProfile.category === 'alojamentos'
                    ? 'par jour'
                    : extendedTranslations.fr.ext.entityPage.dynamicBasePriceUnit,
            },
      availabilityMonthLabel: {
        pt: extendedTranslations.pt.ext.entityPanel.previewCalendarLabel,
        en: extendedTranslations.en.ext.entityPanel.previewCalendarLabel,
        fr: extendedTranslations.fr.ext.entityPanel.previewCalendarLabel,
      },
      availabilityCalendar: calendarSlots.map((slot) => ({
        date: slot.date,
        dayNumber: Number(slot.date.split('-')[2]) || 1,
        status: slot.status,
      })),
      relatedEntityIds: [],
      hotelDetails:
        entityProfile.category === 'hoteis'
          ? {
              rooms: catalogItems
                .filter((c) => c.itemType === 'room')
                .map((c) => ({
                  id: c.id,
                  name: { pt: c.title, en: c.title, fr: c.title },
                  photoUrl: c.photoUrl || fallbackImg,
                  hasVideoPreview: Boolean(c.videoUrl),
                  pricePerNightAoa: c.priceAoa,
                  capacity: c.capacity || 2,
                  isAvailable: c.isAvailable,
                  bedType: {
                    pt: c.description || extendedTranslations.pt.ext.entityPanel.previewDoubleBed,
                    en: c.description || extendedTranslations.en.ext.entityPanel.previewDoubleBed,
                    fr: c.description || extendedTranslations.fr.ext.entityPanel.previewDoubleBed,
                  },
                })),
              additionalServices: (entityProfile.hotelExtraServices || []).map((srv, idx) => ({
                id: `${idx}`,
                label: { pt: srv, en: srv, fr: srv },
                included: true,
              })),
            }
          : undefined,
      houseDetails:
        entityProfile.category === 'alojamentos'
          ? {
              options: catalogItems
                .filter((c) => c.itemType === 'house_unit')
                .map((c) => ({
                  id: c.id,
                  title: { pt: c.title, en: c.title, fr: c.title },
                  description: { pt: c.description, en: c.description, fr: c.description },
                  photoUrl: c.photoUrl || fallbackImg,
                  pricePerDayAoa: c.priceAoa,
                  guests: c.capacity || 2,
                  bedrooms: 1,
                  isFullHouse: entityProfile.houseFullOrRoomsMode === 'full_house',
                  isAvailable: c.isAvailable,
                })),
              amenities: (entityProfile.houseAmenities || []).map((a) => ({
                pt: a,
                en: a,
                fr: a,
              })),
              checkIn: entityProfile.houseCheckIn,
              checkOut: entityProfile.houseCheckOut,
              smokingAllowed: entityProfile.houseSmokingAllowed,
              petsAllowed: entityProfile.housePetsAllowed,
              videoUrl: entityProfile.houseVideoUrl,
            }
          : undefined,
      guideDetails:
        entityProfile.category === 'guias'
          ? {
              guideFullName: entityProfile.name,
              languages: entityProfile.guideLanguages || ['Português'],
              excursions: catalogItems
                .filter((c) => c.itemType === 'excursion')
                .map((c) => ({
                  id: c.id,
                  title: { pt: c.title, en: c.title, fr: c.title },
                  description: { pt: c.description, en: c.description, fr: c.description },
                  photoUrl: c.photoUrl || fallbackImg,
                  hasVideoPreview: Boolean(c.videoUrl),
                  priceAoa: c.priceAoa,
                  duration: {
                    pt: c.duration || '4h',
                    en: c.duration || '4h',
                    fr: c.duration || '4h',
                  },
                  gpsPoint: {
                    label: c.gpsStartLabel || provinceObj.capital,
                    latitude: c.gpsStartLat ?? entityProfile.latitude,
                    longitude: c.gpsStartLng ?? entityProfile.longitude,
                  },
                })),
            }
          : undefined,
      restaurantDetails:
        entityProfile.category === 'restaurantes'
          ? {
              dailyDish: {
                name: {
                  pt: entityProfile.dailyDishName || extendedTranslations.pt.ext.entityPanel.previewDailyDish,
                  en: entityProfile.dailyDishName || extendedTranslations.en.ext.entityPanel.previewDailyDish,
                  fr: entityProfile.dailyDishName || extendedTranslations.fr.ext.entityPanel.previewDailyDish,
                },
                photoUrl: entityProfile.dailyDishPhotoUrl || fallbackImg,
                priceAoa: entityProfile.dailyDishPriceAoa || entityProfile.basePriceAoa,
                availableUntil: entityProfile.dailyDishAvailableUntil || '15:30',
              },
              weeklyMenu: entityProfile.weeklyMenu || [],
              menuItems: catalogItems
                .filter((c) => c.itemType === 'dish' && Boolean(c.photoUrl?.trim()))
                .map((c) => ({
                  id: c.id,
                  name: { pt: c.title, en: c.title, fr: c.title },
                  description: { pt: c.description, en: c.description, fr: c.description },
                  photoUrl: c.photoUrl,
                  priceAoa: c.priceAoa,
                  categoryLabel: { pt: 'Menu', en: 'Menu', fr: 'Menu' },
                })),
            }
          : undefined,
      transportDetails:
        entityProfile.category === 'transportes_experiencias'
          ? {
              serviceType:
                entityProfile.transportServiceType === 'combustivel'
                  ? 'combustivel'
                  : 'transporte_experiencia',
              fuelTypesAvailable: entityProfile.fuelTypesAvailable || [],
              open24h: Boolean(entityProfile.fuelOpen24h),
              packages: catalogItems
                .filter((c) => c.itemType === 'transport_package')
                .map((c) => ({
                  id: c.id,
                  title: { pt: c.title, en: c.title, fr: c.title },
                  photoUrl: c.photoUrl || fallbackImg,
                  driverOrGuideName: c.driverName || entityProfile.name,
                  vehicleInfo: {
                    pt: c.vehicleInfo || c.description,
                    en: c.vehicleInfo || c.description,
                    fr: c.vehicleInfo || c.description,
                  },
                  priceAoa: c.priceAoa,
                  duration: {
                    pt: c.duration || extendedTranslations.pt.ext.entityPanel.previewOneDay,
                    en: c.duration || extendedTranslations.en.ext.entityPanel.previewOneDay,
                    fr: c.duration || extendedTranslations.fr.ext.entityPanel.previewOneDay,
                  },
                  includes: c.gpsStartLabel
                    ? [
                        {
                          pt: `${c.gpsStartLabel} → ${c.gpsEndLabel || ''}`,
                          en: `${c.gpsStartLabel} → ${c.gpsEndLabel || ''}`,
                          fr: `${c.gpsStartLabel} → ${c.gpsEndLabel || ''}`,
                        },
                      ]
                    : [],
                })),
            }
          : undefined,
      healthDetails:
        entityProfile.category === 'saude'
          ? (() => {
              const subcategory: HealthSubcategory = isValidHealthSubcategory(
                entityProfile.healthSubcategory
              )
                ? entityProfile.healthSubcategory
                : 'hospital_clinica';
              return {
                subcategory,
                specialties: entityProfile.healthSpecialties || [],
                emergency24h: Boolean(entityProfile.healthEmergency24h),
                nightDuty24h: Boolean(entityProfile.healthNightDuty24h),
                deliveryAvailable: Boolean(entityProfile.healthDeliveryAvailable),
                opticalServices: entityProfile.healthOpticalServices || [],
                ambulanceVehicleType: entityProfile.healthAmbulanceVehicleType || '',
                ambulanceEquipment: entityProfile.healthAmbulanceEquipment || [],
                coverageZones: entityProfile.healthCoverageZones || [],
                pricePerKmAoa: entityProfile.healthPricePerKmAoa || 0,
                services: catalogItems
                  .filter((c) => c.itemType === 'health_service')
                  .map((c) => ({
                    id: c.id,
                    subcategory: isValidHealthSubcategory(c.healthSubcategory)
                      ? c.healthSubcategory
                      : subcategory,
                    title: { pt: c.title, en: c.title, fr: c.title },
                    description: { pt: c.description, en: c.description, fr: c.description },
                    photoUrl: c.photoUrl || '',
                    videoUrl: c.videoUrl || undefined,
                    priceAoa: c.priceAoa,
                    isAvailable: c.isAvailable,
                    duration: c.duration
                      ? { pt: c.duration, en: c.duration, fr: c.duration }
                      : undefined,
                    equipmentInfo: c.healthEquipment || undefined,
                  })),
              };
            })()
          : undefined,
    };
  };

  const staffBlockedTabs: DashboardTab[] = ['public-content', 'gps', 'payments', 'account'];
  const allNavItems: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: t.entityPanel.tabOverview, icon: LayoutDashboard },
    { id: 'public-content', label: t.ext.entityPanel.tabPublicContent, icon: ImageIcon },
    { id: 'category', label: t.entityPanel.tabCategoryModule, icon: Layers },
    { id: 'bookings', label: t.entityPanel.tabBookings, icon: CheckCircle2 },
    { id: 'messages', label: t.entityPanel.tabMessages, icon: MessageSquare },
    { id: 'calendar', label: t.entityPanel.tabCalendar, icon: Calendar },
    { id: 'reviews', label: t.entityPanel.tabReviews, icon: Star },
    { id: 'gps', label: t.entityPanel.tabGps, icon: MapPin },
    { id: 'payments', label: t.entityPanel.tabPayments, icon: CreditCard },
    { id: 'account', label: t.entityPanel.tabAccount, icon: KeyRound },
  ];
  const navItems = isStaffMember
    ? allNavItems.filter((item) => !staffBlockedTabs.includes(item.id))
    : allNavItems;
  const effectiveTab: DashboardTab =
    isStaffMember && staffBlockedTabs.includes(activeTab) ? 'overview' : activeTab;

  const currentCategoryLabel =
    entityProfile.category === 'hoteis'
      ? t.categories.hoteis
      : entityProfile.category === 'alojamentos'
        ? t.categories.alojamentos
        : entityProfile.category === 'guias'
          ? t.categories.guias
          : entityProfile.category === 'restaurantes'
            ? t.categories.restaurantes
            : entityProfile.category === 'saude'
              ? t.categories.saude
              : t.categories.transportes;

  const mustChangePwd = Boolean(userAccount?.mustChangePassword || entityProfile.mustChangePassword);

  if (mustChangePwd) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 pt-20 pb-16">
        <div className="bg-[#0B2545] text-white border-b border-white/10">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-orange-300 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{t.entityPanel.panelBadge}</span>
              </span>
              <h1 className="text-xl sm:text-2xl font-black mt-0.5">{entityProfile.name}</h1>
            </div>
            <button
              onClick={logout}
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.entityPanel.logoutBtn}</span>
            </button>
          </div>
        </div>

        <div className="max-w-xl mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white rounded-2xl border-2 border-amber-300 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#0B2545]">
                  {t.ext.entityPanel.mustChangePwdBannerTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {t.ext.entityPanel.mustChangePwdBannerDesc}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 font-bold block mb-0.5">
                  {t.entityPanel.accountEmailReadonly}
                </span>
                <strong className="text-[#0B2545] break-all">{authUser.email}</strong>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 font-bold block mb-0.5">
                  {t.entityPanel.accountRoleReadonly}
                </span>
                <strong className="text-emerald-700 uppercase">{userAccount.role}</strong>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setPasswordStatus(null);
                if (newPassword.trim().length < 6 || newPassword === currentPassword) {
                  setPasswordStatus({
                    type: 'err',
                    msg:
                      newPassword === currentPassword
                        ? t.ext.entityPanel.mustChangePwdBannerDesc
                        : translateError('WEAK_PASSWORD'),
                  });
                  return;
                }
                try {
                  await changeOwnPassword(currentPassword, newPassword);
                  await clearMustChangePassword();
                  setCurrentPassword('');
                  setNewPassword('');
                  setPasswordStatus({
                    type: 'ok',
                    msg: t.entityPanel.passwordUpdatedMsg,
                  });
                } catch (err) {
                  setPasswordStatus({
                    type: 'err',
                    msg: translateError(err),
                  });
                }
              }}
              className="space-y-4 text-xs pt-2 border-t border-slate-100"
            >
              {passwordStatus && (
                <div
                  className={`p-3 rounded-xl border font-semibold ${
                    passwordStatus.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {passwordStatus.msg}
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.entityPanel.currentPasswordLabel}
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.entityPanel.newPasswordLabel}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 px-5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer"
              >
                {t.entityPanel.updatePasswordBtn}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-20 pb-16">
      {/* Top Bar of Entity Dashboard */}
      <div className="bg-gradient-to-b from-[#0B2545] to-[#0E2E54] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-orange-300 flex flex-wrap items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t.entityPanel.panelBadge}</span>
              {isStaffMember && (
                <>
                  <span className="text-white/30" aria-hidden="true">·</span>
                  <span className="text-slate-200 tracking-wider">
                    Equipa ({entityProfile.staffRoleLabel === 'gerente' ? 'Gerente' : 'Receção'})
                  </span>
                </>
              )}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-[-0.02em] mt-0.5 truncate">
              {entityProfile.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <EntityNotificationsBell
              notifications={entityNotifications}
              readIds={notificationReadIds}
              isStaffMember={isStaffMember}
              onMarkRead={(id) => {
                void markNotificationRead(id);
              }}
              onMarkAllRead={(ids) => {
                void markAllNotificationsRead(ids);
              }}
              onNavigateToTab={(targetTab) => {
                if (targetTab === 'gps') {
                  if (isStaffMember) return;
                  syncGpsFromProfile();
                }
                setActiveTab(targetTab);
              }}
            />
            <button
              onClick={() => onPreviewPublicPage(buildLivePublicPreview())}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white text-xs font-bold shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow] flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{t.entityPanel.viewMyPublicPageBtn}</span>
            </button>
            <button
              onClick={logout}
              className="px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-semibold border border-white/15 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{t.entityPanel.logoutBtn}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation (Responsive horizontal strip on mobile, sticky vertical rail on desktop) */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-xs p-2.5 lg:sticky lg:top-24 overflow-x-auto">
          <nav className="flex lg:flex-col gap-1 min-w-max lg:min-w-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = effectiveTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === 'gps') syncGpsFromProfile();
                    if (item.id === 'payments') syncPaymentsFromProfile();
                    if (item.id === 'public-content') syncPublicContentFromProfile();
                    setActiveTab(item.id);
                  }}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#0B2545] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#EA580C]' : 'text-slate-400'}`} />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.id === 'messages' && totalUnreadMessages > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums">
                      {totalUnreadMessages}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace Area */}
        <div className="lg:col-span-9 space-y-6">

          {savedNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{savedNotice}</span>
            </div>
          )}

          {/* a) VISÃO GERAL (Zero Fake Numbers) */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <span className="text-xs font-bold text-slate-500">
                    {t.entityPanel.bookingsTodayLabel}
                  </span>
                  <p className="text-3xl font-black text-[#0B2545] mt-2 tabular-nums">
                    {bookingsTodayCount}
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <span className="text-xs font-bold text-slate-500">
                    {t.entityPanel.newMessagesLabel}
                  </span>
                  <p className="text-3xl font-black text-[#0B2545] mt-2 tabular-nums">
                    {newMessagesCount}
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <span className="text-xs font-bold text-slate-500">
                    {t.chat.responseSpeedLabel}
                  </span>
                  <p className="text-lg font-black text-[#0B2545] mt-2 tabular-nums">
                    {formatResponseTimeLabel(
                      entityProfile.avgResponseMinutes,
                      entityProfile.responseCount,
                      language
                    )}
                  </p>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {entityProfile.responseCount || 0} {t.chat.realResponsesSuffix}
                  </span>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <span className="text-xs font-bold text-slate-500">
                    {t.entityPanel.badgeStatusLabel}
                  </span>
                  <div className="mt-2 flex items-center gap-2">
                    <Award
                      className={`w-5 h-5 shrink-0 ${
                        entityProfile.badgeStatus === 'active'
                          ? 'text-amber-500'
                          : 'text-slate-400'
                      }`}
                    />
                    <span className="text-sm font-extrabold text-[#0B2545]">
                      {entityProfile.badgeStatus === 'active'
                        ? `${t.entityPanel.badgeActiveUntilPrefix} ${entityProfile.badgeActiveUntil}`
                        : entityProfile.badgeStatus === 'expired'
                          ? t.entityPanel.badgeExpiredLabel
                          : t.entityPanel.badgePendingLabel}
                    </span>
                  </div>
                </div>
              </div>

              <ProfileChecklistCard
                entityProfile={entityProfile}
                catalogItems={catalogItems}
                isStaffMember={isStaffMember}
                onJumpToTab={(targetTab) => {
                  if (targetTab === 'gps') syncGpsFromProfile();
                  if (targetTab === 'public-content') syncPublicContentFromProfile();
                  setActiveTab(targetTab);
                }}
              />

              <EntityTrustScoreCard
                entityProfile={entityProfile}
                catalogCount={catalogItems.length}
                reviews={reviews}
              />

              {authUser && entityProfile.category === 'guias' && (
                <EntityGuideRequestsCard
                  entityProfile={entityProfile}
                  callerUid={authUser.uid}
                  onCountChange={setOpenGuideRequestsCount}
                />
              )}

              <EntityInsightsCard
                provinceName={provinceObj.name}
                categoryLabel={currentCategoryLabel}
              />

              {slowReplyConversations.length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                        {t.chat.slowReplyBannerTitle} ({slowReplyConversations.length})
                      </h3>
                      <p className="text-xs text-amber-800 mt-0.5">{t.chat.slowReplyBannerDesc}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {slowReplyConversations.map((conv) => (
                      <div
                        key={conv.id}
                        className="p-3 rounded-xl bg-white border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <strong className="text-[#0B2545]">
                            {formatAnonymizedName(conv.touristName, language)}
                          </strong>
                          <span className="text-amber-800 ml-2 font-semibold tabular-nums">
                            {t.chat.awaitingReplyLabel}{' '}
                            {formatWaitingDuration(conv.awaitingEntityReplySinceMs, nowMs)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedConvId(conv.id);
                            setActiveTab('messages');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white font-bold cursor-pointer"
                        >
                          {t.chat.openThreadBtn}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(entityProfile.entityStatus === 'REJECTED' ||
                entityProfile.verificationStage === 'rejected') && (
                <div
                  role="alert"
                  className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-xs text-rose-950 flex items-start gap-3 shadow-sm"
                >
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-sm font-extrabold text-rose-900">
                      {language === 'en'
                        ? 'Verification rejected — action required'
                        : language === 'fr'
                          ? 'Vérification rejetée — action requise'
                          : 'Verificação rejeitada — ação necessária'}
                    </h3>
                    <p className="font-semibold text-rose-900 break-words">
                      <span className="uppercase tracking-wider text-[10px] font-extrabold text-rose-700 mr-1.5">
                        {language === 'en'
                          ? 'Reason:'
                          : language === 'fr'
                            ? 'Motif :'
                            : 'Motivo:'}
                      </span>
                      {entityProfile.rejectionReason ||
                        entityProfile.verificationNote ||
                        (language === 'en'
                          ? 'Please review your entity data, door photo, and GPS location and resubmit.'
                          : language === 'fr'
                            ? 'Veuillez vérifier vos données, la photo de la porte et le GPS puis soumettre à nouveau.'
                            : 'Revê os dados da entidade, a foto da porta e o GPS, e guarda novamente para nova análise.')}
                    </p>
                    <p className="text-rose-800">
                      {language === 'en'
                        ? 'Update the missing or incorrect items in your profile and save. Your status will automatically return to Pending verification.'
                        : language === 'fr'
                          ? 'Corrigez les éléments manquants ou incorrects et enregistrez. Votre statut repassera automatiquement en attente de vérification.'
                          : 'Corrige os dados em falta ou incorretos e guarda as alterações. O teu estado voltará automaticamente para Em verificação.'}
                    </p>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 text-xs text-[#0B2545] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#0B2545] shrink-0 mt-0.5" />
                <span>{t.entityPanel.zeroFictionPanelNote}</span>
              </div>

              {incomingSosAlerts.length > 0 && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-800 flex items-center gap-1.5">
                    <Siren className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      {t.ext.entityPanel.sosAlertsHeading} ({incomingSosAlerts.length})
                    </span>
                  </h3>
                  {incomingSosAlerts.map((alert) => {
                    const sosStatusLabel =
                      alert.status === 'resolved'
                        ? t.ext.touristArea.sosStatusResolved
                        : alert.status === 'acknowledged'
                          ? t.ext.touristArea.sosStatusAcknowledged
                          : t.ext.touristArea.sosStatusOpen;
                    return (
                      <div
                        key={alert.id}
                        className="p-3 rounded-xl bg-white border border-rose-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-[#0B2545]">{alert.senderName}</strong>
                            {alert.requestType === 'care_request' && (
                              <span className="px-2 py-0.5 rounded bg-[#EA580C] text-white text-[10px] font-extrabold uppercase">
                                {t.ext.entityPanel.careRequestBadge}
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500 break-words flex flex-wrap items-center gap-2">
                            <span>
                              {alert.zoneLabel} · GPS: {alert.latitude.toFixed(5)},{' '}
                              {alert.longitude.toFixed(5)}
                            </span>
                            <a
                              href={`https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-700 hover:underline font-bold"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>{t.ext.entityPanel.openInMapsBtn}</span>
                            </a>
                          </div>
                          {alert.note && (
                            <p className="text-slate-600 mt-0.5 break-words">
                              <AutoTranslatedText text={alert.note} showOriginalToggle />
                            </p>
                          )}
                        </div>
                        {alert.status === 'open' ? (
                          <button
                            type="button"
                            onClick={() => void handleAcknowledgeSos(alert.id)}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer shrink-0"
                          >
                            {t.ext.entityPanel.sosAckBtn}
                          </button>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold uppercase text-[10px] shrink-0">
                            {sosStatusLabel}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="bg-white rounded-2xl p-6 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0B2545]">
                    {entityProfile.name}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-2">
                    <span>
                      {provinceObj.name} · {entityProfile.municipality || provinceObj.capital}
                    </span>
                    {entityProfile.category === 'saude' && (
                      <span className="px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-[#EA580C] font-bold">
                        {t.categories.saude} ·{' '}
                        {getHealthSubcategoryLabel(entityProfile.healthSubcategory, t.ext.health)}
                      </span>
                    )}
                  </p>
                </div>
                <button
                  onClick={() => onPreviewPublicPage(buildLivePublicPreview())}
                  className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-orange-400" />
                  <span>{t.entityPanel.viewMyPublicPageBtn}</span>
                </button>
              </div>

              {!isStaffMember && authUser && (
                <EntityComplianceSection
                  entity={entityProfile}
                  ownerUid={entityProfile.ownerUid || authUser.uid}
                  isStaffMember={isStaffMember}
                  onSavePatch={updateEntityProfile}
                />
              )}

              {authUser && (
                <EntityMonthlyClosingCard
                  entity={entityProfile}
                  currentUid={authUser.uid}
                  isStaffMember={isStaffMember}
                  language={language}
                />
              )}
            </div>
          )}

          {/* PÁGINA PÚBLICA, DESCRIÇÃO & MULTIMÉDIA */}
          {effectiveTab === 'public-content' && !isStaffMember && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5 text-xs">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B2545]">
                  {t.ext.entityPanel.publicContentTitle}
                </h2>
                <p className="text-slate-500 mt-1">
                  {t.ext.entityPanel.publicContentSubtitle}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {t.ext.entityPanel.uploadOrExternalHint}
                </p>
              </div>

              {mediaNotice && (
                <div
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                    mediaNotice.type === 'warn'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                  role="status"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{mediaNotice.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block font-bold text-[#0B2545]">
                      {t.ext.entityPanel.coverPhotoLabel}
                    </label>
                    {entrancePhotoUrl.trim() && (
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                        {isEntityStorageUrl(entrancePhotoUrl, entityProfile.id)
                          ? t.ext.entityPanel.sourceStorageBadge
                          : t.ext.entityPanel.sourceExternalBadge}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="url"
                      value={entrancePhotoUrl}
                      onChange={(e) => setEntrancePhotoUrl(e.target.value)}
                      placeholder="https://..."
                      className="flex-1 min-w-[220px] px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
                    />
                    {sanitizeExternalHttpUrl(entrancePhotoUrl) && (
                      <div className="relative shrink-0">
                        <img
                          src={sanitizeExternalHttpUrl(entrancePhotoUrl)!}
                          alt={entityProfile.name}
                          referrerPolicy="no-referrer"
                          className="w-20 h-14 rounded-lg object-cover border border-slate-200 bg-white"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const prev = entrancePhotoUrl.trim();
                            setEntrancePhotoUrl('');
                            await updateEntityProfile({ entrancePhotoUrl: '' });
                            const delRes = await deleteEntityStorageFileIfOwned(
                              prev,
                              entityProfile.id
                            );
                            setMediaNotice({
                              type: delRes === 'error' ? 'warn' : 'ok',
                              text:
                                delRes === 'error'
                                  ? t.ext.entityPanel.mediaStorageDeleteWarn
                                  : t.ext.entityPanel.mediaRemovedNotice,
                            });
                          }}
                          className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-red-600 text-white hover:bg-red-700 cursor-pointer shadow-xs"
                          aria-label={t.ext.entityPanel.removeMediaBtn}
                          title={t.ext.entityPanel.removeMediaBtn}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                  <EntityMediaUploader
                    kind="image"
                    entityId={entityProfile.id}
                    ownerUid={entityProfile.ownerUid}
                    slot="cover"
                    onUploaded={async (downloadUrl) => {
                      const prev = entityProfile.entrancePhotoUrl || '';
                      setEntrancePhotoUrl(downloadUrl);
                      await updateEntityProfile({ entrancePhotoUrl: downloadUrl });
                      if (prev && prev !== downloadUrl) {
                        void deleteEntityStorageFileIfOwned(prev, entityProfile.id);
                      }
                      setMediaNotice({
                        type: 'ok',
                        text: t.ext.entityPanel.mediaUploadedSavedNotice,
                      });
                      notifySaved();
                    }}
                  />
                </div>

                <div className="sm:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-bold text-[#0B2545] flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>{t.ext.entityPanel.promoVideoUrlLabel}</span>
                    </label>
                    {promoVideoUrl.trim() && (
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                        {isEntityStorageUrl(promoVideoUrl, entityProfile.id)
                          ? t.ext.entityPanel.sourceStorageBadge
                          : t.ext.entityPanel.sourceExternalBadge}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="url"
                      value={promoVideoUrl}
                      onChange={(e) => setPromoVideoUrl(e.target.value)}
                      placeholder="https://..."
                      className="flex-1 min-w-[220px] px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
                    />
                    {promoVideoUrl.trim() && (
                      <button
                        type="button"
                        onClick={async () => {
                          const prev = promoVideoUrl.trim();
                          setPromoVideoUrl('');
                          await updateEntityProfile({ promoVideoUrl: '' });
                          const delRes = await deleteEntityStorageFileIfOwned(
                            prev,
                            entityProfile.id
                          );
                          setMediaNotice({
                            type: delRes === 'error' ? 'warn' : 'ok',
                            text:
                              delRes === 'error'
                                ? t.ext.entityPanel.mediaStorageDeleteWarn
                                : t.ext.entityPanel.mediaRemovedNotice,
                          });
                        }}
                        className="px-3 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.ext.entityPanel.removeMediaBtn}</span>
                      </button>
                    )}
                  </div>
                  <EntityMediaUploader
                    kind="video"
                    entityId={entityProfile.id}
                    ownerUid={entityProfile.ownerUid}
                    slot="video"
                    onUploaded={async (downloadUrl) => {
                      const prev = entityProfile.promoVideoUrl || '';
                      setPromoVideoUrl(downloadUrl);
                      await updateEntityProfile({ promoVideoUrl: downloadUrl });
                      if (prev && prev !== downloadUrl) {
                        void deleteEntityStorageFileIfOwned(prev, entityProfile.id);
                      }
                      setMediaNotice({
                        type: 'ok',
                        text: t.ext.entityPanel.mediaUploadedSavedNotice,
                      });
                      notifySaved();
                    }}
                  />
                  {sanitizeExternalHttpUrl(promoVideoUrl) && (
                    <div className="rounded-xl overflow-hidden border border-slate-200 bg-black aspect-video max-w-md">
                      <video
                        src={sanitizeExternalHttpUrl(promoVideoUrl)!}
                        controls
                        preload="metadata"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {t.ext.entityPanel.openingHoursLabel}
                    </label>
                    <input
                      type="text"
                      value={openingHoursDraft}
                      onChange={(e) => setOpeningHoursDraft(e.target.value)}
                      placeholder="08:00 - 22:00"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {entityProfile.category === 'saude' &&
                      entityProfile.healthSubcategory === 'ambulancia'
                        ? t.ext.health.pricePerCallLabel
                        : t.adminPanel.basePriceLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={basePriceDraft}
                      onChange={(e) => setBasePriceDraft(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 tabular-nums"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{t.ext.entityPanel.contactPhoneLabel}</span>
                  </label>
                  <input
                    type="tel"
                    maxLength={40}
                    value={contactPhoneDraft}
                    onChange={(e) => setContactPhoneDraft(e.target.value)}
                    placeholder={t.ext.entityPanel.contactPhonePlaceholder}
                    className="w-full sm:max-w-sm px-3 py-2.5 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>

              {/* Photo Gallery Editor */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block font-bold text-[#0B2545]">
                    {t.ext.entityPanel.galleryPhotosLabel} ({galleryPhotosList.length}/8)
                  </label>
                  {galleryPhotosList.length >= 8 && (
                    <span className="text-[11px] font-semibold text-amber-800">
                      {t.ext.entityPanel.mediaGalleryFullHint}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="url"
                    value={newGalleryUrl}
                    onChange={(e) => setNewGalleryUrl(e.target.value)}
                    placeholder={t.ext.entityPanel.addGalleryPhotoPlaceholder}
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newGalleryUrl.trim();
                      if (!trimmed || galleryPhotosList.length >= 8) return;
                      if (!galleryPhotosList.includes(trimmed)) {
                        setGalleryPhotosList((prev) => [...prev, trimmed]);
                      }
                      setNewGalleryUrl('');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.ext.entityPanel.addGalleryPhotoBtn}</span>
                  </button>
                </div>

                <EntityMediaUploader
                  kind="image"
                  entityId={entityProfile.id}
                  ownerUid={entityProfile.ownerUid}
                  slot="gallery"
                  disabled={galleryPhotosList.length >= 8}
                  onUploaded={async (downloadUrl) => {
                    const nextGallery = Array.from(
                      new Set([...galleryPhotosList.map((u) => u.trim()).filter(Boolean), downloadUrl])
                    ).slice(0, 8);
                    setGalleryPhotosList(nextGallery);
                    await updateEntityProfile({ galleryPhotos: nextGallery });
                    setMediaNotice({
                      type: 'ok',
                      text: t.ext.entityPanel.mediaUploadedSavedNotice,
                    });
                    notifySaved();
                  }}
                />

                {galleryPhotosList.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    {galleryPhotosList.map((url, idx) => {
                      const fromStorage = isEntityStorageUrl(url, entityProfile.id);
                      return (
                        <div
                          key={`${url}-${idx}`}
                          className="relative rounded-xl overflow-hidden border border-slate-200 bg-white aspect-video"
                        >
                          <img
                            src={url}
                            alt={`Gallery ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/65 text-white text-[9px] font-bold">
                            {fromStorage
                              ? t.ext.entityPanel.sourceStorageBadge
                              : t.ext.entityPanel.sourceExternalBadge}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              const nextGallery = galleryPhotosList.filter((_, i) => i !== idx);
                              setGalleryPhotosList(nextGallery);
                              const wasPersisted = (entityProfile.galleryPhotos || []).includes(url);
                              if (wasPersisted) {
                                await updateEntityProfile({ galleryPhotos: nextGallery });
                              }
                              const delRes = await deleteEntityStorageFileIfOwned(
                                url,
                                entityProfile.id
                              );
                              setMediaNotice({
                                type: delRes === 'error' ? 'warn' : 'ok',
                                text:
                                  delRes === 'error'
                                    ? t.ext.entityPanel.mediaStorageDeleteWarn
                                    : t.ext.entityPanel.mediaRemovedNotice,
                              });
                            }}
                            className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-red-600/90 text-white hover:bg-red-700 cursor-pointer"
                            aria-label={t.common.remove}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Trilingual Descriptions + Assisted Translation (Mandatory Human Review) */}
              <div className="space-y-3">
                <AssistedTranslationPanel
                  descriptionPt={descriptionPt}
                  descriptionEn={descriptionEn}
                  descriptionFr={descriptionFr}
                  onApplyApproved={(approved) => {
                    if (approved.pt !== undefined) setDescriptionPt(approved.pt);
                    if (approved.en !== undefined) setDescriptionEn(approved.en);
                    if (approved.fr !== undefined) setDescriptionFr(approved.fr);
                  }}
                />
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.ext.entityPanel.descriptionPtLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={descriptionPt}
                    onChange={(e) => setDescriptionPt(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {t.ext.entityPanel.descriptionEnLabel}
                    </label>
                    <textarea
                      rows={3}
                      value={descriptionEn}
                      onChange={(e) => setDescriptionEn(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {t.ext.entityPanel.descriptionFrLabel}
                    </label>
                    <textarea
                      rows={3}
                      value={descriptionFr}
                      onChange={(e) => setDescriptionFr(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await updateEntityProfile({
                    entrancePhotoUrl: entrancePhotoUrl.trim(),
                    galleryPhotos: galleryPhotosList.map((u) => u.trim()).filter(Boolean).slice(0, 8),
                    promoVideoUrl: promoVideoUrl.trim(),
                    openingHours: openingHoursDraft.trim(),
                    basePriceAoa: Math.max(0, Number(basePriceDraft) || 0),
                    contactPhone: contactPhoneDraft.trim().slice(0, 40),
                    descriptionPt: descriptionPt.trim(),
                    descriptionEn: descriptionEn.trim(),
                    descriptionFr: descriptionFr.trim(),
                  });
                  notifySaved();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold cursor-pointer"
              >
                {t.entityPanel.saveChangesBtn}
              </button>
            </div>
          )}

          {/* MÓDULOS ESPECÍFICOS POR CATEGORIA */}
          {activeTab === 'category' && (
            <CategorySpecificModule key={`${entityProfile.id}-${entityProfile.category}`} />
          )}

          {/* b) MENSAGENS / CHAT AO VIVO + TRADUÇÃO AUTOMÁTICA */}
          {activeTab === 'messages' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0B2545]">
                    {t.entityPanel.messagesTitle}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {t.entityPanel.messagesPhaseNotice}
                  </p>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-[#0B2545] tabular-nums">
                  {t.chat.responseSpeedLabel}:{' '}
                  {formatResponseTimeLabel(
                    entityProfile.avgResponseMinutes,
                    entityProfile.responseCount,
                    language
                  )}
                </div>
              </div>

              <ChatConversationWorkspace
                role="entity"
                conversations={conversations}
                currentUid={authUser.uid}
                readingLang={language}
                selectedConversationId={selectedConvId}
                onSelectConversation={setSelectedConvId}
              />
            </div>
          )}

          {/* c) RESERVAS (Confirmar em 1 clique + Filtros & Exportação CSV/PDF) */}
          {activeTab === 'bookings' && (() => {
            const getBookingStatusLabel = (status: string) =>
              status === 'completed'
                ? t.ext.booking.statusCompleted
                : status === 'confirmed'
                  ? t.entityPanel.statusConfirmed
                  : status === 'cancelled'
                    ? t.entityPanel.statusCancelled
                    : t.entityPanel.statusPending;

            const bkCopy = {
              pt: {
                statusPrefix: 'Estado',
                periodPrefix: 'Período',
                start: 'início',
                startCap: 'Início',
                today: 'hoje',
                current: 'Atual',
                searchPrefix: 'Pesquisa',
                allRecordsNoFilter: 'Todos os registos (sem filtros ativos)',
                allRecords: 'Todos os registos',
                csvOk: (n: number) => `CSV exportado com ${n} reserva(s).`,
                csvErr: 'Não foi possível exportar o ficheiro CSV.',
                generating: 'A gerar...',
                exportCsv: 'Exportar CSV',
                pdfOk: (n: number) => `PDF exportado com ${n} reserva(s).`,
                pdfOffline: 'Sem ligação ou rede lenta ao gerar o PDF. Tente novamente.',
                pdfErr: 'Não foi possível gerar o PDF neste momento.',
                generatingPdf: 'A gerar PDF...',
                exportPdf: 'Exportar PDF',
                staffNotice:
                  'Âmbito operacional (equipa): na exportação CSV/PDF os valores financeiros, métodos e referências de pagamento são omitidos automaticamente.',
                searchPlaceholder: 'Pesquisar turista ou serviço...',
                filterStatusAria: 'Filtrar reservas por estado',
                allStatuses: 'Todos os estados',
                filterFromAria: 'Data inicial do filtro de reservas',
                filterToAria: 'Data final do filtro de reservas',
                clear: 'Limpar',
              },
              en: {
                statusPrefix: 'Status',
                periodPrefix: 'Period',
                start: 'start',
                startCap: 'Start',
                today: 'today',
                current: 'Current',
                searchPrefix: 'Search',
                allRecordsNoFilter: 'All records (no active filters)',
                allRecords: 'All records',
                csvOk: (n: number) => `CSV exported with ${n} booking(s).`,
                csvErr: 'Could not export CSV file.',
                generating: 'Generating...',
                exportCsv: 'Export CSV',
                pdfOk: (n: number) => `PDF exported with ${n} booking(s).`,
                pdfOffline: 'No connection or slow network while generating PDF. Please try again.',
                pdfErr: 'Could not generate PDF right now.',
                generatingPdf: 'Generating PDF...',
                exportPdf: 'Export PDF',
                staffNotice:
                  'Operational scope (staff): financial amounts, payment methods, and receipt references are automatically omitted from CSV/PDF exports.',
                searchPlaceholder: 'Search tourist or service...',
                filterStatusAria: 'Filter bookings by status',
                allStatuses: 'All statuses',
                filterFromAria: 'Start date for bookings filter',
                filterToAria: 'End date for bookings filter',
                clear: 'Clear',
              },
              fr: {
                statusPrefix: 'Statut',
                periodPrefix: 'Période',
                start: 'début',
                startCap: 'Début',
                today: 'aujourd’hui',
                current: 'Actuel',
                searchPrefix: 'Recherche',
                allRecordsNoFilter: 'Tous les enregistrements (aucun filtre actif)',
                allRecords: 'Tous les enregistrements',
                csvOk: (n: number) => `CSV exporté avec ${n} réservation(s).`,
                csvErr: 'Impossible d’exporter le fichier CSV.',
                generating: 'Génération...',
                exportCsv: 'Exporter CSV',
                pdfOk: (n: number) => `PDF exporté avec ${n} réservation(s).`,
                pdfOffline: 'Aucune connexion ou réseau lent lors de la génération du PDF. Réessayez.',
                pdfErr: 'Impossible de générer le PDF pour le moment.',
                generatingPdf: 'Génération du PDF...',
                exportPdf: 'Exporter PDF',
                staffNotice:
                  'Périmètre opérationnel (équipe) : les montants financiers, moyens et références de paiement sont automatiquement omis de l’export CSV/PDF.',
                searchPlaceholder: 'Rechercher touriste ou service...',
                filterStatusAria: 'Filtrer les réservations par statut',
                allStatuses: 'Tous les statuts',
                filterFromAria: 'Date de début du filtre des réservations',
                filterToAria: 'Date de fin du filtre des réservations',
                clear: 'Effacer',
              },
            }[language];

            const buildBookingFilterSummary = () => {
              const parts: string[] = [];
              if (bkStatusFilter !== 'all')
                parts.push(`${bkCopy.statusPrefix}: ${getBookingStatusLabel(bkStatusFilter)}`);
              if (bkDateFrom || bkDateTo)
                parts.push(`${bkCopy.periodPrefix}: ${bkDateFrom || bkCopy.start} → ${bkDateTo || bkCopy.today}`);
              if (bkSearch.trim()) parts.push(`${bkCopy.searchPrefix}: "${bkSearch.trim()}"`);
              return parts.length > 0 ? parts.join(' · ') : bkCopy.allRecordsNoFilter;
            };

            const buildBookingExportRows = (): BookingExportRow[] =>
              filteredBookings.map((bk) => ({
                id: bk.id,
                createdDate: bk.createdDate || '',
                touristName: bk.touristName,
                touristCountry: bk.touristCountry || '',
                serviceName: bk.serviceName,
                checkInDate: bk.checkInDate || '',
                checkOutDate: bk.checkOutDate || '',
                status: bk.status,
                statusLabel: getBookingStatusLabel(bk.status),
                ...(isStaffMember
                  ? {}
                  : {
                      totalAoa: Number(bk.totalAoa) || 0,
                      paymentMethodLabel:
                        paymentOptions.find((p) => p.slug === bk.selectedPaymentMethod)?.label ||
                        bk.selectedPaymentMethod ||
                        '',
                      receiptReference: bk.receiptReference || '',
                    }),
              }));

            const hasActiveBkFilters =
              bkStatusFilter !== 'all' || Boolean(bkDateFrom) || Boolean(bkDateTo) || Boolean(bkSearch.trim());

            return (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0B2545]">
                    {t.entityPanel.bookingsTitle} ({filteredBookings.length}
                    {hasActiveBkFilters ? ` / ${bookings.length}` : ''})
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {t.entityPanel.bookingsPhaseNotice}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={bkExporting !== null || filteredBookings.length === 0}
                    onClick={() => {
                      setBkExportNotice(null);
                      setBkExporting('csv');
                      try {
                        const rows = buildBookingsCsvRows(buildBookingExportRows(), isStaffMember, language);
                        const fileName = `nhimy-${slugifyExportFileName(entityProfile.name)}-reservas-${new Date()
                          .toISOString()
                          .slice(0, 10)}.csv`;
                        downloadUtf8CsvWithBom(fileName, rows);
                        setBkExportNotice({
                          type: 'ok',
                          text: bkCopy.csvOk(filteredBookings.length),
                        });
                      } catch {
                        setBkExportNotice({
                          type: 'err',
                          text: bkCopy.csvErr,
                        });
                      } finally {
                        setBkExporting(null);
                      }
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-[#0B2545] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{bkExporting === 'csv' ? bkCopy.generating : bkCopy.exportCsv}</span>
                  </button>
                  <button
                    type="button"
                    disabled={bkExporting !== null || filteredBookings.length === 0}
                    onClick={async () => {
                      setBkExportNotice(null);
                      setBkExporting('pdf');
                      try {
                        const idToken = await authUser.getIdToken();
                        await downloadEntityPdfExport({
                          idToken,
                          exportType: 'bookings',
                          entityName: entityProfile.name,
                          periodLabel:
                            bkDateFrom || bkDateTo
                              ? `${bkDateFrom || bkCopy.startCap} → ${bkDateTo || bkCopy.current}`
                              : bkCopy.allRecords,
                          filterSummary: buildBookingFilterSummary(),
                          isStaffExport: isStaffMember,
                          bookings: buildBookingExportRows(),
                        });
                        setBkExportNotice({
                          type: 'ok',
                          text: bkCopy.pdfOk(filteredBookings.length),
                        });
                      } catch (err) {
                        setBkExportNotice({
                          type: 'err',
                          text: isOfflineOrWeakNetworkError(err)
                            ? bkCopy.pdfOffline
                            : bkCopy.pdfErr,
                        });
                      } finally {
                        setBkExporting(null);
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-orange-400" />
                    <span>{bkExporting === 'pdf' ? bkCopy.generatingPdf : bkCopy.exportPdf}</span>
                  </button>
                </div>
              </div>

              {isStaffMember && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-600">
                  {bkCopy.staffNotice}
                </div>
              )}

              {/* Compact filter bar directly linked to table and export */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={bkSearch}
                    onChange={(e) => setBkSearch(e.target.value)}
                    placeholder={bkCopy.searchPlaceholder}
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <select
                  value={bkStatusFilter}
                  onChange={(e) =>
                    setBkStatusFilter(
                      e.target.value as 'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled'
                    )
                  }
                  aria-label={bkCopy.filterStatusAria}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                >
                  <option value="all">{bkCopy.allStatuses}</option>
                  <option value="pending">{t.entityPanel.statusPending}</option>
                  <option value="confirmed">{t.entityPanel.statusConfirmed}</option>
                  <option value="completed">{t.ext.booking.statusCompleted}</option>
                  <option value="cancelled">{t.entityPanel.statusCancelled}</option>
                </select>
                <input
                  type="date"
                  value={bkDateFrom}
                  onChange={(e) => setBkDateFrom(e.target.value)}
                  aria-label={bkCopy.filterFromAria}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={bkDateTo}
                    onChange={(e) => setBkDateTo(e.target.value)}
                    aria-label={bkCopy.filterToAria}
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  />
                  {hasActiveBkFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setBkSearch('');
                        setBkStatusFilter('all');
                        setBkDateFrom('');
                        setBkDateTo('');
                      }}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-600 cursor-pointer shrink-0"
                    >
                      {bkCopy.clear}
                    </button>
                  )}
                </div>
              </div>

              {bkExportNotice && (
                <div
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                    bkExportNotice.type === 'err'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  <span>{bkExportNotice.text}</span>
                  <button
                    type="button"
                    onClick={() => setBkExportNotice(null)}
                    className="text-[11px] font-bold underline cursor-pointer shrink-0"
                  >
                    {t.common.close}
                  </button>
                </div>
              )}

              {bookingActionNotice && (
                <div
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                    bookingActionNotice.type === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  <span>{bookingActionNotice.text}</span>
                  <button
                    type="button"
                    onClick={() => setBookingActionNotice(null)}
                    className="text-[11px] font-bold underline shrink-0 cursor-pointer"
                  >
                    {t.common.close}
                  </button>
                </div>
              )}

              {filteredBookings.length === 0 ? (
                <div className="p-10 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
                  {bookings.length === 0
                    ? t.entityPanel.bookingsEmpty
                    : 'Nenhuma reserva corresponde aos filtros selecionados.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredBookings.map((bk) => (
                    <div
                      key={bk.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1 text-xs min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-[#0B2545]">
                            {formatAnonymizedName(bk.touristName, language)}
                          </h4>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                              bk.status === 'completed'
                                ? 'bg-blue-100 text-blue-800'
                                : bk.status === 'confirmed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : bk.status === 'cancelled'
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {bk.status === 'completed'
                              ? t.ext.booking.statusCompleted
                              : bk.status === 'confirmed'
                                ? t.entityPanel.statusConfirmed
                                : bk.status === 'cancelled'
                                  ? t.entityPanel.statusCancelled
                                  : t.entityPanel.statusPending}
                          </span>
                          {bk.selectedPaymentMethod && (
                            <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold text-[11px]">
                              {paymentOptions.find((p) => p.slug === bk.selectedPaymentMethod)?.label ||
                                bk.selectedPaymentMethod}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-700 font-semibold">{bk.serviceName}</p>
                        <p className="text-slate-500 tabular-nums">
                          {bk.checkInDate} → {bk.checkOutDate} ·{' '}
                          <strong>{bk.totalAoa.toLocaleString(numberLocale)} Kz</strong>
                        </p>
                        {(bk.receiptReference || bk.receiptUrl) && (
                          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-emerald-800">
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                            {bk.receiptReference && (
                              <span className="font-semibold">{bk.receiptReference}</span>
                            )}
                            {(() => {
                              const safeReceiptUrl = sanitizeExternalHttpUrl(bk.receiptUrl);
                              return safeReceiptUrl ? (
                                <a
                                  href={safeReceiptUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 underline font-bold"
                                >
                                  <span>URL</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : null;
                            })()}
                          </div>
                        )}
                      </div>

                      {bk.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={updatingBookingId === bk.id}
                            onClick={async () => {
                              setBookingActionNotice(null);
                              setUpdatingBookingId(bk.id);
                              try {
                                const res = await updateBookingStatus(bk.id, 'confirmed');
                                if (res.updated) notifySaved();
                              } catch (err) {
                                const msg = err instanceof Error ? err.message : '';
                                setBookingActionNotice({
                                  type: 'error',
                                  text:
                                    msg === 'BOOKING_OFFLINE_NETWORK'
                                      ? t.ext.booking.bookingOfflineError
                                      : msg === 'BOOKING_NETWORK_TIMEOUT'
                                        ? t.ext.booking.bookingTimeoutError
                                        : t.ext.booking.bookingGenericError,
                                });
                              } finally {
                                setUpdatingBookingId(null);
                              }
                            }}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t.entityPanel.confirmOneClickBtn}</span>
                          </button>
                          <button
                            type="button"
                            disabled={updatingBookingId === bk.id}
                            onClick={async () => {
                              setBookingActionNotice(null);
                              setUpdatingBookingId(bk.id);
                              try {
                                const res = await updateBookingStatus(bk.id, 'cancelled');
                                if (res.updated) notifySaved();
                              } catch (err) {
                                const msg = err instanceof Error ? err.message : '';
                                setBookingActionNotice({
                                  type: 'error',
                                  text:
                                    msg === 'BOOKING_OFFLINE_NETWORK'
                                      ? t.ext.booking.bookingOfflineError
                                      : msg === 'BOOKING_NETWORK_TIMEOUT'
                                        ? t.ext.booking.bookingTimeoutError
                                        : t.ext.booking.bookingGenericError,
                                });
                              } finally {
                                setUpdatingBookingId(null);
                              }
                            }}
                            className="px-3 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{t.entityPanel.cancelBookingBtn}</span>
                          </button>
                        </div>
                      )}

                      {bk.status === 'confirmed' && (
                        <button
                          type="button"
                          disabled={updatingBookingId === bk.id}
                          onClick={async () => {
                            setBookingActionNotice(null);
                            setUpdatingBookingId(bk.id);
                            try {
                              const res = await updateBookingStatus(bk.id, 'completed');
                              if (res.visitIncremented) {
                                notifySaved(t.ext.booking.completedVisitCountedNotice);
                              } else if (
                                res.warning === 'TOURIST_DOC_NOT_FOUND' ||
                                res.warning === 'INVALID_TOURIST_ID' ||
                                res.warning === 'LEGACY_BOOKING_NO_TOURIST_ID'
                              ) {
                                setBookingActionNotice({
                                  type: 'warning',
                                  text: t.ext.booking.completedWithoutTouristSyncNotice,
                                });
                              } else if (res.updated) {
                                notifySaved();
                              }
                            } catch (err) {
                              const msg = err instanceof Error ? err.message : '';
                              setBookingActionNotice({
                                type: 'error',
                                text:
                                  msg === 'BOOKING_OFFLINE_NETWORK'
                                    ? t.ext.booking.bookingOfflineError
                                    : msg === 'BOOKING_NETWORK_TIMEOUT'
                                      ? t.ext.booking.bookingTimeoutError
                                      : t.ext.booking.bookingGenericError,
                              });
                            } finally {
                              setUpdatingBookingId(null);
                            }
                          }}
                          className="px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{t.ext.booking.markCompletedBtn}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <LoadMoreBar
                loadedCount={bookings.length}
                hasMore={bookingsHasMore}
                loading={bookingsLoadingMore}
                onLoadMore={() => void loadMoreBookings()}
                itemLabel="reservas"
              />
            </div>
            );
          })()}

          {/* d) CALENDÁRIO (Disponibilidade & Preço por Dia/Quarto/Serviço) */}
          {activeTab === 'calendar' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B2545]">
                  {t.entityPanel.calendarTitle}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {t.entityPanel.calendarSubtitle}
                </p>
              </div>

              {entityProfile.category === 'saude' &&
                entityProfile.healthSubcategory === 'dentista' && (
                  <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-[#0B2545] flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-[#EA580C] shrink-0" />
                    <span>{t.ext.health.dentistPanelCalendarNote}</span>
                  </div>
                )}

              {calNotice && (
                <div
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                    calNotice.type === 'err'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {calNotice.type === 'err' ? (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>{calNotice.text}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setCalNotice(null)}
                    className="text-[11px] font-bold underline cursor-pointer shrink-0"
                  >
                    {t.common.close}
                  </button>
                </div>
              )}

              {/* Single-day editor */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setCalNotice(null);
                  setCalBusy(true);
                  try {
                    const selectedService = catalogItems.find((i) => i.id === calServiceId);
                    await saveCalendarSlot({
                      date: calDate,
                      serviceItemId: calServiceId,
                      serviceLabel: selectedService?.title || entityProfile.name,
                      status: calStatus,
                      priceAoa: Math.max(0, Number(calPriceAoa) || 0),
                      note: calNote,
                    });
                    setCalNote('');
                    setCalNotice({ type: 'ok', text: `Registo guardado para ${calDate}.` });
                    notifySaved();
                  } catch (err) {
                    setCalNotice({
                      type: 'err',
                      text: isOfflineOrWeakNetworkError(err)
                        ? 'Sem ligação ou rede lenta ao guardar o dia. Verifique a internet e tente novamente.'
                        : 'Não foi possível guardar a disponibilidade deste dia.',
                    });
                  } finally {
                    setCalBusy(false);
                  }
                }}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs items-end"
              >
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.entityPanel.selectDateLabel}
                  </label>
                  <input
                    type="date"
                    required
                    value={calDate}
                    onChange={(e) => setCalDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.entityPanel.selectServiceLabel}
                  </label>
                  <select
                    value={calServiceId}
                    onChange={(e) => setCalServiceId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="general">{entityProfile.name}</option>
                    {catalogItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.entityPanel.dayStatusLabel}
                  </label>
                  <select
                    value={calStatus}
                    onChange={(e) => setCalStatus(e.target.value as AvailabilityStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="available">{t.entityPage.statusAvailable}</option>
                    <option value="limited">{t.entityPage.statusLimited}</option>
                    <option value="occupied">Ocupado / Bloqueado</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.entityPanel.dayPriceLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={calPriceAoa}
                    onChange={(e) => setCalPriceAoa(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white tabular-nums"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block font-bold text-slate-700 mb-1">
                    Nota interna / condição (opcional)
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={calNote}
                    onChange={(e) => setCalNote(e.target.value)}
                    placeholder="Ex.: Manutenção, reserva direta, tarifa especial..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-1">
                  <button
                    type="submit"
                    disabled={calBusy}
                    className="w-full px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                  >
                    {calBusy ? 'A guardar...' : t.entityPanel.saveSlotBtn}
                  </button>
                </div>
              </form>

              {/* Fase C - Item 21: Batch edit by date range */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setCalNotice(null);
                  const check = expandDateRangeIso(batchStartDate, batchEndDate, MAX_PROMOTION_APPLY_DAYS);
                  if (check.error) {
                    setCalNotice({ type: 'err', text: check.error });
                    return;
                  }
                  setBatchBusy(true);
                  try {
                    const selectedService = catalogItems.find((i) => i.id === batchServiceId);
                    const parsedPrice = batchPriceAoa.trim() === '' ? null : Number(batchPriceAoa);
                    if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
                      setCalNotice({ type: 'err', text: 'Introduza um preço especial válido (≥ 0 Kz).' });
                      setBatchBusy(false);
                      return;
                    }
                    const res = await batchUpdateCalendarSlots({
                      startDate: batchStartDate,
                      endDate: batchEndDate,
                      serviceItemId: batchServiceId,
                      serviceLabel: selectedService?.title || entityProfile.name,
                      status: batchStatus,
                      priceAoa: parsedPrice,
                      note: batchNote,
                      skipOccupiedDates: batchSkipOccupied,
                    });
                    const msg = `Lote aplicado: ${res.updatedDays} dia(s) atualizado(s)${
                      res.skippedOccupiedDays > 0
                        ? ` (${res.skippedOccupiedDays} dia(s) ocupado(s) preservado(s)).`
                        : '.'
                    }`;
                    setCalNotice({ type: 'ok', text: msg });
                    notifySaved(msg);
                    setBatchNote('');
                  } catch (err) {
                    setCalNotice({
                      type: 'err',
                      text: isOfflineOrWeakNetworkError(err)
                        ? 'Sem ligação ou rede lenta ao aplicar o lote. Nenhuma alteração foi perdida — tente novamente.'
                        : err instanceof Error
                          ? err.message
                          : 'Não foi possível aplicar a edição em lote.',
                    });
                  } finally {
                    setBatchBusy(false);
                  }
                }}
                className="p-4 rounded-2xl bg-orange-50/40 border border-orange-200 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0B2545] flex items-center gap-1.5">
                      <CalendarRange className="w-4 h-4 text-[#EA580C]" />
                      <span>Edição em lote por intervalo de datas</span>
                    </h3>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Aplique estado, preço especial opcional ou nota de uma só vez (máx. {MAX_PROMOTION_APPLY_DAYS} dias por lote).
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-orange-200 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={batchSkipOccupied}
                      onChange={(e) => setBatchSkipOccupied(e.target.checked)}
                    />
                    <span>Preservar datas já &quot;Ocupado&quot;</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Data início *</label>
                    <input
                      type="date"
                      required
                      value={batchStartDate}
                      onChange={(e) => setBatchStartDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Data fim *</label>
                    <input
                      type="date"
                      required
                      value={batchEndDate}
                      onChange={(e) => setBatchEndDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Serviço / Item</label>
                    <select
                      value={batchServiceId}
                      onChange={(e) => setBatchServiceId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="general">{entityProfile.name}</option>
                      {catalogItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Estado</label>
                    <select
                      value={batchStatus}
                      onChange={(e) => setBatchStatus(e.target.value as AvailabilityStatus)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="available">{t.entityPage.statusAvailable}</option>
                      <option value="limited">{t.entityPage.statusLimited}</option>
                      <option value="occupied">Ocupado / Bloqueado</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Preço especial (Kz)</label>
                    <input
                      type="number"
                      min={0}
                      value={batchPriceAoa}
                      onChange={(e) => setBatchPriceAoa(e.target.value)}
                      placeholder="Manter atual"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    maxLength={160}
                    value={batchNote}
                    onChange={(e) => setBatchNote(e.target.value)}
                    placeholder="Nota opcional aplicada ao intervalo (ex.: Feriado nacional, manutenção, tarifa fim de semana)..."
                    className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                  <button
                    type="submit"
                    disabled={batchBusy}
                    className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] disabled:opacity-60 text-white font-bold cursor-pointer shrink-0"
                  >
                    {batchBusy ? 'A aplicar lote...' : 'Aplicar ao intervalo'}
                  </button>
                </div>
              </form>

              {/* Existing slots list with direct delete confirmation */}
              {sortedCalendarSlots.length === 0 ? (
                <div className="p-6 rounded-xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
                  Nenhuma regra ou bloqueio registado no calendário ainda.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {sortedCalendarSlots.map((slot) => (
                    <div
                      key={slot.id}
                      className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                        slot.status === 'available'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : slot.status === 'limited'
                            ? 'bg-amber-50 border-amber-200 text-amber-900'
                            : 'bg-red-50 border-red-200 text-red-900'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold block tabular-nums">{slot.date}</span>
                          <span className="text-[11px] opacity-80 block truncate">
                            {slot.serviceLabel}
                          </span>
                        </div>
                        <div className="text-right tabular-nums shrink-0">
                          <span className="font-extrabold block">
                            {slot.priceAoa.toLocaleString(numberLocale)} Kz
                          </span>
                          <span className="text-[10px] font-bold uppercase">
                            {slot.status === 'available'
                              ? t.entityPage.statusAvailable
                              : slot.status === 'limited'
                                ? t.entityPage.statusLimited
                                : language === 'en'
                                  ? 'Occupied / Blocked'
                                  : language === 'fr'
                                    ? 'Occupé / Bloqué'
                                    : 'Ocupado / Bloq.'}
                          </span>
                        </div>
                      </div>

                      {slot.note && (
                        <p className="text-[11px] opacity-90 bg-white/60 rounded-lg px-2 py-1 break-words">
                          {slot.note}
                        </p>
                      )}

                      {confirmDeleteSlotId === slot.id ? (
                        <div className="pt-1.5 border-t border-black/10 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-bold">
                            {language === 'en'
                              ? 'Delete this entry?'
                              : language === 'fr'
                                ? 'Supprimer cette entrée ?'
                                : 'Eliminar este registo?'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingSlotId === slot.id}
                              onClick={async () => {
                                setCalNotice(null);
                                setDeletingSlotId(slot.id);
                                try {
                                  await deleteCalendarSlot(slot.id);
                                  setConfirmDeleteSlotId(null);
                                  setCalNotice({
                                    type: 'ok',
                                    text:
                                      language === 'en'
                                        ? `Entry for ${slot.date} (${slot.serviceLabel}) deleted.`
                                        : language === 'fr'
                                          ? `Entrée du ${slot.date} (${slot.serviceLabel}) supprimée.`
                                          : `Registo de ${slot.date} (${slot.serviceLabel}) eliminado.`,
                                  });
                                } catch (err) {
                                  setCalNotice({
                                    type: 'err',
                                    text: isOfflineOrWeakNetworkError(err)
                                      ? language === 'en'
                                        ? 'No connection or slow network while deleting. Please try again.'
                                        : language === 'fr'
                                          ? 'Aucune connexion ou réseau lent lors de la suppression. Réessayez.'
                                          : 'Sem ligação ou rede lenta ao eliminar. Tente novamente.'
                                      : language === 'en'
                                        ? 'Could not delete this calendar entry.'
                                        : language === 'fr'
                                          ? 'Impossible de supprimer cette entrée du calendrier.'
                                          : 'Não foi possível eliminar este registo do calendário.',
                                  });
                                } finally {
                                  setDeletingSlotId(null);
                                }
                              }}
                              className="px-2 py-1 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-[10px] font-bold cursor-pointer"
                            >
                              {deletingSlotId === slot.id
                                ? language === 'en'
                                  ? 'Deleting...'
                                  : language === 'fr'
                                    ? 'Suppression...'
                                    : 'A eliminar...'
                                : language === 'en'
                                  ? 'Confirm'
                                  : language === 'fr'
                                    ? 'Confirmer'
                                    : 'Confirmar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlotId(null)}
                              className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                            >
                              {language === 'en' ? 'Cancel' : language === 'fr' ? 'Annuler' : 'Cancelar'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSlotId(slot.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/80 hover:bg-white border border-black/10 text-[10px] font-bold text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>
                              {language === 'en' ? 'Delete' : language === 'fr' ? 'Supprimer' : 'Eliminar'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <PromotionsSeasonalitySection
                onCalendarUpdated={(msg) => notifySaved(msg)}
              />
            </div>
          )}

          {/* e) AVALIAÇÕES (Ver, Responder, Filtrar & Exportar CSV/PDF) */}
          {activeTab === 'reviews' && (() => {
            const hasActiveRevFilters =
              revRatingFilter !== 'all' || revReplyFilter !== 'all' || Boolean(revSearch.trim());

            const revCopy = {
              pt: {
                ratingPrefix: 'Classificação',
                repliedOnly: 'Apenas respondidas',
                unrepliedOnly: 'Sem resposta',
                searchPrefix: 'Pesquisa',
                allReviewsNoFilter: 'Todas as avaliações (sem filtros ativos)',
                verifiedReviewsLabel: 'Avaliações verificadas',
                csvOk: (n: number) => `CSV exportado com ${n} avaliação(ões).`,
                csvErr: 'Não foi possível exportar o ficheiro CSV.',
                generating: 'A gerar...',
                exportCsv: 'Exportar CSV',
                pdfOk: (n: number) => `PDF exportado com ${n} avaliação(ões).`,
                pdfOffline: 'Sem ligação ou rede lenta ao gerar o PDF. Tente novamente.',
                pdfErr: 'Não foi possível gerar o PDF neste momento.',
                generatingPdf: 'A gerar PDF...',
                exportPdf: 'Exportar PDF',
                searchPlaceholder: 'Pesquisar turista ou comentário...',
                filterRatingAria: 'Filtrar avaliações por nota',
                allRatings: 'Todas as notas',
                stars5: '5 estrelas',
                stars4: '4+ estrelas',
                stars3: '3+ estrelas',
                starsLow: 'Atenção (≤ 2.5)',
                filterReplyAria: 'Filtrar avaliações por resposta',
                allReplies: 'Todas (com/sem resposta)',
                replied: 'Respondidas',
                unreplied: 'Sem resposta',
                clear: 'Limpar',
              },
              en: {
                ratingPrefix: 'Rating',
                repliedOnly: 'Replied only',
                unrepliedOnly: 'No reply',
                searchPrefix: 'Search',
                allReviewsNoFilter: 'All reviews (no active filters)',
                verifiedReviewsLabel: 'Verified reviews',
                csvOk: (n: number) => `CSV exported with ${n} review(s).`,
                csvErr: 'Could not export CSV file.',
                generating: 'Generating...',
                exportCsv: 'Export CSV',
                pdfOk: (n: number) => `PDF exported with ${n} review(s).`,
                pdfOffline: 'No connection or slow network while generating PDF. Please try again.',
                pdfErr: 'Could not generate PDF right now.',
                generatingPdf: 'Generating PDF...',
                exportPdf: 'Export PDF',
                searchPlaceholder: 'Search tourist or comment...',
                filterRatingAria: 'Filter reviews by rating',
                allRatings: 'All ratings',
                stars5: '5 stars',
                stars4: '4+ stars',
                stars3: '3+ stars',
                starsLow: 'Attention (≤ 2.5)',
                filterReplyAria: 'Filter reviews by reply status',
                allReplies: 'All (replied/unreplied)',
                replied: 'Replied',
                unreplied: 'No reply',
                clear: 'Clear',
              },
              fr: {
                ratingPrefix: 'Note',
                repliedOnly: 'Réponses uniquement',
                unrepliedOnly: 'Sans réponse',
                searchPrefix: 'Recherche',
                allReviewsNoFilter: 'Tous les avis (aucun filtre actif)',
                verifiedReviewsLabel: 'Avis vérifiés',
                csvOk: (n: number) => `CSV exporté avec ${n} avis.`,
                csvErr: 'Impossible d’exporter le fichier CSV.',
                generating: 'Génération...',
                exportCsv: 'Exporter CSV',
                pdfOk: (n: number) => `PDF exporté avec ${n} avis.`,
                pdfOffline: 'Aucune connexion ou réseau lent lors de la génération du PDF. Réessayez.',
                pdfErr: 'Impossible de générer le PDF pour le moment.',
                generatingPdf: 'Génération du PDF...',
                exportPdf: 'Exporter PDF',
                searchPlaceholder: 'Rechercher touriste ou commentaire...',
                filterRatingAria: 'Filtrer les avis par note',
                allRatings: 'Toutes les notes',
                stars5: '5 étoiles',
                stars4: '4+ étoiles',
                stars3: '3+ étoiles',
                starsLow: 'Attention (≤ 2.5)',
                filterReplyAria: 'Filtrer les avis par réponse',
                allReplies: 'Tous (avec/sans réponse)',
                replied: 'Répondus',
                unreplied: 'Sans réponse',
                clear: 'Effacer',
              },
            }[language];

            const buildReviewFilterSummary = () => {
              const parts: string[] = [];
              if (revRatingFilter !== 'all') parts.push(`${revCopy.ratingPrefix}: ${revRatingFilter}`);
              if (revReplyFilter !== 'all')
                parts.push(revReplyFilter === 'replied' ? revCopy.repliedOnly : revCopy.unrepliedOnly);
              if (revSearch.trim()) parts.push(`${revCopy.searchPrefix}: "${revSearch.trim()}"`);
              return parts.length > 0 ? parts.join(' · ') : revCopy.allReviewsNoFilter;
            };

            const buildReviewExportRows = (): ReviewExportRow[] =>
              filteredReviews.map((rev) => ({
                id: rev.id,
                stayDate: rev.stayDate || '',
                touristName: rev.touristName,
                serviceName: rev.serviceName || '',
                rating: rev.rating,
                cleanliness: rev.criteriaRatings?.cleanliness,
                service: rev.criteriaRatings?.service,
                location: rev.criteriaRatings?.location,
                value: rev.criteriaRatings?.value,
                comment: rev.comment,
                replyText: rev.replyText || '',
                repliedAt: rev.repliedAt || '',
              }));

            return (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg font-extrabold text-[#0B2545]">
                    {t.entityPage.reviewsTitle} ({filteredReviews.length}
                    {hasActiveRevFilters ? ` / ${reviews.length}` : ''})
                  </h2>
                  {filteredReviews.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-extrabold text-[#0B2545] tabular-nums">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span>
                        {(
                          filteredReviews.reduce((sum, r) => sum + r.rating, 0) /
                          filteredReviews.length
                        ).toFixed(1)}{' '}
                        / 5
                      </span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={revExporting !== null || filteredReviews.length === 0}
                    onClick={() => {
                      setRevExportNotice(null);
                      setRevExporting('csv');
                      try {
                        const rows = buildReviewsCsvRows(buildReviewExportRows(), language);
                        const fileName = `nhimy-${slugifyExportFileName(entityProfile.name)}-avaliacoes-${new Date()
                          .toISOString()
                          .slice(0, 10)}.csv`;
                        downloadUtf8CsvWithBom(fileName, rows);
                        setRevExportNotice({
                          type: 'ok',
                          text: revCopy.csvOk(filteredReviews.length),
                        });
                      } catch {
                        setRevExportNotice({
                          type: 'err',
                          text: revCopy.csvErr,
                        });
                      } finally {
                        setRevExporting(null);
                      }
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-[#0B2545] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{revExporting === 'csv' ? revCopy.generating : revCopy.exportCsv}</span>
                  </button>
                  <button
                    type="button"
                    disabled={revExporting !== null || filteredReviews.length === 0}
                    onClick={async () => {
                      setRevExportNotice(null);
                      setRevExporting('pdf');
                      try {
                        const idToken = await authUser.getIdToken();
                        await downloadEntityPdfExport({
                          idToken,
                          exportType: 'reviews',
                          entityName: entityProfile.name,
                          periodLabel: revCopy.verifiedReviewsLabel,
                          filterSummary: buildReviewFilterSummary(),
                          isStaffExport: isStaffMember,
                          reviews: buildReviewExportRows(),
                        });
                        setRevExportNotice({
                          type: 'ok',
                          text: revCopy.pdfOk(filteredReviews.length),
                        });
                      } catch (err) {
                        setRevExportNotice({
                          type: 'err',
                          text: isOfflineOrWeakNetworkError(err)
                            ? revCopy.pdfOffline
                            : revCopy.pdfErr,
                        });
                      } finally {
                        setRevExporting(null);
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-orange-400" />
                    <span>{revExporting === 'pdf' ? revCopy.generatingPdf : revCopy.exportPdf}</span>
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={revSearch}
                    onChange={(e) => setRevSearch(e.target.value)}
                    placeholder={revCopy.searchPlaceholder}
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <select
                  value={revRatingFilter}
                  onChange={(e) =>
                    setRevRatingFilter(e.target.value as 'all' | '5' | '4plus' | '3plus' | 'low')
                  }
                  aria-label={revCopy.filterRatingAria}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                >
                  <option value="all">{revCopy.allRatings}</option>
                  <option value="5">{revCopy.stars5}</option>
                  <option value="4plus">{revCopy.stars4}</option>
                  <option value="3plus">{revCopy.stars3}</option>
                  <option value="low">{revCopy.starsLow}</option>
                </select>
                <div className="flex items-center gap-2">
                  <select
                    value={revReplyFilter}
                    onChange={(e) =>
                      setRevReplyFilter(e.target.value as 'all' | 'replied' | 'unreplied')
                    }
                    aria-label={revCopy.filterReplyAria}
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="all">{revCopy.allReplies}</option>
                    <option value="replied">{revCopy.replied}</option>
                    <option value="unreplied">{revCopy.unreplied}</option>
                  </select>
                  {hasActiveRevFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setRevSearch('');
                        setRevRatingFilter('all');
                        setRevReplyFilter('all');
                      }}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-600 cursor-pointer shrink-0"
                    >
                      {revCopy.clear}
                    </button>
                  )}
                </div>
              </div>

              {revExportNotice && (
                <div
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                    revExportNotice.type === 'err'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  <span>{revExportNotice.text}</span>
                  <button
                    type="button"
                    onClick={() => setRevExportNotice(null)}
                    className="text-[11px] font-bold underline cursor-pointer shrink-0"
                  >
                    {t.common.close}
                  </button>
                </div>
              )}

              {filteredReviews.length === 0 ? (
                <div className="p-10 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
                  {reviews.length === 0
                    ? t.entityPanel.reviewsEmptyPanel
                    : 'Nenhuma avaliação corresponde aos filtros selecionados.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <strong className="text-sm text-[#0B2545]">
                            {formatAnonymizedName(rev.touristName, language)}
                          </strong>
                          {rev.serviceName && (
                            <span className="ml-2 text-slate-500 font-semibold">
                              · {rev.serviceName}
                            </span>
                          )}
                        </div>
                        <span className="flex items-center gap-1 font-bold text-amber-600 tabular-nums">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                          {rev.rating.toFixed(1)}
                        </span>
                      </div>

                      {rev.criteriaRatings && (
                        <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600">
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 tabular-nums">
                            {t.ext.reviews.criteriaCleanliness}: {rev.criteriaRatings.cleanliness}/5
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 tabular-nums">
                            {t.ext.reviews.criteriaService}: {rev.criteriaRatings.service}/5
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 tabular-nums">
                            {t.ext.reviews.criteriaLocation}: {rev.criteriaRatings.location}/5
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 tabular-nums">
                            {t.ext.reviews.criteriaValue}: {rev.criteriaRatings.value}/5
                          </span>
                        </div>
                      )}

                      <p className="text-slate-700 leading-relaxed break-words">
                        <AutoTranslatedText text={rev.comment} showOriginalToggle />
                      </p>

                      {rev.replyText ? (
                        <div className="p-3 rounded-xl bg-white border border-slate-200">
                          <span className="text-[10px] font-bold text-emerald-700 block mb-1">
                            {t.entityPanel.repliedBadge} {rev.repliedAt}
                          </span>
                          <p className="text-slate-700 break-words">
                            <AutoTranslatedText text={rev.replyText} showOriginalToggle />
                          </p>
                        </div>
                      ) : isStaffMember ? (
                        <p className="text-[11px] font-semibold text-slate-500">
                          Apenas leitura para contas de equipa. A resposta pública é exclusiva do proprietário.
                        </p>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={replyDrafts[rev.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts({ ...replyDrafts, [rev.id]: e.target.value })
                            }
                            placeholder={t.entityPanel.replyPlaceholder}
                            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white"
                          />
                          <button
                            onClick={async () => {
                              const draft = replyDrafts[rev.id];
                              if (!draft?.trim()) return;
                              await replyToReview(rev.id, draft);
                              notifySaved();
                            }}
                            className="px-4 py-2 rounded-xl bg-[#0B2545] text-white font-bold cursor-pointer"
                          >
                            {t.entityPanel.sendReplyBtn}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <LoadMoreBar
                loadedCount={reviews.length}
                hasMore={reviewsHasMore}
                loading={reviewsLoadingMore}
                onLoadMore={() => void loadMoreReviews()}
                itemLabel="avaliações"
              />
            </div>
            );
          })()}

          {/* f) A MINHA LOCALIZAÇÃO / GPS (Forma B Pino Arrastável + Forma C Endereço) */}
          {effectiveTab === 'gps' && !isStaffMember && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0B2545]">
                    {t.entityPanel.gpsTitle}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">{t.entityPanel.gpsSubtitle}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                    !isValidAngolaCoordinates(entityProfile.latitude, entityProfile.longitude)
                      ? 'bg-rose-100 text-rose-800'
                      : entityProfile.gpsConfirmedByAdmin
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {!isValidAngolaCoordinates(entityProfile.latitude, entityProfile.longitude)
                    ? t.ext.entityPanel.gpsStatusPending
                    : entityProfile.gpsConfirmedByAdmin
                      ? t.ext.entityPanel.gpsStatusConfirmed
                      : t.ext.entityPanel.gpsStatusAwaitingAdmin}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-[#0B2545]">
                {t.entityPanel.gpsPhaseNotice}
              </div>

              {geoError && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  {geoError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleUseDeviceGps}
                  disabled={geoBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>{t.ext.entityPanel.useCurrentGpsBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleGeocodeEntityAddress()}
                  disabled={geoBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133A6A] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>{t.ext.entityPanel.geocodeAddressBtn}</span>
                </button>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-700 mb-2">
                  {t.entityPanel.dragPinHint} {t.ext.entityPanel.methodBHint}
                </p>
                <NhimyGoogleMap
                  center={{
                    lat: isValidAngolaCoordinates(gpsLat, gpsLng)
                      ? gpsLat
                      : provinceObj.centerCoordinates.latitude,
                    lng: isValidAngolaCoordinates(gpsLat, gpsLng)
                      ? gpsLng
                      : provinceObj.centerCoordinates.longitude,
                  }}
                  zoom={14}
                  heightStyle="280px"
                  provinceName={provinceObj.name}
                  draggablePin={{
                    lat: isValidAngolaCoordinates(gpsLat, gpsLng)
                      ? gpsLat
                      : provinceObj.centerCoordinates.latitude,
                    lng: isValidAngolaCoordinates(gpsLat, gpsLng)
                      ? gpsLng
                      : provinceObj.centerCoordinates.longitude,
                    label: entityProfile.name,
                    onChange: (la, ln) => {
                      setGpsLat(la);
                      setGpsLng(ln);
                      setGpsDraftMethod('painel');
                    },
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={gpsLat}
                    onChange={(e) => setGpsLat(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={gpsLng}
                    onChange={(e) => setGpsLng(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.entityPanel.primaryProvinceLabel}
                  </label>
                  <select
                    value={primaryProvId}
                    onChange={(e) => setPrimaryProvId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    {ANGOLA_PROVINCES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.entityPanel.municipalityLabel}
                  </label>
                  <input
                    type="text"
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.entityPanel.referencePointLabel}
                  </label>
                  <input
                    type="text"
                    value={referencePoint}
                    onChange={(e) => setReferencePoint(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <label className="block font-bold text-slate-700">
                    {t.entityPanel.entrancePhotoUrlLabel}
                  </label>
                  <input
                    type="url"
                    value={entrancePhotoUrl}
                    onChange={(e) => setEntrancePhotoUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                  <EntityMediaUploader
                    kind="image"
                    entityId={entityProfile.id}
                    ownerUid={entityProfile.ownerUid}
                    slot="cover"
                    compact
                    onUploaded={async (downloadUrl) => {
                      const prev = entityProfile.entrancePhotoUrl || '';
                      setEntrancePhotoUrl(downloadUrl);
                      await updateEntityProfile({ entrancePhotoUrl: downloadUrl });
                      if (prev && prev !== downloadUrl) {
                        void deleteEntityStorageFileIfOwned(prev, entityProfile.id);
                      }
                      notifySaved();
                    }}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-2">
                    {t.entityPanel.otherProvincesLabel}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ANGOLA_PROVINCES.filter((p) => p.id !== primaryProvId).map((p) => {
                      const active = otherProvinces.includes(p.name);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setOtherProvinces(
                              active
                                ? otherProvinces.filter((x) => x !== p.name)
                                : [...otherProvinces, p.name]
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            active
                              ? 'bg-[#0B2545] text-white border-[#0B2545]'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                onClick={async () => {
                  const coordsValid = isValidAngolaCoordinates(gpsLat, gpsLng);
                  const cleanDoorPhoto = entrancePhotoUrl.trim();
                  const hasValidDoorPhoto =
                    cleanDoorPhoto.length >= 5 && /^(https?:\/\/|\/)/i.test(cleanDoorPhoto);
                  const coordsChanged =
                    Math.abs(gpsLat - (entityProfile.latitude || 0)) > 0.00001 ||
                    Math.abs(gpsLng - (entityProfile.longitude || 0)) > 0.00001;
                  const methodChanged = gpsDraftMethod !== entityProfile.gpsMethod;
                  const needsAdminConfirm =
                    coordsChanged || methodChanged || !entityProfile.gpsConfirmedByAdmin;

                  await updateEntityProfile({
                    latitude: coordsValid ? gpsLat : 0,
                    longitude: coordsValid ? gpsLng : 0,
                    gpsMethod: gpsDraftMethod,
                    hasValidGps: coordsValid,
                    gpsConfirmedByAdmin: needsAdminConfirm
                      ? false
                      : Boolean(entityProfile.gpsConfirmedByAdmin),
                    ...(needsAdminConfirm ? { verificationStage: 'pending_visit' as const } : {}),
                    primaryProvinceId: primaryProvId,
                    otherProvinces: otherProvinces.slice(0, 21),
                    municipality: municipality.trim(),
                    referencePoint: referencePoint.trim(),
                    entrancePhotoUrl: cleanDoorPhoto,
                  });

                  if (!hasValidDoorPhoto) {
                    setGeoError(translateError('MISSING_DOOR_PHOTO'));
                  } else if (needsAdminConfirm) {
                    setGeoError(translateError('GPS_ADMIN_CONFIRMATION_REQUIRED'));
                  } else {
                    setGeoError(null);
                  }
                  notifySaved();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold cursor-pointer"
              >
                {t.entityPanel.saveLocationBtn}
              </button>
            </div>
          )}

          {/* h) OS MEUS MÉTODOS DE PAGAMENTO (Apenas Informativo) */}
          {effectiveTab === 'payments' && !isStaffMember && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B2545]">
                  {t.entityPanel.paymentsTitle}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {t.entityPanel.paymentsSubtitle}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 space-y-1">
                <span className="inline-block px-2 py-0.5 rounded bg-amber-200/80 text-amber-950 font-extrabold text-[10px] uppercase">
                  {t.ext.payments.zeroBankCollectionBadge}
                </span>
                <p>{t.entityPanel.paymentsNoProcessNotice}</p>
              </div>

              {paymentError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-800">
                  {paymentError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {paymentOptions.map((opt) => {
                  const active = selectedPayments.includes(opt.slug);
                  return (
                    <button
                      key={opt.slug}
                      type="button"
                      onClick={() =>
                        setSelectedPayments(
                          active
                            ? selectedPayments.filter((s) => s !== opt.slug)
                            : [...selectedPayments, opt.slug]
                        )
                      }
                      className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer ${
                        active
                          ? 'bg-orange-50 border-[#EA580C] text-[#0B2545]'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <CheckCircle2
                        className={`w-4 h-4 ${active ? 'text-[#EA580C]' : 'text-slate-300'}`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="text-xs">
                <label className="block font-bold text-slate-700 mb-1.5">
                  {t.entityPanel.paymentInstructionsLabel}
                </label>
                <p className="text-[11px] text-slate-500 mb-1.5">
                  {t.ext.payments.instructionsSecurityHint}
                </p>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={paymentInstructions}
                  onChange={(e) => {
                    setPaymentError(null);
                    setPaymentInstructions(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <button
                onClick={async () => {
                  if (selectedPayments.length === 0) {
                    setPaymentError(t.errors.entityPaymentMethodMinOne);
                    return;
                  }
                  if (/\d[\d\s-]{10,}\d/.test(paymentInstructions)) {
                    setPaymentError(t.ext.payments.cardWarningBlocked);
                    return;
                  }
                  setPaymentError(null);
                  await updateEntityProfile({
                    paymentMethods: selectedPayments,
                    paymentInstructions: paymentInstructions.trim(),
                  });
                  notifySaved();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold cursor-pointer"
              >
                {t.entityPanel.savePaymentsBtn}
              </button>
            </div>
          )}

          {/* g) A MINHA CONTA (E-mail, Alterar Password & Equipa) */}
          {effectiveTab === 'account' && !isStaffMember && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-6">
              <h2 className="text-lg font-extrabold text-[#0B2545]">
                {t.entityPanel.accountTitle}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 font-bold block mb-1">
                    {t.entityPanel.accountEmailReadonly}
                  </span>
                  <strong className="text-sm text-[#0B2545]">{authUser.email}</strong>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 font-bold block mb-1">
                    {t.entityPanel.accountRoleReadonly}
                  </span>
                  <strong className="text-sm text-emerald-700 uppercase">
                    {userAccount.role}
                  </strong>
                </div>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setPasswordStatus(null);
                  try {
                    await changeOwnPassword(currentPassword, newPassword);
                    await clearMustChangePassword();
                    setCurrentPassword('');
                    setNewPassword('');
                    setPasswordStatus({
                      type: 'ok',
                      msg: t.entityPanel.passwordUpdatedMsg,
                    });
                  } catch (err) {
                    setPasswordStatus({
                      type: 'err',
                      msg: translateError(err),
                    });
                  }
                }}
                className="pt-4 border-t border-slate-100 space-y-4 max-w-md text-xs"
              >
                <h3 className="text-sm font-extrabold text-[#0B2545]">
                  {t.entityPanel.changePasswordTitle}
                </h3>

                {passwordStatus && (
                  <div
                    className={`p-3 rounded-xl border font-semibold ${
                      passwordStatus.type === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-700'
                    }`}
                  >
                    {passwordStatus.msg}
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.entityPanel.currentPasswordLabel}
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.entityPanel.newPasswordLabel}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer"
                >
                  {t.entityPanel.updatePasswordBtn}
                </button>
              </form>

              <EntityStaffManager />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
