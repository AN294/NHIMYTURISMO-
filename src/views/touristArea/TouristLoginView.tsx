import React, { useState } from 'react';
import { useTranslation, useTranslateError } from '../../i18n';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import { UnifiedLoginView } from '../auth/UnifiedLoginView';
import { Language } from '../../types';
import { compressAvatarImage } from '../../lib/chatService';
import {
  Camera,
  CheckCircle2,
  LogOut,
  Mail,
  MapPin,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';

interface TouristLoginViewProps {
  onBackToHome: () => void;
}

export const TouristLoginView: React.FC<TouristLoginViewProps> = ({ onBackToHome }) => {
  const { t, language } = useTranslation();
  const translateError = useTranslateError();
  const {
    authUser,
    authReady,
    userAccount,
    touristProfile,
    loadingData,
    roleMismatchError,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
    createInitialTouristProfile,
  } = useTouristAuth();

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Initial Tourist Profile Onboarding State
  const [profileName, setProfileName] = useState(authUser?.displayName || '');
  const [photoUrl, setPhotoUrl] = useState(authUser?.photoURL || '');
  const [country, setCountry] = useState('Angola');
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(language);
  const [gpsSharingEnabled, setGpsSharingEnabled] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedName = (profileName || authUser?.displayName || '').trim();
    if (resolvedName.length < 2) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await createInitialTouristProfile({
        fullName: resolvedName,
        photoUrl: photoUrl.trim(),
        country: country.trim() || 'Angola',
        preferredLanguage,
        gpsSharingEnabled,
      });
    } catch (err) {
      setErrorMsg(translateError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady || loadingData) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center max-w-sm w-full">
          <RefreshCw className="w-8 h-8 text-[#EA580C] animate-spin mx-auto mb-3" />
          <p className="text-sm font-bold text-[#0B2545]">NHIMY TURISMO</p>
        </div>
      </div>
    );
  }

  // Gate 1: Role mismatch (Entity accounts cannot enter Tourist private dashboard)
  if (authUser && roleMismatchError) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl p-8 border border-red-200 shadow-lg max-w-md w-full text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B2545]">
              {t.touristArea.roleDeniedTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              {t.touristArea.roleDeniedDesc} ({userAccount?.email})
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={logout}
              className="w-full py-3 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.entityPanel.logoutBtn}</span>
            </button>
            <button
              onClick={onBackToHome}
              className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              {t.nav.backToHome}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Email Verification Mandatory Gate
  if (authUser && !authUser.emailVerified) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-lg max-w-md w-full text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <Mail className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B2545]">
              {t.entityPanel.emailNotVerifiedTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              {t.entityPanel.emailNotVerifiedDesc}
            </p>
            <p className="text-xs font-bold text-[#0B2545] mt-2">{authUser.email}</p>
          </div>

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              {infoMsg}
            </div>
          )}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              onClick={async () => {
                setErrorMsg(null);
                setInfoMsg(null);
                const ok = await refreshVerificationStatus();
                if (!ok) {
                  setErrorMsg(t.entityPanel.emailNotVerifiedDesc);
                }
              }}
              className="w-full py-3 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.entityPanel.refreshVerifyBtn}</span>
            </button>
            <button
              onClick={async () => {
                setErrorMsg(null);
                try {
                  await resendVerificationEmail();
                  setInfoMsg(t.entityPanel.verifyEmailSentMsg);
                } catch (err) {
                  setErrorMsg(translateError(err));
                }
              }}
              className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {t.entityPanel.resendVerifyBtn}
            </button>
            <button
              onClick={logout}
              className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {t.entityPanel.logoutBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 3: Verified Tourist Account -> Complete Initial Profile
  if (authUser && authUser.emailVerified && userAccount?.role === 'tourist' && !touristProfile) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 px-4">
        <div className="max-w-xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-bold text-[#EA580C]">
                {t.touristArea.areaBadge}
              </span>
              <h1 className="text-2xl font-black text-[#0B2545] mt-1">
                {t.touristArea.onboardingTitle}
              </h1>
            </div>
            <button
              onClick={logout}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {t.entityPanel.logoutBtn}
            </button>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {t.touristArea.onboardingSubtitle}
          </p>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleOnboardingSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.touristArea.fullNameLabel} *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={profileName || authUser.displayName || ''}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                placeholder={t.ext.touristArea.namePlaceholder}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.touristArea.countryLabel} *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.touristArea.preferredLangLabel} *
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as Language)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                >
                  <option value="pt">Português</option>
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                {t.touristArea.photoUrlLabel}
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {photoUrl && (
                  <img
                    src={photoUrl}
                    alt={profileName || 'Avatar'}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                )}
                <label className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B2545] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                  <Camera className="w-4 h-4 text-[#EA580C]" />
                  <span>{photoBusy ? t.chat.uploadingPhoto : t.chat.uploadAvatarBtn}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setPhotoBusy(true);
                      setErrorMsg(null);
                      try {
                        const dataUrl = await compressAvatarImage(file);
                        setPhotoUrl(dataUrl);
                      } catch (err) {
                        setErrorMsg(translateError(err));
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
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
              />
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={gpsSharingEnabled}
                onChange={(e) => setGpsSharingEnabled(e.target.checked)}
                className="mt-0.5"
              />
              <div className="text-xs">
                <span className="font-bold text-[#0B2545] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>{t.touristArea.gpsToggleInitialLabel}</span>
                </span>
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-60"
            >
              {t.touristArea.createProfileBtn}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Gate 0: Single Unified Entry Point
  return (
    <UnifiedLoginView
      onBackToHome={onBackToHome}
      onAuthenticatedRole={() => {}}
    />
  );
};
