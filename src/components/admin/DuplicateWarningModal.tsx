import { useEffect, useRef, type FC } from 'react';
import { AlertTriangle, Building2, ShieldAlert, X } from 'lucide-react';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { DuplicateMatchReason, DuplicateMatchResult } from '../../lib/duplicateDetection';
import { useTranslation } from '../../i18n';
import { Language } from '../../types';

interface DuplicateWarningModalProps {
  mode: 'create' | 'edit';
  candidateName: string;
  matches: DuplicateMatchResult[];
  submitting: boolean;
  onCancel: () => void;
  onConfirmProceed: () => void;
}

const REASON_LABELS: Record<Language, Record<DuplicateMatchReason, string>> = {
  pt: {
    same_name_province_category: 'Mesmo nome + província + categoria',
    similar_name_province_category: 'Nome muito semelhante na mesma província e categoria',
    same_name_province: 'Mesmo nome na mesma província (categoria diferente)',
    same_phone: 'Mesmo número de telefone',
    same_email: 'Mesmo e-mail da entidade',
  },
  en: {
    same_name_province_category: 'Same name + province + category',
    similar_name_province_category: 'Very similar name in the same province and category',
    same_name_province: 'Same name in the same province (different category)',
    same_phone: 'Same phone number',
    same_email: 'Same entity e-mail',
  },
  fr: {
    same_name_province_category: 'Même nom + province + catégorie',
    similar_name_province_category: 'Nom très similaire dans la même province et catégorie',
    same_name_province: 'Même nom dans la même province (catégorie différente)',
    same_phone: 'Même numéro de téléphone',
    same_email: 'Même e-mail de l’entité',
  },
};

const COPY: Record<
  Language,
  {
    eyebrow: string;
    headingOne: string;
    headingMany: string;
    introCreate: (name: string) => string;
    introEdit: (name: string) => string;
    close: string;
    province: string;
    category: string;
    municipality: string;
    phone: string;
    email: string;
    status: string;
    suspended: string;
    active: string;
    auditNoticeBefore: string;
    auditNoticeAfter: string;
    cancelBtn: string;
    saving: string;
    confirmCreate: string;
    confirmEdit: string;
  }
> = {
  pt: {
    eyebrow: 'Deteção determinística de duplicados',
    headingOne: 'entidade semelhante encontrada',
    headingMany: 'entidades semelhantes encontradas',
    introCreate: (name) =>
      `Antes de criar “${name}”, revê os registos existentes abaixo para evitar duplicações no diretório.`,
    introEdit: (name) =>
      `Antes de guardar alterações em “${name}”, revê os registos existentes abaixo para evitar duplicações no diretório.`,
    close: 'Fechar',
    province: 'Província',
    category: 'Categoria',
    municipality: 'Município',
    phone: 'Tel.',
    email: 'E-mail',
    status: 'Estado',
    suspended: 'Suspensa',
    active: 'Ativa',
    auditNoticeBefore: 'Se confirmares prosseguir conscientemente, a ação ficará registada em',
    auditNoticeAfter: 'com os IDs das entidades semelhantes para auditoria.',
    cancelBtn: 'Cancelar e rever',
    saving: 'A guardar...',
    confirmCreate: 'Confirmar e criar mesmo assim',
    confirmEdit: 'Confirmar e guardar alterações',
  },
  en: {
    eyebrow: 'Deterministic duplicate detection',
    headingOne: 'similar entity found',
    headingMany: 'similar entities found',
    introCreate: (name) =>
      `Before creating “${name}”, review the existing records below to avoid duplicates in the directory.`,
    introEdit: (name) =>
      `Before saving changes to “${name}”, review the existing records below to avoid duplicates in the directory.`,
    close: 'Close',
    province: 'Province',
    category: 'Category',
    municipality: 'Municipality',
    phone: 'Phone',
    email: 'E-mail',
    status: 'Status',
    suspended: 'Suspended',
    active: 'Active',
    auditNoticeBefore: 'If you confirm proceeding knowingly, the action will be logged in',
    auditNoticeAfter: 'with the IDs of the similar entities for auditing.',
    cancelBtn: 'Cancel and review',
    saving: 'Saving...',
    confirmCreate: 'Confirm and create anyway',
    confirmEdit: 'Confirm and save changes',
  },
  fr: {
    eyebrow: 'Détection déterministe des doublons',
    headingOne: 'entité similaire trouvée',
    headingMany: 'entités similaires trouvées',
    introCreate: (name) =>
      `Avant de créer « ${name} », vérifiez les fiches existantes ci-dessous pour éviter les doublons dans l’annuaire.`,
    introEdit: (name) =>
      `Avant d’enregistrer les modifications sur « ${name} », vérifiez les fiches existantes ci-dessous pour éviter les doublons dans l’annuaire.`,
    close: 'Fermer',
    province: 'Province',
    category: 'Catégorie',
    municipality: 'Municipalité',
    phone: 'Tél.',
    email: 'E-mail',
    status: 'Statut',
    suspended: 'Suspendue',
    active: 'Active',
    auditNoticeBefore: 'Si vous confirmez poursuivre en connaissance de cause, l’action sera enregistrée dans',
    auditNoticeAfter: 'avec les identifiants des entités similaires pour audit.',
    cancelBtn: 'Annuler et vérifier',
    saving: 'Enregistrement...',
    confirmCreate: 'Confirmer et créer quand même',
    confirmEdit: 'Confirmer et enregistrer',
  },
};

