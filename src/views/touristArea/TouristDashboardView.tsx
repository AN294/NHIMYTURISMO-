import React, { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { useTranslation, useTranslateError } from '../../i18n';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import { useGps } from '../../contexts/GpsContext';
import { db } from '../../lib/firebase';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { Language, SosAlertDoc } from '../../types';
import { TouristLoginView } from './TouristLoginView';
import { TouristJourneyWizard } from './TouristJourneyWizard';
import { GpsPermissionBar } from '../../components/gps/GpsPermissionBar';
import { OfflinePacksManager } from '../../components/gps/OfflinePacksManager';
import { PWAInstallButton } from '../../components/gps/PWAInstallButton';
import { ChatConversationWorkspace } from '../../components/chat/ChatConversationWorkspace';
import { CriteriaReviewComposer } from '../../components/reviews/CriteriaReviewComposer';
import { AutoTranslatedText } from '../../components/common/AutoTranslatedText';
import { compressAvatarImage, getMissingTouristProfileFields } from '../../lib/chatService';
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
  Lock,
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
  const [countryDraft, setCountryDraft] = useState(touristProfile?.country || 'Angola');
  const [langDraft, setLangDraft] = useState<Language>(
    touristProfile?.preferredLanguage || 'pt'
  );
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
    setCountryDraft(touristProfile.country);
    setLangDraft(touristProfile.preferredLanguage);
  };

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
      <div className="bg-[#0B2545] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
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
            <div>
              <span className="text-xs font-bold text-orange-300 block">
                {t.touristArea.areaBadge}
              </span>
              <h1 className="text-xl sm:text-2xl font-black leading-tight">
                {touristProfile.fullName}
              </h1>
              <p className="text-xs text-slate-300">
                {touristProfile.country} · {touristProfile.preferredLanguage.toUpperCase()} ·{' '}
                <span className="tabular-nums">{touristProfile.visitsCount}</span>{' '}
                {t.touristArea.visitsCountLabel}
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.entityPanel.logoutBtn}</span>
          </button>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-2.5 lg:sticky lg:top-24 overflow-x-auto">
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
                      · 3. {touristProfile.country} · 4.{' '}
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
                    <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-blue-200">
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
                  await updateTouristProfile({
                    fullName: fullNameDraft.trim() || touristProfile.fullName,
                    photoUrl: photoUrlDraft.trim(),
                    country: countryDraft.trim() || touristProfile.country,
                    preferredLanguage: langDraft,
                  });
                  notifySaved();
                }}
                className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4 text-xs"
              >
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
                      {t.touristArea.countryLabel}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={countryDraft || touristProfile.country}
                      onChange={(e) => setCountryDraft(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200"
                    />
                  </div>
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
                  <div className="space-y-2">
                    <label className="block font-bold text-slate-700">
                      {t.touristArea.photoUrlLabel}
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

              {(() => {
                const missing = getMissingTouristProfileFields(touristProfile);
                if (missing.length > 0) {
                  const labels: Record<string, string> = {
                    fullName: t.chat.missingFieldName,
                    photoUrl: t.chat.missingFieldPhoto,
                    country: t.chat.missingFieldCountry,
                    preferredLanguage: t.chat.missingFieldLang,
                  };
                  return (
                    <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 space-y-3 text-xs">
                      <div className="flex items-start gap-2.5">
                        <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                        <div>
                          <h3 className="text-sm font-extrabold text-[#0B2545]">
                            {t.chat.completeProfileGateTitle}
                          </h3>
                          <p className="text-slate-700 mt-1">{t.chat.completeProfileGateDesc}</p>
                          <p className="font-bold text-[#EA580C] mt-1.5">
                            {t.chat.missingFieldsPrefix}{' '}
                            {missing.map((m) => labels[m]).join(', ')}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          syncProfileDrafts();
                          setActiveTab('profile');
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer"
                      >
                        {t.touristArea.tabProfile}
                      </button>
                    </div>
                  );
                }
                return (
                  <ChatConversationWorkspace
                    role="tourist"
                    conversations={conversations}
                    currentUid={touristProfile.uid}
                    readingLang={touristProfile.preferredLanguage || language}
                  />
                );
              })()}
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
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="text-[#0B2545]">{rev.entityName}</strong>
                        <span className="font-bold text-amber-600 tabular-nums">{rev.rating}/5</span>
                      </div>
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
