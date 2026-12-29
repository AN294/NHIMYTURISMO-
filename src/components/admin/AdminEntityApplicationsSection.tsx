import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  addDoc,
} from 'firebase/firestore';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  UserCheck,
  XCircle,
  MessageSquareWarning,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import { useTranslation } from '../../i18n';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import type { EntityApplicationDoc, EntityApplicationStatus } from '../../types';

interface AdminEntityApplicationsSectionProps {
  onAcceptForInvite: (app: EntityApplicationDoc) => void;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
  /** Incremented by parent after a pre-filled invite successfully approves an application */
  refreshSignal?: number;
}

export async function markEntityApplicationApproved(params: {
  application: EntityApplicationDoc;
  linkedEntityId: string;
  adminUid: string;
  adminEmail: string;
  adminName: string;
  adminLevel: number;
}): Promise<void> {
  const { application, linkedEntityId, adminUid, adminEmail, adminName, adminLevel } = params;
  const path = `entityApplications/${application.id}`;
  await updateDoc(doc(db, 'entityApplications', application.id), {
    entityName: application.entityName,
    category: application.category,
    provinceId: application.provinceId,
    municipality: application.municipality,
    contactName: application.contactName,
    contactEmail: application.contactEmail,
    contactPhone: application.contactPhone,
    message: application.message,
    status: 'approved',
    linkedEntityId,
    reviewNote: application.reviewNote || '',
    reviewedByUid: adminUid,
    reviewedAtMs: Date.now(),
    createdAt: application.createdAt,
    updatedAt: serverTimestamp(),
  });
  try {
    await addDoc(collection(db, 'adminAuditLogs'), {
      actorUid: adminUid,
      actorEmail: adminEmail,
      actorName: adminName,
      actorLevel: adminLevel,
      action: 'ENTITY_APPLICATION_APPROVED',
      targetType: 'entity_application',
      targetId: application.id,
      summary: `Candidatura aprovada e ligada à entidade ${linkedEntityId} (${application.entityName})`,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Do not mask successful approval if audit log write fails
  }
}

export const AdminEntityApplicationsSection: React.FC<AdminEntityApplicationsSectionProps> = ({
  onAcceptForInvite,
  onToast,
  onError,
  refreshSignal = 0,
}) => {
  const { adminMember, twoFactorVerified } = useAdminAuth();
  const { language } = useTranslation();
  const canManage = Boolean(adminMember && adminMember.level <= 2 && twoFactorVerified);

  const [applications, setApplications] = useState<EntityApplicationDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | EntityApplicationStatus>('pending');
  const [actionTarget, setActionTarget] = useState<{
    app: EntityApplicationDoc;
    mode: 'rejected' | 'needs_changes';
  } | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const copy = {
    pt: {
      eyebrow: 'Onboarding de Entidades',
      title: 'Candidaturas recebidas',
      desc: 'Nenhuma candidatura fica pública automaticamente. Aceitar abre o formulário de convite único (72h) já pré-preenchido.',
      refresh: 'Atualizar',
      all: 'Todas',
      pending: 'Pendentes',
      needs_changes: 'Pedir correções',
      approved: 'Aprovadas',
      rejected: 'Rejeitadas',
      empty: 'Nenhuma candidatura encontrada para este filtro.',
      acceptBtn: 'Aceitar e criar convite',
      changesBtn: 'Pedir correções',
      rejectBtn: 'Rejeitar',
      linkedPrefix: 'Entidade criada:',
      reasonRequired: 'Indique um motivo (mínimo 3 caracteres).',
      rejectTitle: 'Rejeitar candidatura',
      changesTitle: 'Pedir correções à candidatura',
      reasonLabel: 'Motivo / nota interna (obrigatório)',
      cancel: 'Cancelar',
      confirm: 'Confirmar',
      toastRejected: 'Candidatura rejeitada com motivo registado.',
      toastChanges: 'Pedido de correções registado.',
      restricted: 'Gestão de candidaturas restrita a Administradores Nível 1 e 2 com 2FA verificado.',
    },
    en: {
      eyebrow: 'Entity Onboarding',
      title: 'Received applications',
      desc: 'No application becomes public automatically. Accepting opens the pre-filled 72h single-use invite flow.',
      refresh: 'Refresh',
      all: 'All',
      pending: 'Pending',
      needs_changes: 'Needs changes',
      approved: 'Approved',
      rejected: 'Rejected',
      empty: 'No applications found for this filter.',
      acceptBtn: 'Accept & create invite',
      changesBtn: 'Request changes',
      rejectBtn: 'Reject',
      linkedPrefix: 'Linked entity:',
      reasonRequired: 'Provide a reason (minimum 3 characters).',
      rejectTitle: 'Reject application',
      changesTitle: 'Request application changes',
      reasonLabel: 'Reason / review note (required)',
      cancel: 'Cancel',
      confirm: 'Confirm',
      toastRejected: 'Application rejected with recorded reason.',
      toastChanges: 'Change request recorded.',
      restricted: 'Application review is restricted to Level 1 and Level 2 admins with verified 2FA.',
    },
    fr: {
      eyebrow: 'Intégration d’entités',
      title: 'Candidatures reçues',
      desc: 'Aucune candidature ne devient publique automatiquement. Accepter ouvre le formulaire d’invitation unique (72h) pré-rempli.',
      refresh: 'Actualiser',
      all: 'Toutes',
      pending: 'En attente',
      needs_changes: 'Corrections',
      approved: 'Approuvées',
      rejected: 'Rejetées',
      empty: 'Aucune candidature trouvée pour ce filtre.',
      acceptBtn: 'Accepter & créer invitation',
      changesBtn: 'Demander corrections',
      rejectBtn: 'Rejeter',
      linkedPrefix: 'Entité liée :',
      reasonRequired: 'Indiquez un motif (3 caractères minimum).',
      rejectTitle: 'Rejeter la candidature',
      changesTitle: 'Demander des corrections',
      reasonLabel: 'Motif / note interne (obligatoire)',
      cancel: 'Annuler',
      confirm: 'Confirmer',
      toastRejected: 'Candidature rejetée avec motif enregistré.',
      toastChanges: 'Demande de corrections enregistrée.',
      restricted: 'La gestion des candidatures est réservée aux administrateurs Niveau 1 et 2 avec 2FA vérifiée.',
    },
  }[language];

  const loadApplications = async () => {
    if (!canManage) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, 'entityApplications'),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const snap = await getDocs(q);
      setApplications(
        snap.docs.map((d) => ({ ...(d.data() as Omit<EntityApplicationDoc, 'id'>), id: d.id }))
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load entity applications.';
      try {
        handleFirestoreError(err, OperationType.LIST, 'entityApplications');
      } catch {
        // Logged via structured helper
      }
      onError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadApplications();
  }, [canManage, refreshSignal]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return applications;
    return applications.filter((a) => a.status === statusFilter);
  }, [applications, statusFilter]);

  const pendingCount = useMemo(
    () => applications.filter((a) => a.status === 'pending').length,
    [applications]
  );

  const provinceName = (id: string) => ANGOLA_PROVINCES.find((p) => p.id === id)?.name || id;

  const statusBadge = (status: EntityApplicationStatus) => {
    if (status === 'approved') return 'bg-emerald-100 text-emerald-900 border-emerald-200';
    if (status === 'rejected') return 'bg-red-100 text-red-900 border-red-200';
    if (status === 'needs_changes') return 'bg-amber-100 text-amber-900 border-amber-200';
    return 'bg-blue-100 text-blue-900 border-blue-200';
  };

  const handleConfirmReview = async () => {
    if (!actionTarget || !adminMember || !canManage) return;
    const cleanNote = reviewNote.trim().slice(0, 500);
    if (cleanNote.length < 3) {
      onError(copy.reasonRequired);
      return;
    }
    const { app, mode } = actionTarget;
    setBusyId(app.id);
    try {
      await updateDoc(doc(db, 'entityApplications', app.id), {
        entityName: app.entityName,
        category: app.category,
        provinceId: app.provinceId,
        municipality: app.municipality,
        contactName: app.contactName,
        contactEmail: app.contactEmail,
        contactPhone: app.contactPhone,
        message: app.message,
        status: mode,
        reviewNote: cleanNote,
        reviewedByUid: adminMember.uid,
        reviewedAtMs: Date.now(),
        createdAt: app.createdAt,
        updatedAt: serverTimestamp(),
      });
      try {
        await addDoc(collection(db, 'adminAuditLogs'), {
          actorUid: adminMember.uid,
          actorEmail: adminMember.email,
          actorName: adminMember.displayName || adminMember.email,
          actorLevel: adminMember.level,
          action: mode === 'rejected' ? 'ENTITY_APPLICATION_REJECTED' : 'ENTITY_APPLICATION_NEEDS_CHANGES',
          targetType: 'entity_application',
          targetId: app.id,
          summary: `${mode === 'rejected' ? 'Candidatura rejeitada' : 'Correções pedidas'} (${app.entityName}): ${cleanNote}`,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Ignore audit fallback failure
      }
      onToast(mode === 'rejected' ? copy.toastRejected : copy.toastChanges);
      setActionTarget(null);
      setReviewNote('');
      await loadApplications();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Update failed.';
      try {
        handleFirestoreError(err, OperationType.UPDATE, `entityApplications/${app.id}`);
      } catch {
        // Logged via structured helper
      }
      onError(msg);
    } finally {
      setBusyId(null);
    }
  };

  if (!canManage) {
    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm text-xs text-slate-600">
        {copy.restricted}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C] flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5" />
            <span>{copy.eyebrow}</span>
            {pendingCount > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full bg-orange-100 text-[#EA580C] text-[10px] font-extrabold">
                {pendingCount}
              </span>
            )}
          </span>
          <h3 className="text-base font-extrabold text-[#0B2545] mt-0.5">{copy.title}</h3>
          <p className="text-slate-500 mt-0.5">{copy.desc}</p>
        </div>

        <button
          type="button"
          onClick={() => void loadApplications()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{copy.refresh}</span>
        </button>
      </div>

      {/* Status filter */}
      <div className="flex flex-wrap gap-1.5">
        {(['pending', 'needs_changes', 'approved', 'rejected', 'all'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-xl font-bold border transition-colors cursor-pointer ${
              statusFilter === st
                ? 'bg-[#0B2545] text-white border-[#0B2545]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {copy[st]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-center">
          {copy.empty}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const actionable = app.status === 'pending' || app.status === 'needs_changes';
            return (
              <div
                key={app.id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm text-[#0B2545]">{app.entityName}</strong>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge(app.status)}`}
                      >
                        {copy[app.status]}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-800">
                        {app.category}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#EA580C]" />
                        {provinceName(app.provinceId)} · {app.municipality}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="w-3 h-3 text-slate-500" />
                        {app.contactName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3 h-3 text-slate-500" />
                        {app.contactEmail}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-500" />
                        {app.contactPhone}
                      </span>
                    </div>
                  </div>
                </div>

                {app.message && (
                  <p className="text-[11px] text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5 leading-relaxed">
                    {app.message}
                  </p>
                )}

                {app.reviewNote && (
                  <div className="text-[11px] text-amber-950 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                    <strong>Nota:</strong> {app.reviewNote}
                  </div>
                )}

                {app.linkedEntityId && (
                  <div className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5 font-semibold inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      {copy.linkedPrefix} <code>{app.linkedEntityId}</code>
                    </span>
                  </div>
                )}

                {actionable && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busyId === app.id}
                      onClick={() => onAcceptForInvite(app)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{copy.acceptBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === app.id}
                      onClick={() => {
                        setActionTarget({ app, mode: 'needs_changes' });
                        setReviewNote('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold cursor-pointer"
                    >
                      <MessageSquareWarning className="w-3.5 h-3.5" />
                      <span>{copy.changesBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === app.id}
                      onClick={() => {
                        setActionTarget({ app, mode: 'rejected' });
                        setReviewNote('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-100 hover:bg-red-200 text-red-900 font-bold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{copy.rejectBtn}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Mandatory Reason Modal for Reject / Request Changes */}
      {actionTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setActionTarget(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-[#0B2545] font-extrabold text-sm">
              <AlertTriangle className="w-4 h-4 text-[#EA580C]" />
              <span>
                {actionTarget.mode === 'rejected' ? copy.rejectTitle : copy.changesTitle}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 font-semibold">
              {actionTarget.app.entityName}
            </p>
            <label className="block space-y-1">
              <span className="font-bold text-slate-700">{copy.reasonLabel}</span>
              <textarea
                rows={3}
                maxLength={500}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0B2545] focus:outline-none resize-none"
              />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                disabled={busyId === actionTarget.app.id}
                onClick={() => void handleConfirmReview()}
                className={`px-4 py-2 rounded-xl text-white font-bold cursor-pointer ${
                  actionTarget.mode === 'rejected'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {copy.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
