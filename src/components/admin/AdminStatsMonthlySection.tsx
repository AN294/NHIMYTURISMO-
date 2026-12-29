import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Eye,
  Info,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { EntityProfileDoc, Language, StatsMonthlyDoc } from '../../types';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import {
  computeStatsMonthlyPreview,
  StatsMonthlyPreview,
} from '../../lib/statsMonthly';
import { getPreviousPeriodKey, isValidPeriodKey } from '../../lib/monthlyClosing';
import { ANGOLA_PROVINCES } from '../../data/angolaData';

interface AdminStatsMonthlySectionProps {
  entities: EntityProfileDoc[];
  language: Language;
  onToast: (msg: string) => void;
  onError: (err: unknown) => void;
  onSnapshotSaved?: (saved: StatsMonthlyDoc) => void;
}

const COPY: Record<
  Language,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    periodLabel: string;
    loadBtn: string;
    computeBtn: string;
    computingBtn: string;
    noSnapshotTitle: string;
    noSnapshotDesc: string;
    savedSnapshotBadge: string;
    generatedBy: (name: string, dateStr: string) => string;
    searchesLabel: string;
    newTouristsLabel: string;
    completedBookingsLabel: string;
    verifiedReviewsLabel: string;
    closingsSubmittedLabel: string;
    systemVsDeclaredTitle: string;
    systemSuggestedLabel: string;
    effectiveDeclaredLabel: string;
    bookingsShort: string;
    unitsShort: string;
    revenueLabel: string;
    selfDeclaredBadge: string;
    selfDeclaredDisclaimer: string;
    completedOnlyNotice: string;
    truncatedWarning: (sources: string) => string;
    previewTitle: string;
    previewSubtitle: (period: string) => string;
    colMetric: string;
    colPrevious: string;
    colProposed: string;
    confirmSaveBtn: string;
    savingBtn: string;
    cancelBtn: string;
    savedToast: (period: string) => string;
    noPreviousSnapshot: string;
    byProvinceTitle: string;
    byCategoryTitle: string;
    colProvince: string;
    colCategory: string;
    colSearches: string;
    colCompleted: string;
    colReviews: string;
    colRevenue: string;
    emptyBreakdown: string;
    closeAria: string;
  }
