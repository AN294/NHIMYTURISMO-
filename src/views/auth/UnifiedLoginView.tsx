import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../../lib/firebase';
import { useTranslation, useTranslateError } from '../../i18n';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import { useEntityAuth } from '../../contexts/EntityAuthContext';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';

export type ResolvedPortalRole = 'admin' | 'entity' | 'tourist';

interface UnifiedLoginViewProps {
  onBackToHome: () => void;
  onAuthenticatedRole: (role: ResolvedPortalRole) => void;
  embedded?: boolean;
  adminMode?: boolean;
}

export const UnifiedLoginView: React.FC<UnifiedLoginViewProps> = ({
  onBackToHome,
  onAuthenticatedRole,
  embedded = false,
  adminMode = false,
}) => {
  const { t, language } = useTranslation();
  const translateError = useTranslateError();

  const {
    authUser: adminAuthUser,
    authReady: adminReady,
    loadingData: adminLoading,
    adminMember,
    blockedError: adminBlocked,
    refreshVerificationStatus: refreshAdminVerification,
  } = useAdminAuth();

  const {
    authUser: entityAuthUser,
    authReady: entityReady,
    loadingData: entityLoading,
    userAccount: entityUserAccount,
    refreshVerificationStatus: refreshEntityVerification,
  } = useEntityAuth();

  const {
    authUser: touristAuthUser,
    authReady: touristReady,
    loadingData: touristLoading,
    userAccount: touristUserAccount,
    refreshVerificationStatus: refreshTouristVerification,
  } = useTouristAuth();

  const [mode, setMode] = useState<'login' | 'forgot' | 'register'>('login');
  const [email, setEmail] = useState(() => {
    if (typeof window === 'undefined') return '';
    try {
      return new URLSearchParams(window.location.search).get('invite')?.trim() || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [envAdminSession, setEnvAdminSession] = useState<{
    token: string;
    email: string;
    firebaseReason: string;
  } | null>(null);

  const activeAuthUser = adminAuthUser || entityAuthUser || touristAuthUser;
  const contextsSettled =
    adminReady &&
    entityReady &&
    touristReady &&
    !adminLoading &&
    !entityLoading &&
    !touristLoading;

  // Determine authenticated destination strictly by DB account role
  const detectedRole: ResolvedPortalRole | null = (() => {
    if (!activeAuthUser || !activeAuthUser.emailVerified || !contextsSettled) return null;
    if (adminMember && !adminMember.isBlocked) return 'admin';
    if (entityUserAccount?.role === 'entity' || entityUserAccount?.role === 'entity_staff') return 'entity';
    if (touristUserAccount?.role === 'tourist') return 'tourist';
    return null;
  })();

  useEffect(() => {
    if (detectedRole) {
      onAuthenticatedRole(detectedRole);
    }
  }, [detectedRole, onAuthenticatedRole]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setEnvAdminSession(null);
    setSubmitting(true);

    const normalizedEmail = email.trim();

    try {
      if (mode === 'login') {
        try {
          await signInWithEmailAndPassword(auth, normalizedEmail, password);
          return;
        } catch (firebaseErr) {
          const fbCode =
            typeof firebaseErr === 'object' && firebaseErr !== null && 'code' in firebaseErr
              ? String((firebaseErr as { code?: unknown }).code || '')
              : '';
          const fbReadable = translateError(firebaseErr);

          // Automatic fallback to /api/auth/login (SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD on server env)
          try {
            const resp = await fetch('/api/auth/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: normalizedEmail, password }),
            });
            const data = (await resp.json().catch(() => ({}))) as {
              ok?: boolean;
              token?: string;
              email?: string;
              code?: string;
              error?: string;
            };

            if (resp.ok && data.ok && data.token && data.email) {
              setEnvAdminSession({
                token: data.token,
                email: data.email,
                firebaseReason: fbCode ? `${fbCode} — ${fbReadable}` : fbReadable,
              });
              return;
            }

            if (data.code === 'WRONG_PASSWORD') {
              setErrorMsg(data.error || translateError(data.code));
              return;
            }

            if (
              adminMode &&
              (data.code === 'NOT_ADMIN_EMAIL' || data.code === 'MISSING_ADMIN_ENV')
            ) {
              setErrorMsg(data.error || translateError(data.code));
              return;
            }

            if (adminMode && data.error) {
              setErrorMsg(data.error);
              return;
            }
          } catch {
            // If fallback endpoint itself is unreachable, show real Firebase error below
          }

          setErrorMsg(fbReadable);
          return;
        }
      } else if (mode === 'forgot') {
        await sendPasswordResetEmail(auth, normalizedEmail);
        setInfoMsg(t.unifiedLogin.resetSentMsg);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        await sendEmailVerification(cred.user);
      }
    } catch (err) {
      setErrorMsg(translateError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(translateError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshVerification = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const aOk = await refreshAdminVerification();
      const eOk = await refreshEntityVerification();
      const tOk = await refreshTouristVerification();
      if (!aOk && !eOk && !tOk) {
        setErrorMsg(t.unifiedLogin.verifyEmailDesc);
      }
    } catch (err) {
      setErrorMsg(translateError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setInfoMsg(t.unifiedLogin.verifySentMsg);
    } catch (err) {
      setErrorMsg(translateError(err));
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const wrapClass = embedded
    ? 'w-full'
    : 'min-h-screen bg-slate-50 pt-24 pb-16 px-4';

  // Blocked Admin Account notice
  if (activeAuthUser && adminBlocked) {
    return (
      <div className={wrapClass}>
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 border border-red-200 shadow-lg text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B2545]">{t.adminPanel.blockedTitle}</h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              {t.adminPanel.blockedDesc} ({activeAuthUser.email})
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={handleLogout}
              className="w-full py-3 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.entityPanel.logoutBtn}</span>
            </button>
            {!embedded && (
              <button
                onClick={onBackToHome}
                className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                {t.nav.backToHome}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Mandatory Email Verification Gate
  if (activeAuthUser && !activeAuthUser.emailVerified) {
    return (
      <div className={wrapClass}>
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 border border-amber-200 shadow-lg text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <Mail className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B2545]">
              {t.unifiedLogin.verifyEmailTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              {t.unifiedLogin.verifyEmailDesc}
            </p>
            <p className="text-xs font-bold text-[#0B2545] mt-2">{activeAuthUser.email}</p>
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
              type="button"
              disabled={submitting}
              onClick={handleRefreshVerification}
              className="w-full py-3 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.unifiedLogin.refreshVerifyBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleResendVerification}
              className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {t.unifiedLogin.resendVerifyBtn}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {t.entityPanel.logoutBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Detecting account role / redirecting once authenticated & verified
  if (activeAuthUser && activeAuthUser.emailVerified && (!contextsSettled || detectedRole)) {
    return (
      <div className={wrapClass}>
        <div className="max-w-sm mx-auto bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-[#EA580C] animate-spin mx-auto" />
          <p className="text-sm font-bold text-[#0B2545]">{t.unifiedLogin.detectingRoleMsg}</p>
        </div>
      </div>
    );
  }

  // Verified via server env (/api/auth/login) while Firebase Auth session is still pending
  if (envAdminSession && !activeAuthUser) {
    return (
      <div className={wrapClass}>
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 border border-amber-200 shadow-lg text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-[#0B2545]">
              {language === 'en'
                ? 'Owner Credentials Verified'
                : language === 'fr'
                  ? 'Identifiants Propriétaire Vérifiés'
                  : 'Credenciais de Dono Verificadas'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {language === 'en'
                ? `Signed in via server environment variables (${envAdminSession.email}). To load and edit live Firestore data, Firebase Auth must also authenticate on this domain.`
                : language === 'fr'
                  ? `Authentifié via les variables serveur (${envAdminSession.email}). Pour charger et modifier les données Firestore, Firebase Auth doit aussi s'authentifier sur ce domaine.`
                  : `Autenticado pelas variáveis do servidor (${envAdminSession.email}). Para carregar e gerir os dados reais no Firestore, é também necessário concluir o login no Firebase Auth neste domínio.`}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-left text-xs text-amber-900 space-y-1">
            <p className="font-bold">
              {language === 'en'
                ? 'Why Firebase Auth did not complete:'
                : language === 'fr'
                  ? 'Motif Firebase Auth :'
                  : 'Motivo no Firebase Auth:'}
            </p>
            <p className="break-words">{envAdminSession.firebaseReason}</p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleLogin}
              className="w-full py-3 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>{t.unifiedLogin.googleBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEnvAdminSession(null);
                setErrorMsg(null);
              }}
              className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              {t.entityPanel.logoutBtn}
            </button>
            {!embedded && (
              <button
                type="button"
                onClick={onBackToHome}
                className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {t.nav.backToHome}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={wrapClass}>
      <div className="max-w-md mx-auto space-y-5">
        {!embedded && (
          <button
            type="button"
            onClick={onBackToHome}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2545] hover:text-[#EA580C] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.nav.backToHome}</span>
          </button>
        )}

        <div
          className={
            embedded
              ? 'space-y-5'
              : 'bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-lg space-y-6'
          }
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#0B2545] text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
              {mode === 'forgot' ? (
                <KeyRound className="w-5 h-5 text-[#EA580C]" />
              ) : mode === 'register' ? (
                <UserPlus className="w-5 h-5 text-[#EA580C]" />
              ) : (
                <Lock className="w-5 h-5 text-[#EA580C]" />
              )}
            </div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
              {t.unifiedLogin.badge}
            </span>
            <h1 className="text-2xl font-black text-[#0B2545] mt-1">
              {mode === 'forgot'
                ? t.unifiedLogin.forgotTitle
                : mode === 'register'
                  ? t.unifiedLogin.registerTouristTitle
                  : t.unifiedLogin.title}
            </h1>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              {mode === 'forgot'
                ? t.unifiedLogin.forgotDesc
                : mode === 'register'
                  ? t.unifiedLogin.registerTouristNote
                  : t.unifiedLogin.subtitle}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.unifiedLogin.fullNameLabel}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.ext.touristArea.namePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.unifiedLogin.emailLabel}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  language === 'en'
                    ? 'you@example.com'
                    : language === 'fr'
                      ? 'vous@exemple.com'
                      : 'nome@exemplo.ao'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
              />
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    {t.unifiedLogin.passwordLabel}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setErrorMsg(null);
                        setInfoMsg(null);
                      }}
                      className="text-[11px] font-bold text-[#EA580C] hover:underline cursor-pointer"
                    >
                      {t.unifiedLogin.forgotLink}
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {mode === 'forgot' ? (
                <KeyRound className="w-4 h-4" />
              ) : mode === 'register' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              <span>
                {submitting
                  ? t.unifiedLogin.signingInBtn
                  : mode === 'forgot'
                    ? t.unifiedLogin.sendResetBtn
                    : mode === 'register'
                      ? t.unifiedLogin.createTouristAccountBtn
                      : t.unifiedLogin.signInBtn}
              </span>
            </button>
          </form>

          {mode !== 'forgot' && (
            <>
              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200" />
                <span className="flex-shrink mx-3 text-[11px] font-semibold text-slate-400">
                  {t.unifiedLogin.orDivider}
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleLogin}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#0B2545] text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{t.unifiedLogin.googleBtn}</span>
              </button>
            </>
          )}

          <div className="pt-2 border-t border-slate-100 text-center">
            {mode === 'login' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="text-xs font-bold text-[#0B2545] hover:text-[#EA580C] cursor-pointer"
              >
                {t.unifiedLogin.registerTouristLink}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="text-xs font-bold text-[#0B2545] hover:text-[#EA580C] cursor-pointer"
              >
                {t.unifiedLogin.backToLoginBtn}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
