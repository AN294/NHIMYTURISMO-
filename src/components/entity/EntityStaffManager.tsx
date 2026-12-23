import React, { useState } from 'react';
import { useEntityAuth } from '../../contexts/EntityAuthContext';
import { useTranslation } from '../../i18n';
import type { EntityStaffRoleLabel, Language } from '../../types';
import {
  AlertTriangle,
  CheckCircle2,
  History,
  Lock,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';

const LOCALE_MAP: Record<Language, string> = {
  pt: 'pt-AO',
  en: 'en-US',
  fr: 'fr-FR',
};

const COPY: Record<
  Language,
  {
    errors: Record<string, string>;
    inviteCreated: string;
    accessRevoked: string;
    now: string;
    title: string;
    subtitle: string;
    slotUsed: string;
    slotFree: string;
    allowedTitle: string;
    allowedItems: string[];
    blockedTitle: string;
    blockedItems: string[];
    roleManager: string;
    roleReception: string;
    statusActive: string;
    statusPending: string;
    revokeBtn: string;
    confirmRevokeBtn: string;
    cancelBtn: string;
    pendingInviteBefore: string;
    pendingInviteAfter: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    roleLabel: string;
    inviting: string;
    inviteBtn: string;
    historyTitle: string;
    historyEmpty: string;
    byPrefix: string;
    ownerRole: string;
    staffRole: string;
  }
> = {
  pt: {
    errors: {
      STAFF_LIMIT_REACHED:
        'Já existe 1 membro de equipa ativo ou convidado. Revogue o acesso atual antes de convidar outra pessoa.',
      STAFF_INVALID_EMAIL: 'Indique um e-mail válido.',
      STAFF_SELF_INVITE: 'Não pode convidar o seu próprio e-mail de proprietário.',
      STAFF_INVALID_NAME: 'Indique o nome do colaborador (mínimo 2 caracteres).',
      STAFF_EMAIL_ALREADY_ASSIGNED: 'Este e-mail já está associado a outra entidade.',
      DEFAULT: 'Não foi possível concluir a operação. Verifique a ligação e tente novamente.',
    },
    inviteCreated:
      'Convite criado. O colaborador deve criar/entrar na plataforma com este mesmo e-mail verificado para ativar o acesso de operação diária.',
    accessRevoked:
      'Acesso revogado imediatamente. As regras de segurança já bloquearam a leitura e edição por esta conta.',
    now: 'Agora',
    title: 'Equipa da Entidade (Máximo 1 gerente ou receção)',
    subtitle:
      'Delegue o apoio à operação diária sem partilhar a sua palavra-passe nem dar acesso a pagamentos ou definições sensíveis.',
    slotUsed: '1 / 1 vaga usada',
    slotFree: '0 / 1 vaga usada',
    allowedTitle: 'Permitido ao gerente / receção',
    allowedItems: [
      'Gerir reservas (confirmar, concluir ou cancelar)',
      'Gerir disponibilidade, calendário e promoções',
      'Atualizar itens do catálogo e responder no chat',
      'Consultar avaliações (apenas leitura)',
    ],
    blockedTitle: 'Bloqueado (exclusivo do proprietário)',
    blockedItems: [
      'Métodos e instruções de pagamento',
      'Definições da conta, palavra-passe e gestão de equipa',
      'Edição de capa/vídeo/descrição pública e GPS',
      'Resposta pública a avaliações e estado do selo',
    ],
    roleManager: 'Gerente',
    roleReception: 'Receção',
    statusActive: 'Ativo',
    statusPending: 'Convite pendente',
    revokeBtn: 'Revogar acesso',
    confirmRevokeBtn: 'Confirmar revogação',
    cancelBtn: 'Cancelar',
    pendingInviteBefore:
      'Aguardando ativação: peça ao colaborador para entrar na página de acesso da plataforma usando exatamente',
    pendingInviteAfter: 'e verificar o e-mail.',
    fullNameLabel: 'Nome completo',
    fullNamePlaceholder: 'Ex.: Carla Mendes',
    emailLabel: 'E-mail de acesso',
    emailPlaceholder: 'rececao@exemplo.ao',
    roleLabel: 'Função',
    inviting: 'A convidar...',
    inviteBtn: 'Convidar colaborador',
    historyTitle: 'Histórico de acessos e alterações da equipa',
    historyEmpty: 'Sem registos de equipa ainda.',
    byPrefix: 'Por',
    ownerRole: 'Proprietário',
    staffRole: 'Equipa',
  },
  en: {
    errors: {
      STAFF_LIMIT_REACHED:
        'There is already 1 active or invited staff member. Revoke current access before inviting someone else.',
      STAFF_INVALID_EMAIL: 'Please enter a valid e-mail address.',
      STAFF_SELF_INVITE: 'You cannot invite your own owner e-mail.',
      STAFF_INVALID_NAME: 'Please enter the staff member’s name (at least 2 characters).',
      STAFF_EMAIL_ALREADY_ASSIGNED: 'This e-mail is already linked to another entity.',
      DEFAULT: 'Could not complete the operation. Check your connection and try again.',
    },
    inviteCreated:
      'Invitation created. The staff member must sign up/sign in with this exact verified e-mail to activate daily operational access.',
    accessRevoked:
      'Access revoked immediately. Security rules have already blocked reading and editing by this account.',
    now: 'Just now',
    title: 'Entity Staff (Maximum 1 manager or reception)',
    subtitle:
      'Delegate daily operations without sharing your password or granting access to payments or sensitive settings.',
    slotUsed: '1 / 1 slot used',
    slotFree: '0 / 1 slot used',
    allowedTitle: 'Allowed for manager / reception',
    allowedItems: [
      'Manage bookings (confirm, complete, or cancel)',
      'Manage availability, calendar, and promotions',
      'Update catalog items and reply in chat',
      'View reviews (read-only)',
    ],
    blockedTitle: 'Blocked (owner only)',
    blockedItems: [
      'Payment methods and instructions',
      'Account settings, password, and staff management',
      'Editing public cover/video/description and GPS',
      'Public replies to reviews and badge status',
    ],
    roleManager: 'Manager',
    roleReception: 'Reception',
    statusActive: 'Active',
    statusPending: 'Invite pending',
    revokeBtn: 'Revoke access',
    confirmRevokeBtn: 'Confirm revocation',
    cancelBtn: 'Cancel',
    pendingInviteBefore:
      'Awaiting activation: ask the staff member to sign in on the platform using exactly',
    pendingInviteAfter: 'and verify their e-mail.',
    fullNameLabel: 'Full name',
    fullNamePlaceholder: 'E.g.: Carla Mendes',
    emailLabel: 'Login e-mail',
    emailPlaceholder: 'reception@example.ao',
    roleLabel: 'Role',
    inviting: 'Inviting...',
    inviteBtn: 'Invite staff member',
    historyTitle: 'Staff access and change history',
    historyEmpty: 'No staff records yet.',
    byPrefix: 'By',
    ownerRole: 'Owner',
    staffRole: 'Staff',
  },
  fr: {
    errors: {
      STAFF_LIMIT_REACHED:
        'Un membre d’équipe actif ou invité existe déjà. Révoquez l’accès actuel avant d’inviter une autre personne.',
      STAFF_INVALID_EMAIL: 'Veuillez saisir une adresse e-mail valide.',
      STAFF_SELF_INVITE: 'Vous ne pouvez pas inviter votre propre adresse e-mail de propriétaire.',
      STAFF_INVALID_NAME: 'Veuillez saisir le nom du collaborateur (minimum 2 caractères).',
      STAFF_EMAIL_ALREADY_ASSIGNED: 'Cet e-mail est déjà associé à une autre entité.',
      DEFAULT: 'Impossible de terminer l’opération. Vérifiez votre connexion et réessayez.',
    },
    inviteCreated:
      'Invitation créée. Le collaborateur doit créer un compte ou se connecter avec cet exact e-mail vérifié pour activer l’accès opérationnel quotidien.',
    accessRevoked:
      'Accès révoqué immédiatement. Les règles de sécurité bloquent déjà la lecture et la modification depuis ce compte.',
    now: 'À l’instant',
    title: 'Équipe de l’Entité (Maximum 1 gérant ou réception)',
    subtitle:
      'Déléguez le suivi opérationnel quotidien sans partager votre mot de passe ni donner accès aux paiements ou paramètres sensibles.',
    slotUsed: '1 / 1 place utilisée',
    slotFree: '0 / 1 place utilisée',
    allowedTitle: 'Autorisé au gérant / réception',
    allowedItems: [
      'Gérer les réservations (confirmer, clôturer ou annuler)',
      'Gérer la disponibilité, le calendrier et les promotions',
      'Mettre à jour le catalogue et répondre dans le chat',
      'Consulter les avis (lecture seule)',
    ],
    blockedTitle: 'Bloqué (réservé au propriétaire)',
    blockedItems: [
      'Méthodes et instructions de paiement',
      'Paramètres du compte, mot de passe et gestion d’équipe',
      'Modification de la couverture/vidéo/description publique et GPS',
      'Réponse publique aux avis et statut du label',
    ],
    roleManager: 'Gérant',
    roleReception: 'Réception',
    statusActive: 'Actif',
    statusPending: 'Invitation en attente',
    revokeBtn: 'Révoquer l’accès',
    confirmRevokeBtn: 'Confirmer la révocation',
    cancelBtn: 'Annuler',
    pendingInviteBefore:
      'En attente d’activation : demandez au collaborateur de se connecter à la plateforme avec exactement',
    pendingInviteAfter: 'et de vérifier son e-mail.',
    fullNameLabel: 'Nom complet',
    fullNamePlaceholder: 'Ex. : Carla Mendes',
    emailLabel: 'E-mail de connexion',
    emailPlaceholder: 'reception@exemple.ao',
    roleLabel: 'Rôle',
    inviting: 'Invitation...',
    inviteBtn: 'Inviter un collaborateur',
    historyTitle: 'Historique des accès et modifications de l’équipe',
    historyEmpty: 'Aucun enregistrement d’équipe pour le moment.',
    byPrefix: 'Par',
    ownerRole: 'Propriétaire',
    staffRole: 'Équipe',
  },
};

export const EntityStaffManager: React.FC = () => {
  const { language } = useTranslation();
  const c = COPY[language];
  const locale = LOCALE_MAP[language];

  const {
    entityProfile,
    staffAuditLogs,
    inviteStaffMember,
    revokeStaffMember,
  } = useEntityAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [roleLabel, setRoleLabel] = useState<EntityStaffRoleLabel>('rececao');
  const [submitting, setSubmitting] = useState(false);
  const [confirmingRevoke, setConfirmingRevoke] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!entityProfile) return null;

  const staffStatus = entityProfile.staffStatus || 'none';
  const hasOccupiedSlot = staffStatus === 'invited' || staffStatus === 'active';

  const mapStaffError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : '';
    return c.errors[msg] || c.errors.DEFAULT;
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await inviteStaffMember({ email, displayName, roleLabel });
      setEmail('');
      setDisplayName('');
      setFeedback({ type: 'ok', text: c.inviteCreated });
    } catch (err) {
      setFeedback({ type: 'err', text: mapStaffError(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevokeConfirm = async () => {
    setFeedback(null);
    setSubmitting(true);
    try {
      await revokeStaffMember();
      setConfirmingRevoke(false);
      setFeedback({ type: 'ok', text: c.accessRevoked });
    } catch (err) {
      setFeedback({ type: 'err', text: mapStaffError(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const formatLogDate = (value: unknown): string => {
    const ms = (value as { toMillis?: () => number })?.toMillis?.();
    if (!ms) return c.now;
    return new Date(ms).toLocaleString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="pt-6 border-t border-slate-200 space-y-5 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#0B2545] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#EA580C]" />
            <span>{c.title}</span>
          </h3>
          <p className="text-slate-600 mt-1">{c.subtitle}</p>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-extrabold text-[#0B2545] tabular-nums">
          {hasOccupiedSlot ? c.slotUsed : c.slotFree}
        </span>
      </div>

      {/* Explicit least-privilege matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
          <div className="font-extrabold text-emerald-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>{c.allowedTitle}</span>
          </div>
          <ul className="text-[11px] text-emerald-900/90 space-y-1 list-disc pl-4">
            {c.allowedItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
          <div className="font-extrabold text-slate-800 flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-slate-600" />
            <span>{c.blockedTitle}</span>
          </div>
          <ul className="text-[11px] text-slate-600 space-y-1 list-disc pl-4">
            {c.blockedItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`p-3 rounded-xl border font-semibold flex items-start gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Active / Invited slot */}
      {hasOccupiedSlot ? (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-sm text-[#0B2545]">
                  {entityProfile.staffDisplayName || entityProfile.staffEmail}
                </strong>
                <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-extrabold uppercase text-slate-700">
                  {entityProfile.staffRoleLabel === 'gerente' ? c.roleManager : c.roleReception}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                    staffStatus === 'active'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {staffStatus === 'active' ? c.statusActive : c.statusPending}
                </span>
              </div>
              <p className="text-slate-600 mt-1">{entityProfile.staffEmail}</p>
            </div>

            {!confirmingRevoke ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmingRevoke(true)}
                className="px-3.5 py-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-700 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <UserMinus className="w-3.5 h-3.5" />
                <span>{c.revokeBtn}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleRevokeConfirm()}
                  className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {c.confirmRevokeBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingRevoke(false)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold cursor-pointer"
                >
                  {c.cancelBtn}
                </button>
              </div>
            )}
          </div>

          {staffStatus === 'invited' && (
            <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
              {c.pendingInviteBefore} <strong>{entityProfile.staffEmail}</strong>{' '}
              {c.pendingInviteAfter}
            </p>
          )}
        </div>
      ) : (
        <form
          onSubmit={handleInviteSubmit}
          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">{c.fullNameLabel}</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={c.fullNamePlaceholder}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{c.emailLabel}</label>
              <input
                type="email"
                required
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={c.emailPlaceholder}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">{c.roleLabel}</label>
              <select
                value={roleLabel}
                onChange={(e) => setRoleLabel(e.target.value as EntityStaffRoleLabel)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="rececao">{c.roleReception}</option>
                <option value="gerente">{c.roleManager}</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4 text-orange-400" />
            <span>{submitting ? c.inviting : c.inviteBtn}</span>
          </button>
        </form>
      )}

      {/* Audit history */}
      <div className="space-y-2">
        <h4 className="font-extrabold text-[#0B2545] flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-slate-500" />
          <span>{c.historyTitle}</span>
        </h4>
        {staffAuditLogs.length === 0 ? (
          <p className="text-[11px] text-slate-500 p-3 rounded-xl border border-dashed border-slate-200">
            {c.historyEmpty}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white overflow-hidden">
            {staffAuditLogs.slice(0, 12).map((log) => (
              <div
                key={log.id}
                className="p-3 flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#0B2545]">{log.summary}</p>
                  <p className="text-slate-500">
                    {c.byPrefix} {log.actorEmail} (
                    {log.actorRole === 'owner' ? c.ownerRole : c.staffRole})
                  </p>
                </div>
                <span className="text-slate-400 tabular-nums shrink-0">
                  {formatLogDate(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