> = {
  pt: {
    eyebrow: 'Fase 2 · Agregados Mensais (statsMonthly)',
    title: 'Estatísticas Mensais Consolidadas (Manual)',
    subtitle:
      'Calcula e grava o resumo mensal idempotente (YYYY-MM) com base apenas em dados reais. Nunca conta reservas pendentes, confirmadas ou canceladas.',
    periodLabel: 'Período (YYYY-MM)',
    loadBtn: 'Carregar',
    computeBtn: 'Calcular / Atualizar statsMonthly',
    computingBtn: 'A calcular prévia...',
    noSnapshotTitle: 'Ainda sem snapshot gravado para este mês.',
    noSnapshotDesc:
      'Clica em "Calcular / Atualizar statsMonthly" para gerar uma prévia antes de gravar.',
    savedSnapshotBadge: 'Snapshot gravado',
    generatedBy: (name, d) => `Gerado por ${name} em ${d}`,
    searchesLabel: 'Pesquisas anónimas',
    newTouristsLabel: 'Novos turistas',
    completedBookingsLabel: 'Reservas concluídas',
    verifiedReviewsLabel: 'Avaliações verificadas',
    closingsSubmittedLabel: 'Fechos entregues',
    systemVsDeclaredTitle: 'Fechos mensais: Sugerido pelo sistema vs. Declarado/Corrigido',
    systemSuggestedLabel: 'Sugerido pelo sistema (reservas concluídas)',
    effectiveDeclaredLabel: 'Efetivo declarado / corrigido pela entidade',
    bookingsShort: 'reservas',
    unitsShort: 'noites/serviços',
    revenueLabel: 'Faturação declarada',
    selfDeclaredBadge: 'Autodeclarado · Não auditado',
    selfDeclaredDisclaimer:
      'A faturação abaixo corresponde aos valores autodeclarados pelas entidades (ou corrigidos administrativamente) e não é auditada financeiramente pela plataforma.',
    completedOnlyNotice:
      'Regra de integridade ativa: apenas reservas com estado "completed" entram nos totais.',
    truncatedWarning: (s) =>
      `Atenção: uma ou mais coleções atingiram o limite de leitura (${s}). Os totais podem estar truncados.`,
    previewTitle: 'Prévia antes de gravar statsMonthly',
    previewSubtitle: (p) => `Comparação idempotente para o período ${p}. Nada foi gravado ainda.`,
    colMetric: 'Indicador',
    colPrevious: 'Anterior gravado',
    colProposed: 'Novo proposto',
    confirmSaveBtn: 'Confirmar e gravar snapshot',
    savingBtn: 'A gravar...',
    cancelBtn: 'Cancelar',
    savedToast: (p) => `Snapshot statsMonthly/${p} gravado com sucesso e auditado.`,
    noPreviousSnapshot: 'Sem registo anterior',
    byProvinceTitle: 'Detalhe por província',
    byCategoryTitle: 'Detalhe por categoria',
    colProvince: 'Província',
    colCategory: 'Categoria',
    colSearches: 'Pesquisas',
    colCompleted: 'Concluídas',
    colReviews: 'Avaliações',
    colRevenue: 'Fat. decl. (AOA)',
    emptyBreakdown: 'Sem atividade registada neste período.',
    closeAria: 'Fechar prévia',
  },
  en: {
    eyebrow: 'Phase 2 · Monthly Aggregates (statsMonthly)',
    title: 'Consolidated Monthly Statistics (Manual)',
    subtitle:
      'Computes and saves an idempotent monthly snapshot (YYYY-MM) strictly from real data. Pending, confirmed, or cancelled bookings are never counted.',
    periodLabel: 'Period (YYYY-MM)',
    loadBtn: 'Load',
    computeBtn: 'Compute / Refresh statsMonthly',
    computingBtn: 'Computing preview...',
    noSnapshotTitle: 'No snapshot saved for this month yet.',
    noSnapshotDesc:
      'Click "Compute / Refresh statsMonthly" to preview the totals before saving.',
    savedSnapshotBadge: 'Saved snapshot',
    generatedBy: (name, d) => `Generated by ${name} on ${d}`,
    searchesLabel: 'Anonymous searches',
    newTouristsLabel: 'New tourists',
    completedBookingsLabel: 'Completed bookings',
    verifiedReviewsLabel: 'Verified reviews',
    closingsSubmittedLabel: 'Closings submitted',
    systemVsDeclaredTitle: 'Monthly closings: System-suggested vs. Declared/Corrected',
    systemSuggestedLabel: 'System-suggested (completed bookings)',
    effectiveDeclaredLabel: 'Effective entity-declared / admin-corrected',
    bookingsShort: 'bookings',
    unitsShort: 'nights/services',
    revenueLabel: 'Declared revenue',
    selfDeclaredBadge: 'Self-declared · Non-audited',
    selfDeclaredDisclaimer:
      'Declared revenue below reflects values self-declared by entities (or administratively corrected) and is not financially audited by the platform.',
    completedOnlyNotice:
      'Integrity rule active: only bookings with status "completed" are included.',
    truncatedWarning: (s) =>
      `Warning: one or more collections hit the read cap (${s}). Totals may be truncated.`,
    previewTitle: 'Preview before saving statsMonthly',
    previewSubtitle: (p) => `Idempotent comparison for ${p}. Nothing has been written yet.`,
    colMetric: 'Metric',
    colPrevious: 'Previous saved',
    colProposed: 'New proposed',
    confirmSaveBtn: 'Confirm and save snapshot',
    savingBtn: 'Saving...',
    cancelBtn: 'Cancel',
    savedToast: (p) => `Snapshot statsMonthly/${p} saved and audited.`,
    noPreviousSnapshot: 'No prior record',
    byProvinceTitle: 'Breakdown by province',
    byCategoryTitle: 'Breakdown by category',
    colProvince: 'Province',
    colCategory: 'Category',
    colSearches: 'Searches',
    colCompleted: 'Completed',
    colReviews: 'Reviews',
    colRevenue: 'Decl. rev. (AOA)',
    emptyBreakdown: 'No activity recorded for this period.',
    closeAria: 'Close preview',
  },
  fr: {
    eyebrow: 'Phase 2 · Agrégats Mensuels (statsMonthly)',
    title: 'Statistiques Mensuelles Consolidées (Manuel)',
    subtitle:
      'Calcule et enregistre un résumé mensuel idempotent (YYYY-MM) uniquement à partir de données réelles. Les réservations en attente, confirmées ou annulées ne sont jamais comptées.',
    periodLabel: 'Période (YYYY-MM)',
    loadBtn: 'Charger',
    computeBtn: 'Calculer / Mettre à jour statsMonthly',
    computingBtn: 'Calcul de l’aperçu...',
    noSnapshotTitle: 'Aucun snapshot enregistré pour ce mois.',
    noSnapshotDesc:
      'Cliquez sur « Calculer / Mettre à jour statsMonthly » pour prévisualiser avant d’enregistrer.',
    savedSnapshotBadge: 'Snapshot enregistré',
    generatedBy: (name, d) => `Généré par ${name} le ${d}`,
    searchesLabel: 'Recherches anonymes',
    newTouristsLabel: 'Nouveaux touristes',
    completedBookingsLabel: 'Réservations terminées',
    verifiedReviewsLabel: 'Avis vérifiés',
    closingsSubmittedLabel: 'Clôtures soumises',
    systemVsDeclaredTitle: 'Clôtures mensuelles : Suggéré par le système vs. Déclaré/Corrigé',
    systemSuggestedLabel: 'Suggéré par le système (réservations terminées)',
    effectiveDeclaredLabel: 'Effectif déclaré / corrigé par l’établissement',
    bookingsShort: 'réservations',
    unitsShort: 'nuits/services',
    revenueLabel: 'Revenu déclaré',
    selfDeclaredBadge: 'Autodéclaré · Non audité',
    selfDeclaredDisclaimer:
      'Le revenu déclaré ci-dessous correspond aux montants autodéclarés par les établissements (ou corrigés administrativement) et n’est pas audité financièrement par la plateforme.',
    completedOnlyNotice:
      'Règle d’intégrité active : seules les réservations au statut « completed » sont comptabilisées.',
    truncatedWarning: (s) =>
      `Attention : une ou plusieurs collections ont atteint la limite de lecture (${s}). Les totaux peuvent être tronqués.`,
    previewTitle: 'Aperçu avant enregistrement statsMonthly',
    previewSubtitle: (p) => `Comparaison idempotente pour ${p}. Rien n’a encore été écrit.`,
    colMetric: 'Indicateur',
    colPrevious: 'Précédent enregistré',
    colProposed: 'Nouveau proposé',
    confirmSaveBtn: 'Confirmer et enregistrer',
    savingBtn: 'Enregistrement...',
    cancelBtn: 'Annuler',
    savedToast: (p) => `Snapshot statsMonthly/${p} enregistré et audité.`,
    noPreviousSnapshot: 'Aucun enregistrement antérieur',
    byProvinceTitle: 'Détail par province',
    byCategoryTitle: 'Détail par catégorie',
    colProvince: 'Province',
    colCategory: 'Catégorie',
    colSearches: 'Recherches',
    colCompleted: 'Terminées',
    colReviews: 'Avis',
    colRevenue: 'Rev. décl. (AOA)',
    emptyBreakdown: 'Aucune activité enregistrée pour cette période.',
    closeAria: 'Fermer l’aperçu',
  },
};

