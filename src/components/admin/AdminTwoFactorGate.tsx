import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useTranslation, useTranslateError } from '../../i18n';
import { TwoFactorSetupPayload, useAdminAuth } from '../../contexts/AdminAuthContext';

interface AdminTwoFactorGateProps {
  onBackToHome: () => void;
}

export const AdminTwoFactorGate: React.FC<AdminTwoFactorGateProps> = ({ onBackToHome }) => {
  const { t } = useTranslation();
  const translateError = useTranslateError();
  const {
    adminMember,
    twoFactorEnrolled,
    requestTwoFactorSetup,
    completeTwoFactorEnrollment,
    verifyTwoFactorLogin,
    logout,
  } = useAdminAuth();

  const [setupData, setSetupData] = useState<TwoFactorSetupPayload | null>(null);
  const [loadingSetup, setLoadingSetup] = useState(false);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const loadQrSetup = async () => {
    setErrorMsg(null);
    setLoadingSetup(true);
    try {
      const data = await requestTwoFactorSetup();
      setSetupData(data);
    } catch (err) {
      setErrorMsg(translateError(err));
    } finally {
      setLoadingSetup(false);
    }
  };

  useEffect(() => {
    if (!twoFactorEnrolled) {
      void loadQrSetup();
    } else {
      setSetupData(null);
    }
  }, [twoFactorEnrolled]);

  const handleCopySecret = async () => {
    if (!setupData?.secret) return;
    try {
      await navigator.clipboard.writeText(setupData.secret);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS or denied context
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const digits = code.replace(/\D/g, '');
    if (digits.length !== 6) {
      setErrorMsg(translateError('TWO_FACTOR_INVALID_CODE'));
      return;
    }

    setSubmitting(true);
    try {
      if (!twoFactorEnrolled) {
        if (!setupData?.secret) {
          setErrorMsg(translateError('TWO_FACTOR_SETUP_REQUIRED'));
          return;
        }
        await completeTwoFactorEnrollment(setupData.secret, digits);
      } else {
        await verifyTwoFactorLogin(digits);
      }
      setCode('');
    } catch (err) {
      setErrorMsg(translateError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const extAdmin = t.ext.adminPanel;
  const levelLabel =
    adminMember?.level === 1 ? t.adminPanel.level1Label : t.adminPanel.level2Label;

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-16 flex items-center justify-center px-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-lg max-w-md w-full space-y-5">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-[#0B2545] text-white flex items-center justify-center mx-auto shadow-sm">
            {twoFactorEnrolled ? (
              <Lock className="w-7 h-7 text-[#EA580C]" />
            ) : (
              <Smartphone className="w-7 h-7 text-[#EA580C]" />
            )}
          </div>
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
            {twoFactorEnrolled ? extAdmin.twoFactorVerifyBadge : extAdmin.twoFactorSetupBadge}
          </span>
          <h1 className="text-xl font-black text-[#0B2545]">
            {twoFactorEnrolled ? extAdmin.twoFactorVerifyTitle : extAdmin.twoFactorSetupTitle}
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            {twoFactorEnrolled ? extAdmin.twoFactorVerifyDesc : extAdmin.twoFactorSetupDesc}
          </p>
          {adminMember && (
            <div className="inline-flex flex-wrap items-center justify-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 text-[11px] font-bold text-[#0B2545]">
              <span>{adminMember.email}</span>
              <span className="text-slate-400">·</span>
              <span className="text-[#EA580C]">{levelLabel}</span>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!twoFactorEnrolled && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div>
              <h2 className="text-xs font-extrabold text-[#0B2545]">{extAdmin.twoFactorStep1Title}</h2>
              <p className="text-[11px] text-slate-600 mt-0.5">{extAdmin.twoFactorStep1Desc}</p>
            </div>

            {loadingSetup ? (
              <div className="h-44 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
                <RefreshCw className="w-6 h-6 text-[#0B2545] animate-spin" />
                <span>{t.common.loading}</span>
              </div>
            ) : setupData ? (
              <div className="space-y-3">
                <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-center">
                  <img
                    src={setupData.qrDataUrl}
                    alt="NHIMY 2FA TOTP QR Code"
                    className="w-44 h-44 object-contain"
                  />
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                  <span className="block text-[10px] font-bold uppercase text-slate-500">
                    {extAdmin.twoFactorManualKeyLabel}
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <code className="text-[11px] font-mono font-bold text-[#0B2545] break-all">
                      {setupData.secret}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopySecret()}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B2545] text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedKey ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" />
                          <span>{extAdmin.handoffCopiedBadge}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{extAdmin.twoFactorCopyKeyBtn}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void loadQrSetup()}
                className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-[#0B2545] cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{extAdmin.twoFactorRetryQrBtn}</span>
              </button>
            )}

            <div className="pt-1 border-t border-slate-200">
              <h2 className="text-xs font-extrabold text-[#0B2545]">{extAdmin.twoFactorStep2Title}</h2>
              <p className="text-[11px] text-slate-600 mt-0.5">{extAdmin.twoFactorStep2Desc}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {extAdmin.twoFactorCodeLabel}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder={extAdmin.twoFactorCodePlaceholder}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-center text-lg font-mono font-extrabold tracking-[0.35em] text-[#0B2545] focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || (!twoFactorEnrolled && !setupData)}
            className="w-full py-3 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {submitting
                ? extAdmin.twoFactorVerifyingBtn
                : twoFactorEnrolled
                  ? extAdmin.twoFactorVerifyBtn
                  : extAdmin.twoFactorActivateBtn}
            </span>
          </button>
        </form>

        <p className="text-[11px] text-slate-500 text-center leading-relaxed">
          {extAdmin.twoFactorLevelNote}
        </p>

        <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#0B2545] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.adminPanel.logoutBtn}</span>
          </button>
          <button
            type="button"
            onClick={onBackToHome}
            className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            {t.nav.backToHome}
          </button>
        </div>
      </div>
    </div>
  );
};