export const DuplicateWarningModal: FC<DuplicateWarningModalProps> = ({
  mode,
  candidateName,
  matches,
  submitting,
  onCancel,
  onConfirmProceed,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];
  const reasonLabels = REASON_LABELS[language];
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    cancelBtnRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [submitting, onCancel]);

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="duplicate-warning-modal-title"
      onClick={() => {
        if (!submitting) onCancel();
      }}
    >
      <div
        className="bg-white rounded-3xl border border-amber-300 shadow-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                {c.eyebrow}
              </span>
              <h2
                id="duplicate-warning-modal-title"
                className="text-base font-extrabold text-[#0B2545] mt-0.5"
              >
                {matches.length} {matches.length === 1 ? c.headingOne : c.headingMany}
              </h2>
              <p className="text-slate-600 mt-1">
                {mode === 'create' ? c.introCreate(candidateName) : c.introEdit(candidateName)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer disabled:opacity-50"
            aria-label={c.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {matches.map((match) => {
            const ent = match.entity;
            const provName =
              ANGOLA_PROVINCES.find((p) => p.id === ent.primaryProvinceId)?.name ||
              ent.primaryProvinceId;
            return (
              <div
                key={ent.id}
                className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-extrabold text-[#0B2545]">
                    <Building2 className="w-3.5 h-3.5 text-[#EA580C]" />
                    <span>{ent.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-600">ID: {ent.id}</span>
                </div>
                <div className="text-[11px] text-slate-700 flex flex-wrap gap-x-3 gap-y-0.5">
                  <span>
                    {c.province}: <strong>{provName}</strong>
                  </span>
                  <span>
                    {c.category}: <strong>{ent.category}</strong>
                  </span>
                  {ent.municipality && (
                    <span>
                      {c.municipality}: {ent.municipality}
                    </span>
                  )}
                  {ent.contactPhone && (
                    <span>
                      {c.phone}: {ent.contactPhone}
                    </span>
                  )}
                  {ent.entityEmail && (
                    <span>
                      {c.email}: {ent.entityEmail}
                    </span>
                  )}
                  <span>
                    {c.status}: <strong>{ent.isActive === false ? c.suspended : c.active}</strong>
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {match.reasons.map((reason) => (
                    <span
                      key={reason}
                      className="px-2 py-0.5 rounded bg-amber-200/80 text-amber-950 text-[10px] font-bold"
                    >
                      {reasonLabels[reason]}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-[#0B2545] shrink-0 mt-0.5" />
          <span>
            {c.auditNoticeBefore} <strong>adminAuditLogs</strong> {c.auditNoticeAfter}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            {c.cancelBtn}
          </button>
          <button
            type="button"
            onClick={onConfirmProceed}
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold cursor-pointer disabled:opacity-60"
          >
            {submitting ? c.saving : mode === 'create' ? c.confirmCreate : c.confirmEdit}
          </button>
        </div>
      </div>
    </div>
  );
};