const formatAoa = (value: number, locale: string) =>
  `${Math.round(Number(value) || 0).toLocaleString(locale)} Kz`;

const formatDateTime = (ms: number | undefined, locale: string) => {
  if (!ms) return '—';
  try {
    return new Date(ms).toLocaleString(locale, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
};

export const AdminStatsMonthlySection: React.FC<AdminStatsMonthlySectionProps> = ({
  entities,
  language,
  onToast,
  onError,
  onSnapshotSaved,
}) => {
  const { adminMember, fetchStatsMonthlySnapshot, saveStatsMonthlyWithAudit } = useAdminAuth();
  const c = COPY[language] || COPY.pt;
  const locale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';

  const defaultPeriod = getPreviousPeriodKey();
  const [periodKey, setPeriodKey] = useState<string>(defaultPeriod);
  const [snapshot, setSnapshot] = useState<StatsMonthlyDoc | null>(null);
  const [loadingSnapshot, setLoadingSnapshot] = useState(false);
  const [computing, setComputing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<StatsMonthlyPreview | null>(null);

  const loadSnapshot = async (targetPeriod: string) => {
    if (!isValidPeriodKey(targetPeriod)) return;
    setLoadingSnapshot(true);
    try {
      const docData = await fetchStatsMonthlySnapshot(targetPeriod);
      setSnapshot(docData);
    } catch (err) {
      onError(err);
    } finally {
      setLoadingSnapshot(false);
    }
  };

  useEffect(() => {
    void loadSnapshot(defaultPeriod);
  }, []);

  const handleComputePreview = async () => {
    if (!adminMember || !isValidPeriodKey(periodKey)) return;
    setComputing(true);
    try {
      const nextPreview = await computeStatsMonthlyPreview({
        periodKey,
        entities,
        actorUid: adminMember.uid,
        actorName: adminMember.displayName || adminMember.email || 'Admin',
      });
      setPreview(nextPreview);
    } catch (err) {
      onError(err);
    } finally {
      setComputing(false);
    }
  };

  const handleConfirmSave = async () => {
    if (!preview) return;
    setSaving(true);
    try {
      await saveStatsMonthlyWithAudit(preview.proposed);
      setSnapshot(preview.proposed);
      onSnapshotSaved?.(preview.proposed);
      const savedPeriod = preview.periodKey;
      setPreview(null);
      onToast(c.savedToast(savedPeriod));
    } catch (err) {
      onError(err);
    } finally {
      setSaving(false);
    }
  };

  const provinceNameMap = new Map(ANGOLA_PROVINCES.map((p) => [p.id, p.name]));

  const provinceRows = snapshot ? Object.entries(snapshot.byProvince || {}) : [];
  const categoryRows = snapshot ? Object.entries(snapshot.byCategory || {}) : [];

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="max-w-2xl">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C] flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{c.eyebrow}</span>
          </span>
          <h3 className="text-base sm:text-lg font-extrabold text-[#0B2545] mt-0.5">
            {c.title}
          </h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{c.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-end gap-2 text-xs">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              {c.periodLabel}
            </label>
            <input
              type="month"
              value={periodKey}
              onChange={(e) => setPeriodKey(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-[#0B2545]"
            />
          </div>
          <button
            type="button"
            onClick={() => void loadSnapshot(periodKey)}
            disabled={loadingSnapshot || !isValidPeriodKey(periodKey)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[#0B2545] font-bold cursor-pointer disabled:opacity-50"
          >
            {c.loadBtn}
          </button>
          <button
            type="button"
            onClick={() => void handleComputePreview()}
            disabled={computing || !isValidPeriodKey(periodKey)}
            className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {computing ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            <span>{computing ? c.computingBtn : c.computeBtn}</span>
          </button>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-900 flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <span>{c.completedOnlyNotice}</span>
      </div>

      {loadingSnapshot ? (
        <div className="p-8 text-center text-xs text-slate-500">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#EA580C]" />
          <span>{c.loadBtn}...</span>
        </div>
      ) : !snapshot ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-1 text-xs">
          <p className="font-bold text-[#0B2545]">{c.noSnapshotTitle}</p>
          <p className="text-slate-500">{c.noSnapshotDesc}</p>
        </div>
      ) : (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-bold text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {c.savedSnapshotBadge}: {snapshot.periodKey}
              </span>
            </span>
            <span className="text-[11px] text-slate-500">
              {c.generatedBy(
                snapshot.generatedByName,
                formatDateTime(snapshot.generatedAtMs, locale)
              )}
            </span>
          </div>

          {snapshot.truncatedSources && snapshot.truncatedSources.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-2 text-[11px]">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{c.truncatedWarning(snapshot.truncatedSources.join(', '))}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-semibold text-slate-500 block">
                {c.searchesLabel}
              </span>
              <strong className="text-xl font-extrabold text-[#0B2545] tabular-nums">
                {snapshot.searchesCount}
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-semibold text-slate-500 block">
                {c.newTouristsLabel}
              </span>
              <strong className="text-xl font-extrabold text-[#0B2545] tabular-nums">
                {snapshot.newTouristsCount}
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-semibold text-slate-500 block">
                {c.completedBookingsLabel}
              </span>
              <strong className="text-xl font-extrabold text-emerald-700 tabular-nums">
                {snapshot.completedBookingsCount}
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-semibold text-slate-500 block">
                {c.verifiedReviewsLabel}
              </span>
              <strong className="text-xl font-extrabold text-[#0B2545] tabular-nums">
                {snapshot.verifiedReviewsCount}
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-semibold text-slate-500 block">
                {c.closingsSubmittedLabel}
              </span>
              <strong className="text-xl font-extrabold text-[#EA580C] tabular-nums">
                {snapshot.monthlyClosingsSubmittedCount}
              </strong>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-extrabold text-[#0B2545]">{c.systemVsDeclaredTitle}</h4>
              <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 font-bold text-[10px]">
                {c.selfDeclaredBadge}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500">
                  {c.systemSuggestedLabel}
                </span>
                <p className="font-extrabold text-sm text-[#0B2545] tabular-nums">
                  {snapshot.closingSystemBookingsTotal} {c.bookingsShort} ·{' '}
                  {snapshot.closingSystemUnitsTotal} {c.unitsShort}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-amber-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-amber-800">
                  {c.effectiveDeclaredLabel}
                </span>
                <p className="font-extrabold text-sm text-[#0B2545] tabular-nums">
                  {snapshot.closingDeclaredBookingsTotal} {c.bookingsShort} ·{' '}
                  {snapshot.closingDeclaredUnitsTotal} {c.unitsShort}
                </p>
                <p className="text-[11px] font-bold text-amber-900 tabular-nums">
                  {c.revenueLabel}: {formatAoa(snapshot.closingDeclaredRevenueAoaTotal, locale)}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-slate-600 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
              <span>{c.selfDeclaredDisclaimer}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-200 font-bold text-[#0B2545]">
                {c.byProvinceTitle}
              </div>
              {provinceRows.length === 0 ? (
                <p className="p-3 text-slate-500">{c.emptyBreakdown}</p>
              ) : (
                <div className="overflow-x-auto max-h-60 overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 sticky top-0">
                      <tr>
                        <th className="px-3 py-2">{c.colProvince}</th>
                        <th className="px-2 py-2 text-right">{c.colSearches}</th>
                        <th className="px-2 py-2 text-right">{c.colCompleted}</th>
                        <th className="px-2 py-2 text-right">{c.colReviews}</th>
                        <th className="px-3 py-2 text-right">{c.colRevenue}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {provinceRows.map(([provId, bucket]) => (
                        <tr key={provId}>
                          <td className="px-3 py-1.5 font-semibold text-[#0B2545]">
                            {provinceNameMap.get(provId) || provId}
                          </td>
                          <td className="px-2 py-1.5 text-right">{bucket.searches}</td>
                          <td className="px-2 py-1.5 text-right">{bucket.completedBookings}</td>
                          <td className="px-2 py-1.5 text-right">{bucket.verifiedReviews}</td>
                          <td className="px-3 py-1.5 text-right">
                            {Math.round(bucket.declaredRevenueAoa).toLocaleString(locale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-200 font-bold text-[#0B2545]">
                {c.byCategoryTitle}
              </div>
              {categoryRows.length === 0 ? (
                <p className="p-3 text-slate-500">{c.emptyBreakdown}</p>
              ) : (
                <div className="overflow-x-auto max-h-60 overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 sticky top-0">
                      <tr>
                        <th className="px-3 py-2">{c.colCategory}</th>
                        <th className="px-2 py-2 text-right">{c.colSearches}</th>
                        <th className="px-2 py-2 text-right">{c.colCompleted}</th>
                        <th className="px-2 py-2 text-right">{c.colReviews}</th>
                        <th className="px-3 py-2 text-right">{c.colRevenue}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {categoryRows.map(([catKey, bucket]) => (
                        <tr key={catKey}>
                          <td className="px-3 py-1.5 font-semibold text-[#0B2545]">{catKey}</td>
                          <td className="px-2 py-1.5 text-right">{bucket.searches}</td>
                          <td className="px-2 py-1.5 text-right">{bucket.completedBookings}</td>
                          <td className="px-2 py-1.5 text-right">{bucket.verifiedReviews}</td>
                          <td className="px-3 py-1.5 text-right">
                            {Math.round(bucket.declaredRevenueAoa).toLocaleString(locale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal before saving idempotent statsMonthly snapshot */}
      {preview && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={c.previewTitle}
          onClick={() => !saving && setPreview(null)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden text-xs max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0B2545] text-white flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-extrabold">{c.previewTitle}</h4>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {c.previewSubtitle(preview.periodKey)}
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setPreview(null)}
                aria-label={c.closeAria}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {preview.proposed.truncatedSources.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    {c.truncatedWarning(preview.proposed.truncatedSources.join(', '))}
                  </span>
                </div>
              )}

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-100 text-[10px] uppercase text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5">{c.colMetric}</th>
                      <th className="px-3.5 py-2.5 text-right">{c.colPrevious}</th>
                      <th className="px-3.5 py-2.5 text-right">{c.colProposed}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {[
                      [
                        c.searchesLabel,
                        preview.previous?.searchesCount,
                        preview.proposed.searchesCount,
                      ],
                      [
                        c.newTouristsLabel,
                        preview.previous?.newTouristsCount,
                        preview.proposed.newTouristsCount,
                      ],
                      [
                        c.completedBookingsLabel,
                        preview.previous?.completedBookingsCount,
                        preview.proposed.completedBookingsCount,
                      ],
                      [
                        c.verifiedReviewsLabel,
                        preview.previous?.verifiedReviewsCount,
                        preview.proposed.verifiedReviewsCount,
                      ],
                      [
                        c.closingsSubmittedLabel,
                        preview.previous?.monthlyClosingsSubmittedCount,
                        preview.proposed.monthlyClosingsSubmittedCount,
                      ],
                      [
                        `${c.systemSuggestedLabel} (${c.bookingsShort})`,
                        preview.previous?.closingSystemBookingsTotal,
                        preview.proposed.closingSystemBookingsTotal,
                      ],
                      [
                        `${c.systemSuggestedLabel} (${c.unitsShort})`,
                        preview.previous?.closingSystemUnitsTotal,
                        preview.proposed.closingSystemUnitsTotal,
                      ],
                      [
                        `${c.effectiveDeclaredLabel} (${c.bookingsShort})`,
                        preview.previous?.closingDeclaredBookingsTotal,
                        preview.proposed.closingDeclaredBookingsTotal,
                      ],
                      [
                        `${c.effectiveDeclaredLabel} (${c.unitsShort})`,
                        preview.previous?.closingDeclaredUnitsTotal,
                        preview.proposed.closingDeclaredUnitsTotal,
                      ],
                      [
                        `${c.revenueLabel} (${c.selfDeclaredBadge})`,
                        preview.previous
                          ? formatAoa(preview.previous.closingDeclaredRevenueAoaTotal, locale)
                          : undefined,
                        formatAoa(preview.proposed.closingDeclaredRevenueAoaTotal, locale),
                      ],
                    ].map(([label, prevVal, nextVal]) => (
                      <tr key={String(label)}>
                        <td className="px-3.5 py-2 font-semibold text-[#0B2545]">{label}</td>
                        <td className="px-3.5 py-2 text-right text-slate-500">
                          {prevVal !== undefined ? prevVal : c.noPreviousSnapshot}
                        </td>
                        <td className="px-3.5 py-2 text-right font-extrabold text-[#0B2545]">
                          {nextVal}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 flex items-start gap-2 text-[11px]">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{c.selfDeclaredDisclaimer}</span>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setPreview(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold cursor-pointer disabled:opacity-50"
              >
                {c.cancelBtn}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleConfirmSave()}
                className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {saving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{saving ? c.savingBtn : c.confirmSaveBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
