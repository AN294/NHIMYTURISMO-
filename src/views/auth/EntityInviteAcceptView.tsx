import { useEffect, useState, type FC, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  KeyRound,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import { auth, db } from '../../lib/firebase';
import {
  formatInviteRemainingTime,
  isValidTokenFormat,
  resolveInviteEffectiveStatus,
  sha256Hex,
  storePendingEntityInviteToken,
} from '../../lib/inviteHelpers';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { useTranslation } from '../../i18n';
import { EntityInviteDoc, Language } from '../../types';

interface EntityInviteAcceptViewProps {
  token: string;
  onBackToHome: () => void;
  onGoToEntityPanel: () => void;
}

const COPY: Record<
  Language,
  {
    badge: string;
    title: string;
    loading: string;
    invalidTitle: string;
    invalidDesc: string;
    expiredTitle: string;
    expiredDesc: string;
    revokedTitle: string;
    revokedDesc: string;
    usedTitle: string;
    usedDesc: string;
    entityLabel: string;
    provinceLabel: string;
    emailLabel: string;
    passwordLabel: string;
    confirmLabel: string;
    passwordHint: string;
    submitBtn: string;
    submittingBtn: string;
    verifyEmailTitle: string;
    verifyEmailDesc: string;
    alreadyVerifiedBtn: string;
    backBtn: string;
    pwMismatch: string;
    pwTooShort: string;
    emailInUseHint: string;
    genericErr: string;
    loginExistingBtn: string;
  }
> = {
  pt: {
    badge: 'Convite Oficial de Entidade',
    title: 'Ativar conta da sua entidade',
    loading: 'A validar convite de segurança...',
    invalidTitle: 'Convite inválido',
    invalidDesc: 'Este link de convite não é válido ou não foi encontrado. Peça um novo link à equipa NHIMY.',
    expiredTitle: 'Convite expirado',
    expiredDesc: 'O prazo de validade deste convite terminou. Peça um novo convite à equipa NHIMY.',
    revokedTitle: 'Convite revogado',
    revokedDesc: 'Este convite foi cancelado pela administração NHIMY.',
    usedTitle: 'Convite já utilizado',
    usedDesc: 'Este convite de uso único já foi ativado. Inicie sessão com o seu e-mail e password.',
    entityLabel: 'Entidade',
    provinceLabel: 'Província principal',
    emailLabel: 'E-mail autorizado',
    passwordLabel: 'Defina a sua password',
    confirmLabel: 'Confirme a password',
    passwordHint: 'Mínimo 8 caracteres. Nunca partilhe esta password.',
    submitBtn: 'Criar conta e enviar confirmação de e-mail',
    submittingBtn: 'A criar conta...',
    verifyEmailTitle: 'Verifique o seu e-mail para concluir o vínculo',
    verifyEmailDesc:
      'Enviámos um link de verificação para o e-mail abaixo. Por segurança, o vínculo oficial à entidade só é concluído depois de confirmar o e-mail. Depois de clicar no link, volte aqui ou inicie sessão no Painel da Entidade.',
    alreadyVerifiedBtn: 'Já confirmei o e-mail — entrar no painel',
    backBtn: 'Voltar à página inicial',
    pwMismatch: 'As passwords não coincidem.',
    pwTooShort: 'A password deve ter pelo menos 8 caracteres.',
    emailInUseHint:
      'Este e-mail já tem conta no NHIMY. Pode iniciar sessão com a password existente para concluir a verificação.',
    genericErr: 'Não foi possível concluir o convite. Tente novamente.',
    loginExistingBtn: 'Entrar com conta existente',
  },
  en: {
    badge: 'Official Entity Invitation',
    title: 'Activate your entity account',
    loading: 'Validating secure invitation...',
    invalidTitle: 'Invalid invitation',
    invalidDesc: 'This invitation link is invalid or not found. Request a new link from the NHIMY team.',
    expiredTitle: 'Invitation expired',
    expiredDesc: 'This invitation has expired. Please request a new invitation from NHIMY.',
    revokedTitle: 'Invitation revoked',
    revokedDesc: 'This invitation was revoked by NHIMY administration.',
    usedTitle: 'Invitation already used',
    usedDesc: 'This single-use invitation has already been redeemed. Sign in with your email and password.',
    entityLabel: 'Entity',
    provinceLabel: 'Primary province',
    emailLabel: 'Authorized email',
    passwordLabel: 'Choose your password',
    confirmLabel: 'Confirm password',
    passwordHint: 'At least 8 characters. Never share this password.',
    submitBtn: 'Create account & send email verification',
    submittingBtn: 'Creating account...',
    verifyEmailTitle: 'Verify your email to finish linking',
    verifyEmailDesc:
      'We sent a verification link to the email below. For security, entity ownership is only linked after email confirmation. After clicking the link, return here or sign in to the Entity Panel.',
    alreadyVerifiedBtn: 'I verified my email — open panel',
    backBtn: 'Back to home',
    pwMismatch: 'Passwords do not match.',
    pwTooShort: 'Password must be at least 8 characters.',
    emailInUseHint:
      'This email already has an account. Sign in with your existing password to complete verification.',
    genericErr: 'Could not complete the invitation. Please try again.',
    loginExistingBtn: 'Sign in with existing account',
  },
  fr: {
    badge: 'Invitation Officielle d’Entité',
    title: 'Activer le compte de votre entité',
    loading: 'Validation de l’invitation sécurisée...',
    invalidTitle: 'Invitation invalide',
    invalidDesc: 'Ce lien d’invitation est invalide ou introuvable. Demandez un nouveau lien à l’équipe NHIMY.',
    expiredTitle: 'Invitation expirée',
    expiredDesc: 'Ce lien a expiré. Veuillez demander une nouvelle invitation à NHIMY.',
    revokedTitle: 'Invitation révoquée',
    revokedDesc: 'Cette invitation a été annulée par l’administration NHIMY.',
    usedTitle: 'Invitation déjà utilisée',
    usedDesc: 'Cette invitation à usage unique a déjà été utilisée. Connectez-vous avec votre e-mail et mot de passe.',
    entityLabel: 'Entité',
    provinceLabel: 'Province principale',
    emailLabel: 'E-mail autorisé',
    passwordLabel: 'Choisissez votre mot de passe',
    confirmLabel: 'Confirmez le mot de passe',
    passwordHint: 'Minimum 8 caractères. Ne partagez jamais ce mot de passe.',
    submitBtn: 'Créer le compte et envoyer la confirmation',
    submittingBtn: 'Création du compte...',
    verifyEmailTitle: 'Vérifiez votre e-mail pour finaliser',
    verifyEmailDesc:
      'Nous avons envoyé un lien de vérification à l’adresse ci-dessous. Par sécurité, le rattachement officiel n’est finalisé qu’après confirmation de l’e-mail.',
    alreadyVerifiedBtn: 'J’ai vérifié mon e-mail — ouvrir le panneau',
    backBtn: 'Retour à l’accueil',
    pwMismatch: 'Les mots de passe ne correspondent pas.',
    pwTooShort: 'Le mot de passe doit contenir au moins 8 caractères.',
    emailInUseHint:
      'Cet e-mail dispose déjà d’un compte. Connectez-vous avec votre mot de passe existant.',
    genericErr: 'Impossible de finaliser l’invitation. Réessayez.',
    loginExistingBtn: 'Se connecter avec le compte existant',
  },
};

export const EntityInviteAcceptView: FC<EntityInviteAcceptViewProps> = ({
  token,
  onBackToHome,
  onGoToEntityPanel,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];

  const [state, setState] = useState<
    'loading' | 'invalid' | 'expired' | 'revoked' | 'used' | 'ready' | 'awaiting_verify'
  >('loading');
  const [invite, setInvite] = useState<EntityInviteDoc | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadInvite = async () => {
      if (!isValidTokenFormat(token)) {
        if (active) setState('invalid');
        return;
      }
      try {
        const hash = await sha256Hex(token.trim().toLowerCase());
        const snap = await getDoc(doc(db, 'entityInvites', hash));
        if (!active) return;
        if (!snap.exists()) {
          setState('invalid');
          return;
        }
        const data = { ...(snap.data() as Omit<EntityInviteDoc, 'id'>), id: snap.id };
        setInvite(data);
        const eff = resolveInviteEffectiveStatus(data);
        if (eff === 'pending') {
          setState('ready');
        } else {
          setState(eff);
        }
      } catch {
        if (active) setState('invalid');
      }
    };
    void loadInvite();
    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!invite) return;
    setErrorMsg(null);
    if (password.length < 8) {
      setErrorMsg(c.pwTooShort);
      return;
    }
    if (password !== confirmPw) {
      setErrorMsg(c.pwMismatch);
      return;
    }
    setBusy(true);
    try {
      storePendingEntityInviteToken(token);
      const cred = await createUserWithEmailAndPassword(auth, invite.email, password);
      if (invite.entityName) {
        await updateProfile(cred.user, { displayName: invite.entityName }).catch(() => {});
      }
      await sendEmailVerification(cred.user);
      setState('awaiting_verify');
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/email-already-in-use') {
        try {
          storePendingEntityInviteToken(token);
          const signCred = await signInWithEmailAndPassword(auth, invite.email, password);
          if (signCred.user.emailVerified) {
            onGoToEntityPanel();
            return;
          }
          await sendEmailVerification(signCred.user).catch(() => {});
          setState('awaiting_verify');
          return;
        } catch {
          setErrorMsg(c.emailInUseHint);
        }
      } else {
        setErrorMsg(c.genericErr);
      }
    } finally {
      setBusy(false);
    }
  };

  const provinceName = invite
    ? ANGOLA_PROVINCES.find((p) => p.id === invite.primaryProvinceId)?.name ||
      invite.primaryProvinceId
    : '';

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-[#F8FAFC]">
      <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <button
          type="button"
          onClick={onBackToHome}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2545] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{c.backBtn}</span>
        </button>

        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 text-[11px] font-extrabold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{c.badge}</span>
          </span>
          <h1 className="text-2xl font-extrabold text-[#0B2545]">{c.title}</h1>
        </div>

        {state === 'loading' && (
          <div className="py-8 text-center text-sm text-slate-600 font-medium">{c.loading}</div>
        )}

        {(state === 'invalid' || state === 'expired' || state === 'revoked' || state === 'used') && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2 text-xs text-rose-900">
            <div className="flex items-center gap-2 font-extrabold text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {state === 'invalid'
                  ? c.invalidTitle
                  : state === 'expired'
                    ? c.expiredTitle
                    : state === 'revoked'
                      ? c.revokedTitle
                      : c.usedTitle}
              </span>
            </div>
            <p>
              {state === 'invalid'
                ? c.invalidDesc
                : state === 'expired'
                  ? c.expiredDesc
                  : state === 'revoked'
                    ? c.revokedDesc
                    : c.usedDesc}
            </p>
            {state === 'used' && (
              <button
                type="button"
                onClick={onGoToEntityPanel}
                className="mt-2 px-4 py-2 rounded-xl bg-[#0B2545] text-white font-bold cursor-pointer"
              >
                {c.loginExistingBtn}
              </button>
            )}
          </div>
        )}

        {state === 'awaiting_verify' && invite && (
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-extrabold text-sm text-emerald-800">
              <MailCheck className="w-5 h-5 shrink-0" />
              <span>{c.verifyEmailTitle}</span>
            </div>
            <p>{c.verifyEmailDesc}</p>
            <div className="p-2.5 rounded-xl bg-white border border-emerald-200 font-mono font-bold text-[#0B2545]">
              {invite.email}
            </div>
            <button
              type="button"
              onClick={onGoToEntityPanel}
              className="w-full py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{c.alreadyVerifiedBtn}</span>
            </button>
          </div>
        )}

        {state === 'ready' && invite && (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-semibold">{c.entityLabel}</span>
                <strong className="text-[#0B2545]">{invite.entityName}</strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-semibold">{c.provinceLabel}</span>
                <strong className="text-[#0B2545]">{provinceName}</strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-semibold">{c.emailLabel}</span>
                <strong className="font-mono text-[#0B2545]">{invite.email}</strong>
              </div>
              <div className="flex items-center justify-end gap-1 text-[11px] font-bold text-amber-800 pt-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatInviteRemainingTime(invite.expiresAtMs, language)}</span>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">{c.passwordLabel}</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                autoComplete="new-password"
              />
              <p className="text-[11px] text-slate-500 mt-1">{c.passwordHint}</p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{c.confirmLabel}</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                autoComplete="new-password"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#EA580C] hover:bg-[#F97316] disabled:opacity-60 text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              <span>{busy ? c.submittingBtn : c.submitBtn}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
