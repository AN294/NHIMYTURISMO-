import React, { useState } from 'react';
import { AlertTriangle, Lock, RefreshCw, ShieldAlert, Trash2, X } from 'lucide-react';
import { Language } from '../../types';

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  usesPasswordAuth: boolean;
  usesGoogleAuth: boolean;
  userEmail: string;
  onConfirmDelete: (params: { password?: string }) => Promise<void>;
}

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    part1Title: string;
    part1Body: string;
    part2Title: string;
    part2Body: string;
    part3Title: string;
    part3Body: string;
    reauthTitle: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    googleReauthHint: string;
    ackLabel: string;
    cancelBtn: string;
    confirmBtn: string;
    confirmGoogleBtn: string;
    deletingBtn: string;
    closeAria: string;
    wrongPasswordErr: string;
    reauthCancelledErr: string;
    genericErr: string;
  }
> = {
  pt: {
    title: 'Eliminar a minha conta',
    subtitle: 'Ação irreversível. Lê atentamente o que acontece aos teus dados antes de confirmar.',
    part1Title: '1. O que é eliminado ou anonimizado de imediato',
    part1Body:
      'O teu nome, fotografia, e-mail de perfil, localização/GPS partilhado, preferências, consentimento estatístico, favoritos e acesso de início de sessão são removidos ou anonimizados permanentemente.',
    part2Title: '2. Avaliações já publicadas',
    part2Body:
      'Para preservar a integridade das classificações reais, os comentários publicados permanecem visíveis, mas a tua identidade passa a aparecer apenas como "Turista verificado" (no idioma de quem lê), sem ligação à tua conta.',
    part3Title: '3. Registos legais e fechos das entidades preservados',
    part3Body:
      'Os fechos mensais das entidades (monthlyClosings) e os montantes/datas/estados de reservas concluídas são mantidos de forma estritamente despersonalizada (como "Conta eliminada") para cumprimento estatístico e legal.',
    reauthTitle: 'Confirmação de segurança obrigatória (reautenticação recente)',
    passwordLabel: 'Confirma a tua palavra-passe atual',
    passwordPlaceholder: 'Introduz a palavra-passe...',
    googleReauthHint:
      'A tua conta usa autenticação Google. Ao confirmar, será aberta a janela do Google para reautenticação recente antes de eliminar a conta.',
    ackLabel:
      'Compreendo que esta ação é permanente, irreversível e que perderei o acesso ao histórico pessoal desta conta.',
    cancelBtn: 'Cancelar',
    confirmBtn: 'Reautenticar e eliminar conta',
    confirmGoogleBtn: 'Reautenticar com Google e eliminar',
    deletingBtn: 'A anonimizar e eliminar...',
    closeAria: 'Fechar janela',
    wrongPasswordErr: 'Palavra-passe incorreta. Verifica e tenta novamente.',
    reauthCancelledErr: 'A reautenticação foi cancelada. A tua conta não foi eliminada.',
    genericErr: 'Não foi possível concluir a eliminação neste momento. Tenta novamente.',
  },
  en: {
    title: 'Delete my account',
    subtitle: 'Irreversible action. Please read carefully what happens to your data before confirming.',
    part1Title: '1. What is erased or anonymized immediately',
    part1Body:
      'Your name, photo, profile email, shared GPS setting, preferences, statistical consent, favorites, and sign-in access are permanently erased or anonymized.',
    part2Title: '2. Already published reviews',
    part2Body:
      'To preserve the integrity of real ratings, published review comments remain visible, but your identity is replaced by "Verified traveler" (shown in each viewer’s language), unlinked from your account.',
    part3Title: '3. Legal records and entity closings preserved',
    part3Body:
      'Entity monthly closings and booking dates/amounts/statuses are retained in depersonalized form (shown as "Deleted account") to satisfy legal and aggregate statistical requirements.',
    reauthTitle: 'Mandatory security check (recent reauthentication)',
    passwordLabel: 'Confirm your current password',
    passwordPlaceholder: 'Enter your password...',
    googleReauthHint:
      'Your account uses Google sign-in. Confirming will open Google to reauthenticate before deleting your account.',
    ackLabel:
      'I understand this action is permanent and irreversible, and that I will lose access to this account’s personal history.',
    cancelBtn: 'Cancel',
    confirmBtn: 'Reauthenticate and delete account',
    confirmGoogleBtn: 'Reauthenticate with Google and delete',
    deletingBtn: 'Anonymizing and deleting...',
    closeAria: 'Close modal',
    wrongPasswordErr: 'Incorrect password. Please check and try again.',
    reauthCancelledErr: 'Reauthentication was cancelled. Your account was not deleted.',
    genericErr: 'Could not complete account deletion right now. Please try again.',
  },
  fr: {
    title: 'Supprimer mon compte',
    subtitle: 'Action irréversible. Veuillez lire attentivement ce qu’il advient de vos données avant de confirmer.',
    part1Title: '1. Ce qui est supprimé ou anonymisé immédiatement',
    part1Body:
      'Votre nom, photo, e-mail de profil, partage GPS, préférences, consentement statistique, favoris et accès de connexion sont définitivement supprimés ou anonymisés.',
    part2Title: '2. Avis déjà publiés',
    part2Body:
      'Pour préserver l’intégrité des notes réelles, vos avis publiés restent visibles mais votre identité est remplacée par « Voyageur vérifié » (dans la langue du lecteur), sans lien avec votre compte.',
    part3Title: '3. Registres légaux et clôtures d’établissements conservés',
    part3Body:
      'Les clôtures mensuelles des établissements ainsi que les dates, montants et statuts des réservations sont conservés de manière dépersonnalisée (« Compte supprimé ») à des fins légales et statistiques.',
    reauthTitle: 'Vérification de sécurité obligatoire (réauthentification récente)',
    passwordLabel: 'Confirmez votre mot de passe actuel',
    passwordPlaceholder: 'Saisissez votre mot de passe...',
    googleReauthHint:
      'Votre compte utilise la connexion Google. La confirmation ouvrira Google pour une réauthentification récente avant la suppression.',
    ackLabel:
      'Je comprends que cette action est définitive, irréversible et que je perdrai l’accès à l’historique personnel de ce compte.',
    cancelBtn: 'Annuler',
    confirmBtn: 'Réauthentifier et supprimer',
    confirmGoogleBtn: 'Réauthentifier avec Google et supprimer',
    deletingBtn: 'Anonymisation et suppression...',
    closeAria: 'Fermer la fenêtre',
    wrongPasswordErr: 'Mot de passe incorrect. Veuillez vérifier et réessayer.',
    reauthCancelledErr: 'La réauthentification a été annulée. Votre compte n’a pas été supprimé.',
    genericErr: 'Impossible de supprimer le compte pour le moment. Veuillez réessayer.',
  },
};

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  isOpen,
  onClose,
  language,
  usesPasswordAuth,
  usesGoogleAuth,
  userEmail,
  onConfirmDelete,
}) => {
  const c = COPY[language] || COPY.pt;
  const [password, setPassword] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acknowledged || busy) return;
    if (usesPasswordAuth && !usesGoogleAuth && !password) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      await onConfirmDelete({ password: usesPasswordAuth ? password : undefined });
      setPassword('');
      setAcknowledged(false);
      onClose();
    } catch (err) {
      const code =
        typeof err === 'object' && err && 'code' in err
          ? String((err as { code?: unknown }).code)
          : err instanceof Error
            ? err.message
            : '';
      if (
        code.includes('wrong-password') ||
        code.includes('invalid-credential') ||
        code.includes('PASSWORD_REQUIRED')
      ) {
        setErrorMsg(c.wrongPasswordErr);
      } else if (
        code.includes('popup-closed-by-user') ||
        code.includes('cancelled-popup-request')
      ) {
        setErrorMsg(c.reauthCancelledErr);
      } else {
        setErrorMsg(c.genericErr);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-account-title"
      onClick={() => !busy && onClose()}
    >
      <div
        className="w-full max-w-lg bg-white rounded-3xl border border-rose-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-rose-700 text-white flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 id="delete-account-title" className="text-base sm:text-lg font-extrabold">
                {c.title}
              </h3>
              <p className="text-xs text-rose-100 mt-0.5">{c.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label={c.closeAria}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto text-xs">
          {/* 3-part transparent disclosure */}
          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
              <strong className="text-rose-900 flex items-center gap-1.5">
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>{c.part1Title}</span>
              </strong>
              <p className="text-rose-900/80 leading-relaxed">{c.part1Body}</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
              <strong className="text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{c.part2Title}</span>
              </strong>
              <p className="text-amber-900/85 leading-relaxed">{c.part2Body}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <strong className="text-[#0B2545] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>{c.part3Title}</span>
              </strong>
              <p className="text-slate-600 leading-relaxed">{c.part3Body}</p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-3">
            <p className="font-extrabold text-[#0B2545]">{c.reauthTitle}</p>
            <p className="text-[11px] text-slate-500 font-semibold">{userEmail}</p>

            {usesPasswordAuth ? (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {c.passwordLabel}
                </label>
                <input
                  type="password"
                  required={!usesGoogleAuth}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={c.passwordPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-[#0B2545] leading-relaxed">
                {c.googleReauthHint}
              </div>
            )}
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-rose-200 bg-rose-50/40 cursor-pointer">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="mt-0.5"
            />
            <span className="font-semibold text-slate-800 leading-relaxed">{c.ackLabel}</span>
          </label>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold cursor-pointer disabled:opacity-50"
            >
              {c.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={
                busy ||
                !acknowledged ||
                (usesPasswordAuth && !usesGoogleAuth && password.length === 0)
              }
              className="px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {busy ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              <span>
                {busy
                  ? c.deletingBtn
                  : usesPasswordAuth
                    ? c.confirmBtn
                    : c.confirmGoogleBtn}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
