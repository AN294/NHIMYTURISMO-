import React from 'react';
import {
  computeEntityProfileChecklist,
  type ChecklistTargetTab,
} from '../../lib/entityFaseCHelpers';
import { useTranslation } from '../../i18n';
import type { EntityCatalogItemDoc, EntityProfileDoc, Language } from '../../types';
import { ArrowRight, CheckCircle2, Circle, Lock } from 'lucide-react';

interface ProfileChecklistCardProps {
  entityProfile: EntityProfileDoc;
  catalogItems: EntityCatalogItemDoc[];
  isStaffMember: boolean;
  onJumpToTab: (tab: ChecklistTargetTab) => void;
}

const COPY: Record<
  Language,
  {
    ariaSection: string;
    title: string;
    subtitle: (done: number, total: number) => string;
    completeStatus: string;
    inProgressStatus: string;
    ownerOnlyTitle: string;
    ownerBadge: string;
    reviewBtn: string;
    completeBtn: string;
  }
> = {
  pt: {
    ariaSection: 'Checklist de completude do perfil',
    title: 'Completude do Perfil',
    subtitle: (d, t) =>
      `${d} de ${t} critérios concluídos — calculado apenas com os dados reais gravados no perfil e catálogo.`,
    completeStatus: 'Perfil completo',
    inProgressStatus: 'Em preenchimento',
    ownerOnlyTitle: 'Apenas o proprietário pode editar este item',
    ownerBadge: 'Proprietário',
    reviewBtn: 'Rever',
    completeBtn: 'Completar',
  },
  en: {
    ariaSection: 'Profile completeness checklist',
    title: 'Profile Completeness',
    subtitle: (d, t) =>
      `${d} of ${t} criteria completed — calculated solely from real data saved in your profile and catalog.`,
    completeStatus: 'Profile complete',
    inProgressStatus: 'In progress',
    ownerOnlyTitle: 'Only the owner can edit this item',
    ownerBadge: 'Owner',
    reviewBtn: 'Review',
    completeBtn: 'Complete',
  },
  fr: {
    ariaSection: 'Liste de contrôle de complétude du profil',
    title: 'Complétude du Profil',
    subtitle: (d, t) =>
      `${d} sur ${t} critères remplis — calculé uniquement à partir des données réelles enregistrées dans le profil et le catalogue.`,
    completeStatus: 'Profil complet',
    inProgressStatus: 'En cours',
    ownerOnlyTitle: 'Seul le propriétaire peut modifier cet élément',
    ownerBadge: 'Propriétaire',
    reviewBtn: 'Vérifier',
    completeBtn: 'Compléter',
  },
};

export const ProfileChecklistCard: React.FC<ProfileChecklistCardProps> = ({
  entityProfile,
  catalogItems,
  isStaffMember,
  onJumpToTab,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];

  const summary = computeEntityProfileChecklist(entityProfile, catalogItems, language);
  const allDone = summary.completedCount === summary.totalCount;

  return (
    <section
      aria-label={c.ariaSection}
      className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-2xs space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-extrabold text-[#0B2545]">{c.title}</h2>
          <p className="text-xs text-slate-600">
            {c.subtitle(summary.completedCount, summary.totalCount)}
          </p>
        </div>

        <div className="text-right shrink-0">
          <span
            className={`text-2xl sm:text-3xl font-black tabular-nums ${
              allDone ? 'text-emerald-700' : 'text-[#0B2545]'
            }`}
          >
            {summary.percent}%
          </span>
          <span className="block text-[11px] font-bold text-slate-500">
            {allDone ? c.completeStatus : c.inProgressStatus}
          </span>
        </div>
      </div>

      {/* Fixed-height progress bar to prevent layout shifts */}
      <div
        className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden"
        role="progressbar"
        aria-valuenow={summary.percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            allDone ? 'bg-emerald-600' : 'bg-[#EA580C]'
          }`}
          style={{ width: `${summary.percent}%` }}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {summary.items.map((item) => {
          const lockedForStaff = isStaffMember && item.ownerOnly;
          return (
            <div
              key={item.id}
              className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                item.completed
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {item.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p
                    className={`font-bold leading-snug ${
                      item.completed ? 'text-emerald-950' : 'text-[#0B2545]'
                    }`}
                  >
                    {item.label}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5 truncate">{item.detail}</p>
                </div>
              </div>

              {lockedForStaff ? (
                <span
                  title={c.ownerOnlyTitle}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-200/70 text-slate-600 text-[10px] font-bold shrink-0"
                >
                  <Lock className="w-3 h-3" />
                  <span>{c.ownerBadge}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onJumpToTab(item.targetTab)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${
                    item.completed
                      ? 'bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-100/60'
                      : 'bg-[#0B2545] text-white hover:bg-[#133E87]'
                  }`}
                >
                  <span>{item.completed ? c.reviewBtn : c.completeBtn}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
