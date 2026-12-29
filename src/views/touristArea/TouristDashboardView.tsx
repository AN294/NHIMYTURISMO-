import React, { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { useTranslation, useTranslateError } from '../../i18n';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import { useGps } from '../../contexts/GpsContext';
import { db } from '../../lib/firebase';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { Language, SosAlertDoc, TouristNationalitySlug, TouristTravelCompanion, TouristTravelerTypeSlug } from '../../types';
import { TouristLoginView } from './TouristLoginView';
import { TouristJourneyWizard } from './TouristJourneyWizard';
import { GpsPermissionBar } from '../../components/gps/GpsPermissionBar';
import { OfflinePacksManager } from '../../components/gps/OfflinePacksManager';
import { PWAInstallButton } from '../../components/gps/PWAInstallButton';
import { ChatConversationWorkspace } from '../../components/chat/ChatConversationWorkspace';
import { CriteriaReviewComposer } from '../../components/reviews/CriteriaReviewComposer';
import { AutoTranslatedText } from '../../components/common/AutoTranslatedText';
import { TouristProfileIncompleteBanner } from '../../components/tourist/TouristProfileIncompleteBanner';
import { TouristProfileCompletionForm } from '../../components/tourist/TouristProfileCompletionForm';
import { DeleteAccountModal } from '../../components/tourist/DeleteAccountModal';
import { compressAvatarImage, getMissingTouristProfileFields } from '../../lib/chatService';
import {
  getNationalityLabel,
  getNightsStayedLabel,
  inferNationalitySuggestionFromCountry,
  resolveLegacyCountryFromNationality,
  TOURIST_NATIONALITY_OPTIONS,
  TRAVEL_COMPANION_OPTIONS,
  TRAVELER_TYPE_OPTIONS,
} from '../../lib/touristProfile';
import {
  AlertTriangle,
  Bookmark,
  CalendarCheck,
  Camera,
  CheckCircle2,
  Compass,
  EyeOff,
  FileText,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Star,
  Trash2,
  User,
} from 'lucide-react';

type TouristTab =
  | 'profile'
  | 'journey'
  | 'bookings'
  | 'conversations'
  | 'favorites'
  | 'reviews'
  | 'account';

interface TouristDashboardViewProps {
  onBackToHome: () => void;
  onOpenEntity: (entityId: string) => void;
  onOpenSos: () => void;
}

export const TouristDashboardView: React.FC<TouristDashboardViewProps> = ({
  onBackToHome,
  onOpenEntity,
  onOpenSos,
}) => {
  const { t, language } = useTranslation();
  const translateError = useTranslateError();
  const numberLocale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';
  const {
    authUser,
    authReady,
    userAccount,
    touristProfile,
    bookings,
    conversations,
    totalUnreadMessages,
    favorites,
    reviews,
    roleMismatchError,
    logout,
    updateTouristProfile,
    toggleFavorite,
    isFavorite,
    cancelPendingBooking,
    attachReceiptToBooking,
    changeOwnPassword,
    anonymizeAndDeleteOwnAccount,
  } = useTouristAuth();

  const {
    gpsSharingActive,
    touristLocation,
    publicMapEntities,
    requestLiveGps,
    disableGpsSharing,
  } = useGps();

  const [activeTab, setActiveTab] = useState<TouristTab>('profile');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [mySosAlerts, setMySosAlerts] = useState<SosAlertDoc[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [statsConsentSaving, setStatsConsentSaving] = useState(false);

  useEffect(() => {
    if (!authUser || !authUser.emailVerified) {
      setMySosAlerts([]);
      return;
    }
    const q = query(collection(db, 'sosAlerts'), where('senderUid', '==', authUser.uid), limit(40));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMySosAlerts(
          snap.docs.map((d) => ({ ...(d.data() as Omit<SosAlertDoc, 'id'>), id: d.id }))
        );
      },
      () => {}
    );
    return () => unsub();
  }, [authUser]);

  // Profile form drafts (synced when entering or toggling)
  const [fullNameDraft, setFullNameDraft] = useState(touristProfile?.fullName || '');
  const [photoUrlDraft, setPhotoUrlDraft] = useState(touristProfile?.photoUrl || '');
  const [nationalityDraft, setNationalityDraft] = useState<TouristNationalitySlug | ''>(
    touristProfile?.nationality || ''
  );
  const [nationalityOtherDraft, setNationalityOtherDraft] = useState(
    touristProfile?.nationalityOther || ''
  );
  const [originProvinceDraft, setOriginProvinceDraft] = useState(
    touristProfile?.originProvince || ''
  );
  const [originCountryDraft, setOriginCountryDraft] = useState(
    touristProfile?.originCountry || ''
  );
  const [travelerTypeDraft, setTravelerTypeDraft] = useState<TouristTravelerTypeSlug[]>(
    touristProfile?.travelerType || []
  );
  const [travelCompanionDraft, setTravelCompanionDraft] = useState<TouristTravelCompanion | ''>(
    touristProfile?.travelCompanion || ''
  );
  const [langDraft, setLangDraft] = useState<Language>(
    touristProfile?.preferredLanguage || 'pt'
  );
  const [profileFormError, setProfileFormError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  // Receipt attachment drafts per booking
  const [receiptRefs, setReceiptRefs] = useState<Record<string, string>>({});
  const [receiptUrls, setReceiptUrls] = useState<Record<string, string>>({});
  const [receiptErrors, setReceiptErrors] = useState<Record<string, string | null>>({});

  // Review form state (completed unreviewed bookings only)
  const completedBookings = bookings.filter(
    (b) => b.status === 'completed' && !reviews.some((r) => r.bookingId === b.id)
  );

  // Account password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{
    type: 'ok' | 'err';
    msg: string;
  } | null>(null);

  if (
    !authReady ||
    !authUser ||
    !authUser.emailVerified ||
    roleMismatchError ||
    userAccount?.role !== 'tourist' ||
    !touristProfile
  ) {
    return <TouristLoginView onBackToHome={onBackToHome} />;
  }

  const notifySaved = (msg?: string) => {
    setSavedNotice(msg || t.touristArea.profileSavedMsg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const syncProfileDrafts = () => {
    setFullNameDraft(touristProfile.fullName);
    setPhotoUrlDraft(touristProfile.photoUrl);
    setLangDraft(touristProfile.preferredLanguage);
    setProfileFormError(null);
    if (touristProfile.nationality) {
      setNationalityDraft(touristProfile.nationality);
      setNationalityOtherDraft(touristProfile.nationalityOther || '');
      setOriginProvinceDraft(touristProfile.originProvince || '');
      setOriginCountryDraft(touristProfile.originCountry || '');
    } else {
      const inferred = inferNationalitySuggestionFromCountry(touristProfile.country);
      setNationalityDraft(inferred.nationality);
      setNationalityOtherDraft(inferred.nationalityOther);
      setOriginProvinceDraft('');
      setOriginCountryDraft(
        inferred.nationality && inferred.nationality !== 'angola'
          ? resolveLegacyCountryFromNationality(inferred.nationality, inferred.nationalityOther)
          : ''
      );
    }
    setTravelerTypeDraft(touristProfile.travelerType || []);
    setTravelCompanionDraft(touristProfile.travelCompanion || '');
  };

  const missingProfileFields = getMissingTouristProfileFields(touristProfile);
  const displayNationality = touristProfile.nationality
    ? getNationalityLabel(touristProfile.nationality, language, touristProfile.nationalityOther)
    : touristProfile.country;

  const navItems: {
    id: TouristTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'profile', label: t.touristArea.tabProfile, icon: User },
    { id: 'journey', label: t.touristArea.tabJourney, icon: Compass },
    { id: 'bookings', label: t.touristArea.tabBookings, icon: CalendarCheck },
    { id: 'conversations', label: t.touristArea.tabConversations, icon: MessageSquare },
    { id: 'favorites', label: t.touristArea.tabFavorites, icon: Heart },
    { id: 'reviews', label: t.touristArea.tabReviews, icon: Star },
    { id: 'account', label: t.touristArea.tabAccount, icon: KeyRound },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-20 pb-16">
      {/* Top Bar */}
      <div className="bg-gradient-to-b from-[#0B2545] to-[#0E2E54] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.08] border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
              {touristProfile.photoUrl ? (
                <img
                  src={touristProfile.photoUrl}
                  alt={touristProfile.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-6 h-6 text-[#EA580C]" />
              )}
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-orange-300 block">
                {t.touristArea.areaBadge}
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-[-0.02em] leading-tight truncate">
                {touristProfile.fullName}
              </h1>
              <p className="text-xs text-slate-300 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                <span>{displayNationality}</span>
                <span className="text-white/30" aria-hidden="true">·</span>
                <span className="font-mono text-[11px]">{touristProfile.preferredLanguage.toUpperCase()}</span>
                <span className="text-white/30" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{touristProfile.visitsCount}</span>{' '}
                <span>{t.touristArea.visitsCountLabel}</span>
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-semibold border border-white/15 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{t.entityPanel.logoutBtn}</span>
          </button>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-xs p-2.5 lg:sticky lg:top-24 overflow-x-auto">
          <nav className="flex lg:flex-col gap-1 min-w-max lg:min-w-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === 'profile') syncProfileDrafts();
                    setActiveTab(item.id);
                  }}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#0B2545] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#EA580C]' : 'text-slate-400'}`} />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.id === 'conversations' && totalUnreadMessages > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums">
                      {totalUnreadMessages}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {missingProfileFields.length > 0 && (
            <TouristProfileIncompleteBanner
              missingFields={missingProfileFields}
              onCompleteClick={() => {
                syncProfileDrafts();
                setActiveTab('profile');
              }}
            />
          )}

          {savedNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          {/* =========================================
              TAB 1: PERFIL DO TURISTA, GPS TOGGLE & ESCUDO DE PRIVACIDADE
          ========================================= */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Tourist Privacy Shield */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-lg font-extrabold text-[#0B2545]">
                      {t.touristArea.privacyTitle}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">{t.touristArea.privacyRuleSummary}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                    <span className="font-bold text-emerald-900 block">
                      {t.touristArea.privacyVisibleToEntityLabel}
                    </span>
                    <p className="font-semibold text-[#0B2545]">
                      1. {touristProfile.fullName} · 2.{' '}
                      {touristProfile.photoUrl
                        ? t.ext.touristArea.photoPresentShort
                        : t.ext.touristArea.photoMissingShort}{' '}
                      · 3. {displayNationality} · 4.{' '}
                      {touristProfile.preferredLanguage.toUpperCase()} · 5.{' '}
                      <span className="tabular-nums">{touristProfile.visitsCount}</span>{' '}
                      {t.touristArea.visitsCountLabel}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <span className="font-bold text-slate-700 flex items-center gap-1.5">
                      <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                      <span>{t.touristArea.privacyHiddenFromEntityLabel}</span>
                    </span>
                    <p className="text-slate-500">{authUser.email}</p>
                  </div>
                </div>
              </div>

              {/* A Minha Localização (Live GPS Toggle + Zona Manual + Offline + PWA) */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-lg font-extrabold text-[#0B2545] flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-[#EA580C]" />
                      <span>{t.touristArea.gpsCardTitle}</span>
                    </h2>
                    <p className="text-xs text-slate-600">{t.touristArea.gpsCardDesc}</p>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      if (gpsSharingActive) {
                        await disableGpsSharing();
                      } else {
                        await requestLiveGps();
                      }
                      notifySaved();
                    }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      gpsSharingActive
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                    }`}
                  >
                    {gpsSharingActive
                      ? t.touristArea.gpsOnLabel
                      : t.touristArea.gpsOffLabel}
                  </button>
                </div>

                {touristLocation && (
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-[#0B2545] flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {touristLocation.label === 'MANUAL_ZONE_DEFAULT'
                        ? t.gps.manualZoneLabel
                        : touristLocation.label}
                    </span>
                    <span className="font-mono tabular-nums text-[11px] bg-white px-2.5 py-0.5 rounded-md border border-blue-200/80 text-[#0B2545]">
                      {touristLocation.latitude.toFixed(5)}, {touristLocation.longitude.toFixed(5)}
                    </span>
                  </div>
                )}

                <GpsPermissionBar defaultProvinceId={touristLocation?.provinceId || 'benguela'} />

                <OfflinePacksManager />

                <div className="pt-1">
                  <PWAInstallButton variant="card" />
                </div>
              </div>

              {/* Meus Alertas SOS Enviados */}
              {mySosAlerts.length > 0 && (
                <div className="bg-white rounded-2xl p-6 border border-orange-200 space-y-3">
                  <h2 className="text-base font-extrabold text-[#0B2545] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#EA580C] shrink-0" />
                    <span>
                      {t.ext.touristArea.sosSentTitle} ({mySosAlerts.length})
                    </span>
                  </h2>
                  <div className="space-y-2.5 text-xs">
                    {mySosAlerts.map((sos) => {
                      const statusLabel =
                        sos.status === 'resolved'
                          ? t.ext.touristArea.sosStatusResolved
                          : sos.status === 'acknowledged'
                            ? t.ext.touristArea.sosStatusAcknowledged
                            : t.ext.touristArea.sosStatusOpen;
                      return (
                        <div
                          key={sos.id}
                          className="p-3.5 rounded-xl bg-orange-50/60 border border-orange-200/80 space-y-1 min-w-0"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <strong className="text-[#0B2545] break-words">
                                {t.ext.touristArea.sosSentToPrefix} {sos.targetEntityName}{' '}
                                {sos.requestType === 'care_request' ? '' : t.ext.touristArea.sosTeamSuffix}
                              </strong>
                              {sos.requestType === 'care_request' && (
                                <span className="px-2 py-0.5 rounded bg-[#EA580C] text-white text-[10px] font-bold uppercase shrink-0">
                                  {t.ext.touristArea.careRequestTag}
                                </span>
                              )}
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                                sos.status === 'resolved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : sos.status === 'acknowledged'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {statusLabel}
                            </span>
                          </div>
                          {sos.note && (
                            <p className="text-slate-700 break-words">
                              <AutoTranslatedText text={sos.note} showOriginalToggle />
                            </p>
                          )}
                          <p className="text-[11px] text-slate-500 font-mono">
                            {sos.zoneLabel} ({sos.latitude.toFixed(4)}, {sos.longitude.toFixed(4)})
                          </p>
                          {sos.responderNote && (
                            <p className="text-[11px] text-emerald-800 font-semibold break-words">
                              {t.ext.touristArea.sosResponsePrefix}{' '}
                              <AutoTranslatedText text={sos.responderNote} showOriginalToggle />
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Edit Personal Tourist Profile */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setProfileFormError(null);
                  if (!nationalityDraft) {
                    setProfileFormError(translateError('NATIONALITY_REQUIRED'));
                    return;
                  }
                  if (nationalityDraft === 'outro' && nationalityOtherDraft.trim().length < 2) {
                    setProfileFormError(translateError('NATIONALITY_OTHER_REQUIRED'));
                    return;
                  }
                  try {
                    const resolvedOriginCountry =
                      nationalityDraft === 'angola'
                        ? ''
                        : originCountryDraft.trim() ||
                          resolveLegacyCountryFromNationality(
                            nationalityDraft,
                            nationalityOtherDraft
                          );
                    await updateTouristProfile({
                      fullName: fullNameDraft.trim() || touristProfile.fullName,
                      photoUrl: photoUrlDraft.trim(),
                      nationality: nationalityDraft,
                      nationalityOther:
                        nationalityDraft === 'outro' ? nationalityOtherDraft.trim() : '',
                      originProvince: nationalityDraft === 'angola' ? originProvinceDraft : '',
                      originCountry: resolvedOriginCountry,
                      travelerType: travelerTypeDraft,
                      travelCompanion: travelCompanionDraft,
                      preferredLanguage: langDraft,
                    });
                    notifySaved();
                  } catch (err) {
                    setProfileFormError(translateError(err));
                  }
                }}
                className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4 text-xs"
              >
                {profileFormError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
                    {profileFormError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      {t.touristArea.fullNameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={fullNameDraft || touristProfile.fullName}
                      onChange={(e) => setFullNameDraft(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      {language === 'en'
                        ? 'Nationality'
                        : language === 'fr'
                          ? 'Nationalité'
                          : 'Nacionalidade'}{' '}
                      *
                    </label>
                    <select
                      required
                      value={nationalityDraft}
                      onChange={(e) => {
                        const next = e.target.value as TouristNationalitySlug | '';
                        setNationalityDraft(next);
                        if (next === 'angola') {
                          setOriginCountryDraft('');
                        } else if (next && next !== 'outro') {
                          setOriginProvinceDraft('');
                          setOriginCountryDraft(resolveLegacyCountryFromNationality(next, ''));
                        } else {
                          setOriginProvinceDraft('');
                        }
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">
                        {language === 'en'
                          ? 'Select nationality...'
                          : language === 'fr'
                            ? 'Choisir la nationalité...'
                            : 'Selecionar nacionalidade...'}
                      </option>
                      {TOURIST_NATIONALITY_OPTIONS.map((opt) => (
                        <option key={opt.slug} value={opt.slug}>
                          {opt[language]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {nationalityDraft === 'outro' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">
                        {language === 'en'
                          ? 'Specify your country of nationality'
                          : language === 'fr'
                            ? 'Précisez votre pays de nationalité'
                            : 'País da nacionalidade'}{' '}
                        *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={nationalityOtherDraft}
                        onChange={(e) => setNationalityOtherDraft(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                  )}

                  {nationalityDraft === 'angola' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">
                        {language === 'en'
                          ? 'Province of origin (optional)'
                          : language === 'fr'
                            ? 'Province d’origine (optionnel)'
                            : 'Província de origem (opcional)'}
                      </label>
                      <select
                        value={originProvinceDraft}
                        onChange={(e) => setOriginProvinceDraft(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="">—</option>
                        {ANGOLA_PROVINCES.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {nationalityDraft && nationalityDraft !== 'angola' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">
                        {language === 'en'
                          ? 'Country of origin (optional)'
                          : language === 'fr'
                            ? 'Pays d’origine (optionnel)'
                            : 'País de origem (opcional)'}
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={originCountryDraft}
                        onChange={(e) => setOriginCountryDraft(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      {t.touristArea.preferredLangLabel}
                    </label>
                    <select
                      value={langDraft}
                      onChange={(e) => setLangDraft(e.target.value as Language)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="pt">Português</option>
                      <option value="en">English</option>
                      <option value="fr">Français</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      {language === 'en'
                        ? 'Who do you travel with? (optional)'
                        : language === 'fr'
                          ? 'Avec qui voyagez-vous ? (optionnel)'
                          : 'Com quem viajas? (opcional)'}
                    </label>
                    <select
                      value={travelCompanionDraft}
                      onChange={(e) =>
                        setTravelCompanionDraft(e.target.value as TouristTravelCompanion | '')
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">—</option>
                      {TRAVEL_COMPANION_OPTIONS.map((opt) => (
                        <option key={opt.slug} value={opt.slug}>
                          {opt[language]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <label className="block font-bold text-slate-700">
                      {language === 'en'
                        ? 'Travel type (optional)'
                        : language === 'fr'
                          ? 'Type de tourisme (optionnel)'
                          : 'Tipo de turismo (opcional)'}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {TRAVELER_TYPE_OPTIONS.map((opt) => {
                        const active = travelerTypeDraft.includes(opt.slug);
                        return (
                          <button
                            key={opt.slug}
                            type="button"
                            onClick={() =>
                              setTravelerTypeDraft((prev) =>
                                prev.includes(opt.slug)
                                  ? prev.filter((item) => item !== opt.slug)
                                  : [...prev, opt.slug]
                              )
                            }
                            className={`px-3 py-1.5 rounded-xl font-bold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#0B2545] text-white border-[#0B2545]'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {opt[language]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <label className="block font-bold text-slate-700">
                      {t.touristArea.photoUrlLabel} *
                    </label>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {photoUrlDraft && (
                        <img
                          src={photoUrlDraft}
                          alt={touristProfile.fullName}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                      )}
                      <label className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B2545] font-bold inline-flex items-center gap-1.5 cursor-pointer">
                        <Camera className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>{photoBusy ? t.chat.uploadingPhoto : t.chat.uploadAvatarBtn}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            setPhotoBusy(true);
                            try {
                              const dataUrl = await compressAvatarImage(file);
                              setPhotoUrlDraft(dataUrl);
                            } finally {
                              setPhotoBusy(false);
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      maxLength={120000}
                      value={photoUrlDraft}
                      onChange={(e) => setPhotoUrlDraft(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer"
                >
                  {t.touristArea.saveProfileBtn}
                </button>
              </form>
            </div>
          )}

          {/* =========================================
              TAB 2: LINHA DO TURISTA (7 PASSOS)
          ========================================= */}
          {activeTab === 'journey' && (
            <TouristJourneyWizard
              onOpenEntity={onOpenEntity}
              onOpenSos={onOpenSos}
              onOpenConversationsTab={() => setActiveTab('conversations')}
            />
          )}

          {/* =========================================
              TAB 3: AS MINHAS RESERVAS & COMPROVATIVOS
          ========================================= */}
          {activeTab === 'bookings' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B2545]">
                  {t.touristArea.bookingsTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-1">{t.touristArea.bookingsSubtitle}</p>
              </div>

              {bookings.length === 0 ? (
                <div className="p-10 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
                  {t.touristArea.bookingsEmpty}
                </div>
              ) : (
                <div className="space-y-4">
                  {bookings.map((bk) => (
                    <div
                      key={bk.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-[#0B2545]">{bk.entityName}</h4>
                          <p className="text-slate-600">
                            {bk.serviceName} · {bk.provinceName} ·{' '}
                            <span className="tabular-nums">
                              {bk.checkInDate} → {bk.checkOutDate}
                            </span>
                          </p>
                        </div>
                        <div className="text-right space-y-1">
                          <span className="font-extrabold text-[#0B2545] tabular-nums block">
                            {bk.totalAoa.toLocaleString(numberLocale)} Kz
                          </span>
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {bk.selectedPaymentMethod && (
                              <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold text-[10px]">
                                {bk.selectedPaymentMethod === 'multicaixa_express'
                                  ? t.ext.payments.labelMulticaixa
                                  : bk.selectedPaymentMethod === 'tpa'
                                    ? t.ext.payments.labelTpa
                                    : bk.selectedPaymentMethod === 'visa'
                                      ? t.ext.payments.labelVisa
                                      : bk.selectedPaymentMethod === 'mastercard'
                                        ? t.ext.payments.labelMastercard
                                        : bk.selectedPaymentMethod === 'transferencia'
                                          ? t.ext.payments.labelTransfer
                                          : t.ext.payments.labelLocal}
                              </span>
                            )}
                            <span className="font-bold text-[#EA580C]">
                              {bk.status === 'completed'
                                ? t.touristArea.statusCompleted
                                : bk.status === 'confirmed'
                                  ? t.touristArea.statusConfirmed
                                  : bk.status === 'cancelled'
                                    ? t.touristArea.statusCancelled
                                    : t.touristArea.statusPending}
                            </span>
                          </div>
                          {bk.status === 'pending' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await cancelPendingBooking(bk.id);
                                notifySaved();
                              }}
                              className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                            >
                              {t.ext.booking.cancelBookingBtn}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200 space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                          <input
                            type="text"
                            placeholder={t.touristArea.receiptRefLabel}
                            value={receiptRefs[bk.id] ?? bk.receiptReference}
                            onChange={(e) =>
                              setReceiptRefs({ ...receiptRefs, [bk.id]: e.target.value })
                            }
                            className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                          />
                          <input
                            type="url"
                            placeholder={t.touristArea.receiptUrlLabel}
                            value={receiptUrls[bk.id] ?? bk.receiptUrl}
                            onChange={(e) => {
                              setReceiptUrls({ ...receiptUrls, [bk.id]: e.target.value });
                              if (receiptErrors[bk.id]) {
                                setReceiptErrors({ ...receiptErrors, [bk.id]: null });
                              }
                            }}
                            className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              setReceiptErrors((prev) => ({ ...prev, [bk.id]: null }));
                              try {
                                await attachReceiptToBooking(
                                  bk.id,
                                  receiptRefs[bk.id] ?? bk.receiptReference,
                                  receiptUrls[bk.id] ?? bk.receiptUrl
                                );
                                notifySaved();
                              } catch (err) {
                                setReceiptErrors((prev) => ({
                                  ...prev,
                                  [bk.id]: translateError(err),
                                }));
                              }
                            }}
                            className="px-3 py-2 rounded-lg bg-[#0B2545] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>{t.touristArea.attachReceiptBtn}</span>
                          </button>
                        </div>
                        {receiptErrors[bk.id] && (
                          <p className="text-[11px] font-semibold text-red-600">
                            {receiptErrors[bk.id]}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =========================================
              TAB 4: AS MINHAS CONVERSAS (SEPARADAS POR ENTIDADE, LIVE + TRADUÇÃO)
          ========================================= */}
          {activeTab === 'conversations' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B2545]">
                  {t.touristArea.conversationsTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {t.touristArea.conversationsSubtitle}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-[#0B2545]">
                {t.touristArea.conversationsPhase9Notice}
              </div>

              {missingProfileFields.length > 0 ? (
                <div className="space-y-4">
                  <div className="p-5 sm:p-6 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3 text-xs">
                    <TouristProfileCompletionForm
                      missingFields={missingProfileFields}
                      contextHint="chat"
                      onCompleted={() => notifySaved()}
                    />
                  </div>
                  {conversations.length > 0 && (
                    <ChatConversationWorkspace
                      role="tourist"
                      conversations={conversations}
                      currentUid={touristProfile.uid}
                      readingLang={touristProfile.preferredLanguage || language}
                      readOnly
                      readOnlyNotice={
                        language === 'en'
                          ? 'Read-only history: complete the required profile fields above to send new messages.'
                          : language === 'fr'
                            ? 'Historique en lecture seule : complétez les champs obligatoires ci-dessus pour envoyer de nouveaux messages.'
                            : 'Histórico em modo de leitura: completa os campos obrigatórios acima para enviar novas mensagens.'
                      }
                    />
                  )}
                </div>
              ) : (
                <ChatConversationWorkspace
                  role="tourist"
                  conversations={conversations}
                  currentUid={touristProfile.uid}
                  readingLang={touristProfile.preferredLanguage || language}
                />
              )}
            </div>
          )}

          {/* =========================================
              TAB 5: OS MEUS FAVORITOS
          ========================================= */}
          {activeTab === 'favorites' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-6">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B2545]">
                  {t.touristArea.favoritesTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-1">{t.touristArea.favoritesSubtitle}</p>
              </div>

              {favorites.length === 0 ? (
                <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
                  {t.touristArea.favoritesEmpty}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {favorites.map((fav) => (
                    <div
                      key={fav.id}
                      className="p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenEntity(fav.entityId)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <img
                          src={fav.photoUrl}
                          alt={fav.entityName}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-xl object-cover bg-slate-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-[#0B2545] truncate hover:text-[#EA580C]">
                            {fav.entityName}
                          </h4>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {fav.provinceName} · {fav.basePriceAoa.toLocaleString(numberLocale)} Kz
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toggleFavorite({
                            entityId: fav.entityId,
                            entityName: fav.entityName,
                            category: fav.category,
                            provinceId: fav.provinceId,
                            provinceName: fav.provinceName,
                            photoUrl: fav.photoUrl,
                            basePriceAoa: fav.basePriceAoa,
                          })
                        }
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        aria-label={t.touristArea.removeFavoriteBtn}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick-Add from live Firestore-backed entities */}
              {publicMapEntities.some((e) => e.isFirestoreBacked) && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <p className="text-xs font-bold text-slate-700">
                    {t.touristArea.quickAddFromVerifiedLabel}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {publicMapEntities
                      .filter((e) => e.isFirestoreBacked)
                      .slice(0, 8)
                      .map((ent) => {
                        const saved = isFavorite(ent.id);
                        const provName =
                          ANGOLA_PROVINCES.find((p) => p.id === ent.primaryProvinceId)?.name ||
                          ent.primaryProvinceId;
                        return (
                          <button
                            key={ent.id}
                            type="button"
                            onClick={async () => {
                              await toggleFavorite({
                                entityId: ent.id,
                                entityName: ent.name,
                                category: ent.category,
                                provinceId: ent.primaryProvinceId,
                                provinceName: provName,
                                photoUrl: ent.entrancePhotoUrl,
                                basePriceAoa: ent.basePriceAoa,
                              });
                            }}
                            className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                              saved
                                ? 'bg-orange-50 border-[#EA580C] text-[#0B2545]'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-[#EA580C] text-[#EA580C]' : ''}`} />
                            <span>{ent.name}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================
              TAB 6: AS MINHAS AVALIAÇÕES (SÓ O QUE USOU)
          ========================================= */}
          {activeTab === 'reviews' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B2545]">
                  {t.touristArea.reviewsTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-1">{t.touristArea.reviewsRuleBanner}</p>
              </div>

              {completedBookings.length === 0 ? (
                <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-600">
                  {t.touristArea.noCompletedBookingsNotice}
                </div>
              ) : (
                <CriteriaReviewComposer
                  eligibleBookings={completedBookings}
                  onSubmitted={() => notifySaved()}
                />
              )}

              {reviews.length === 0 ? (
                <p className="text-xs text-slate-500">{t.touristArea.reviewsEmpty}</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-[#0B2545]">{rev.entityName}</strong>
                        <span className="font-bold text-amber-600 tabular-nums">{rev.rating}/5</span>
                      </div>
                      {(rev.nightsStayed || typeof rev.placeActuallyExisted === 'boolean') && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          {rev.nightsStayed && (
                            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-slate-700">
                              {getNightsStayedLabel(rev.nightsStayed, language)}
                            </span>
                          )}
                          {rev.placeActuallyExisted === false && (
                            <span className="px-2 py-0.5 rounded bg-rose-100 border border-rose-200 font-bold text-rose-800">
                              {language === 'en'
                                ? 'Reported as non-existent (under review)'
                                : language === 'fr'
                                  ? 'Signalé comme inexistant (en vérification)'
                                  : 'Assinalado como inexistente (em revisão)'}
                            </span>
                          )}
                        </div>
                      )}
                      <p className="text-slate-700 break-words">
                        <AutoTranslatedText text={rev.comment} showOriginalToggle />
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =========================================
              TAB 7: SEGURANÇA DA CONTA (PASSWORD PRÓPRIA)
          ========================================= */}
          {activeTab === 'account' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-6">
              <h2 className="text-lg font-extrabold text-[#0B2545]">
                {t.touristArea.tabAccount}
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

              {/* Privacy: Optional & revocable statistical consent */}
              <div className="pt-5 border-t border-slate-200 space-y-3 max-w-xl text-xs">
                <h3 className="text-sm font-extrabold text-[#0B2545]">
                  {language === 'en'
                    ? 'Privacy & statistical consent'
                    : language === 'fr'
                      ? 'Confidentialité et consentement statistique'
                      : 'Privacidade e consentimento estatístico'}
                </h3>
                <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={statsConsentSaving}
                    checked={Boolean(touristProfile?.statsConsent)}
                    onChange={async (e) => {
                      const next = e.target.checked;
                      setStatsConsentSaving(true);
                      try {
                        await updateTouristProfile({
                          statsConsent: next,
                          statsConsentUpdatedAtMs: Date.now(),
                        });
                        setSavedNotice(
                          language === 'en'
                            ? 'Statistical consent updated.'
                            : language === 'fr'
                              ? 'Consentement statistique mis à jour.'
                              : 'Consentimento estatístico atualizado.'
                        );
                        setTimeout(() => setSavedNotice(null), 3000);
                      } catch (err) {
                        setPasswordStatus({ type: 'err', msg: translateError(err) });
                      } finally {
                        setStatsConsentSaving(false);
                      }
                    }}
                    className="mt-0.5"
                  />
                  <div className="space-y-1">
                    <span className="font-bold text-[#0B2545] block">
                      {language === 'en'
                        ? 'Allow anonymous aggregate tourism statistics (optional)'
                        : language === 'fr'
                          ? 'Autoriser les statistiques touristiques anonymes agrégées (optionnel)'
                          : 'Permitir uso em estatísticas agregadas e anónimas (opcional)'}
                    </span>
                    <span className="text-slate-600 leading-relaxed block">
                      {language === 'en'
                        ? 'Separate from your account terms. You can enable or revoke this anytime without affecting access to your account.'
                        : language === 'fr'
                          ? 'Distinct des conditions générales du compte. Vous pouvez l’activer ou le retirer à tout moment sans bloquer votre compte.'
                          : 'Consentimento separado dos termos gerais. Podes ativar ou revogar a qualquer momento sem qualquer impacto no acesso à tua conta.'}
                    </span>
                  </div>
                </label>
              </div>

              {/* Danger zone: Self-service account anonymization & deletion */}
              <div className="pt-5 border-t border-rose-200 space-y-3 max-w-xl text-xs">
                <h3 className="text-sm font-extrabold text-rose-800 flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {language === 'en'
                      ? 'Delete my account'
                      : language === 'fr'
                        ? 'Supprimer mon compte'
                        : 'Eliminar a minha conta'}
                  </span>
                </h3>
                <p className="text-slate-600 leading-relaxed">
                  {language === 'en'
                    ? 'Permanently erase or anonymize your personal data (name, photo, email, GPS, favorites) after recent reauthentication. Published reviews stay visible as "Verified traveler", and entity monthly closings are preserved without personal identity.'
                    : language === 'fr'
                      ? 'Supprimez ou anonymisez définitivement vos données personnelles (nom, photo, e-mail, GPS, favoris) après réauthentification récente. Les avis publiés restent affichés comme « Voyageur vérifié » et les clôtures mensuelles des établissements sont conservées sans identité personnelle.'
                      : 'Apaga ou anonimiza permanentemente os teus dados pessoais (nome, foto, e-mail, GPS, favoritos) mediante reautenticação recente. As avaliações publicadas ficam como "Turista verificado" e os fechos mensais das entidades são preservados sem ligação à tua pessoa.'}
                </p>
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {language === 'en'
                      ? 'Delete my account'
                      : language === 'fr'
                        ? 'Supprimer mon compte'
                        : 'Eliminar a minha conta'}
                  </span>
                </button>
              </div>

              <DeleteAccountModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                language={language}
                usesPasswordAuth={(authUser.providerData || []).some(
                  (p) => p.providerId === 'password'
                )}
                usesGoogleAuth={(authUser.providerData || []).some(
                  (p) => p.providerId === 'google.com'
                )}
                userEmail={authUser.email || ''}
                onConfirmDelete={async ({ password }) => {
                  await anonymizeAndDeleteOwnAccount({ password });
                  onBackToHome();
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
