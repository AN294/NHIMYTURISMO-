import React, { useState } from 'react';
import { useTranslation, useTranslateError } from '../../i18n';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import { UnifiedLoginView } from '../auth/UnifiedLoginView';
import { AdminTwoFactorGate } from '../../components/admin/AdminTwoFactorGate';
import {
  CheckCircle2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';

interface AdminLoginViewProps {
  onBackToHome: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onBackToHome }) => {
  const { t } = useTranslation();
  const translateError = useTranslateError();
  const {
    authUser,
    authReady,
    adminMember,
    loadingData,
    blockedError,
    unauthorizedError,
    twoFactorLoading,
    twoFactorRequired,
    twoFactorVerified,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
  } = useAdminAuth();

  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!authReady || loadingData) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center max-w-sm w-full">
          <RefreshCw className="w-8 h-8 text-[#0B2545] animate-spin mx-auto mb-3" />
          <p className="text-sm font-bold text-[#0B2545]">NHIMY TURISMO</p>
        </div>
      </div>
    );
  }

  // Gate 1: Account blocked by Level 1 Owner (1-click lock)
  if (authUser && blockedError) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl p-8 border border-red-200 shadow-lg max-w-md w-full text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B2545]">
              {t.adminPanel.blockedTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              {t.adminPanel.blockedDesc} ({authUser.email})
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={logout}
              className="w-full py-3 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.adminPanel.logoutBtn}</span>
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

  // Gate 2: Email not invited or authorized by Level 1 Owner
  if (authUser && (unauthorizedError || (authUser.emailVerified && !adminMember))) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-lg max-w-md w-full text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B2545]">
              {t.adminPanel.unauthorizedTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              {t.adminPanel.unauthorizedDesc} ({authUser.email})
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={logout}
              className="w-full py-3 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.adminPanel.logoutBtn}</span>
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

  // Gate 3: Email Verification Gate
  if (authUser && !authUser.emailVerified) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-lg max-w-md w-full text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <Mail className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B2545]">
              {t.adminPanel.emailNotVerifiedTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              {t.adminPanel.emailNotVerifiedDesc}
            </p>
            <p className="text-xs font-bold text-[#0B2545] mt-2">{authUser.email}</p>
          </div>

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
              {infoMsg}
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <button
              onClick={async () => {
                setInfoMsg(null);
                const verified = await refreshVerificationStatus();
                if (!verified) {
                  setInfoMsg(translateError('EMAIL_NOT_VERIFIED_YET'));
                }
              }}
              className="w-full py-3 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.adminPanel.refreshVerifyBtn}</span>
            </button>
            <button
              onClick={async () => {
                await resendVerificationEmail();
                setInfoMsg(t.adminPanel.verifyEmailSentMsg);
              }}
              className="w-full py-2.5 rounded-xl border border-slate-200 text-[#0B2545] text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              {t.adminPanel.resendVerifyBtn}
            </button>
            <button
              onClick={logout}
              className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {t.adminPanel.logoutBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 3.5: Mandatory 2FA TOTP verification for Level 1 & Level 2
  if (authUser && authUser.emailVerified && adminMember && !adminMember.isBlocked && twoFactorRequired) {
    if (twoFactorLoading) {
      return (
        <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
          <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center max-w-sm w-full space-y-3">
            <RefreshCw className="w-8 h-8 text-[#0B2545] animate-spin mx-auto" />
            <p className="text-xs font-bold text-[#0B2545]">{t.ext.adminPanel.twoFactorLoadingMsg}</p>
          </div>
        </div>
      );
    }
    if (!twoFactorVerified) {
      return <AdminTwoFactorGate onBackToHome={onBackToHome} />;
    }
  }

  // Gate 4: Single Unified Entry Point
  return (
    <UnifiedLoginView
      adminMode
      onBackToHome={onBackToHome}
      onAuthenticatedRole={() => {}}
    />
  );
};
