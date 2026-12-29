import React from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Clock,
  Info,
  Lock,
  Minus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { Language, StatsMonthlyDoc } from '../../types';
import { isValidPeriodKey, shiftPeriodKey } from '../../lib/monthlyClosing';

interface AdminExecutiveSummaryCardProps {
  language: Language;
  isLevel1Or2: boolean;
  selectedPeriod: string;
  availablePeriods: string[];
  onSelectPeriod: (periodKey: string) => void;
  currentStats: StatsMonthlyDoc | null;
  previousStats: StatsMonthlyDoc | null;
  loading: boolean;
  onRefresh: () => void;
  onJumpToStatsMonthly: () => void;
}

const COPY: Record<
  Language,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    periodLabel: string;
    savedPeriodsLabel: string;
    refreshBtn: string;
    loadingText: string;
    restrictedTitle: string;
    restrictedBody: string;
    emptyTitle: string;
    emptyBody: (period: string) => string;
    goToStatsBtn: string;
    refBadge: (period: string) => string;
    comparedWith: (prev: string) => string;
    noPrevPeriod: (prev: string) => string;
    updatedAtLabel: (dateStr: string, name: string) => string;
    completedOnlyBadge: string;
    truncatedWarning: (sources: string) => string;
    vsPrevLabel: string;
    noPrevShort: string;
    newFromZeroHint: string;
    sourcePrefix: string;
    updatedShortPrefix: string;
    selfDeclaredBadge: string;
    footerDisclaimer: string;
    metrics: {
      searches: { label: string; source: string };
      newTourists: { label: string; source: string };
      completedBookings: { label: string; source: string };
      verifiedReviews: { label: string; source: string };
      serviceUnits: { label: string; source: string; systemHint: (n: number) => string };
      declaredRevenue: { label: string; source: string };
    };
  }
> = {
  pt: {
    eyebrow: 'Fase 3 · Painel Executivo (statsMonthly)',
    title: 'Comparação mensal com dados consolidados',
    subtitle:
      'Referência histórica baseada exclusivamente em snapshots gravados em statsMonthly (sem estimativas nem reservas pendentes).',
    periodLabel: 'Período de referência',
    savedPeriodsLabel: 'Meses calculados',
    refreshBtn: 'Atualizar',
    loadingText: 'A carregar snapshot mensal...',
    restrictedTitle: 'Painel executivo restrito a Administradores Nível 1 e 2',
    restrictedBody:
      'Os agregados mensais consolidados (statsMonthly) e a telemetria de pesquisas só estão disponíveis para perfis Nível 1 e Nível 2.',
    emptyTitle: 'Sem dados suficientes para este período',
    emptyBody: (period) =>
      `Ainda não existe snapshot statsMonthly calculado para ${period}. Nenhum valor aproximado ou zero enganoso é exibido.`,
    goToStatsBtn: 'Calcular em Relatórios → statsMonthly',
    refBadge: (period) => `Ref: ${period}`,
    comparedWith: (prev) => `vs. ${prev}`,
    noPrevPeriod: (prev) => `Sem mês anterior (${prev})`,
    updatedAtLabel: (d, name) => `Atualizado em ${d} por ${name}`,
    completedOnlyBadge: 'Apenas reservas concluídas',
    truncatedWarning: (s) =>
      `Atenção: limite de leitura atingido em (${s}). Estes totais podem estar truncados.`,
    vsPrevLabel: 'vs. mês anterior',
    noPrevShort: 'Sem mês anterior',
    newFromZeroHint: 'base anterior = 0 (—%)',
    sourcePrefix: 'Fonte:',
    updatedShortPrefix: 'Atualizado:',
    selfDeclaredBadge: 'Autodeclarado · Não auditado',
    footerDisclaimer:
      'Os KPIs em tempo real acima mostram o estado atual da plataforma; este bloco compara o histórico consolidado mês a mês. A faturação declarada não é auditada financeiramente.',
    metrics: {
      searches: {
        label: 'Pesquisas anónimas',
        source: '/searchLogs (telemetria anónima)',
      },
      newTourists: {
        label: 'Novos turistas',
        source: '/tourists (contas criadas no mês)',
      },
      completedBookings: {
        label: 'Reservas concluídas',
        source: '/bookings (status = completed)',
      },
      verifiedReviews: {
        label: 'Avaliações verificadas',
        source: '/reviews (publicadas no mês)',
      },
      serviceUnits: {
        label: 'Noites / serviços (fechos)',
        source: 'fechos mensais (efetivo declarado/corrigido)',
        systemHint: (n) => `Sugerido pelo sistema: ${n}`,
      },
      declaredRevenue: {
        label: 'Faturação declarada',
        source: 'fechos mensais (autodeclarado)',
      },
    },
  },
  en: {
    eyebrow: 'Phase 3 · Executive Summary (statsMonthly)',
    title: 'Monthly comparison from consolidated data',
    subtitle:
      'Historical baseline drawn strictly from saved statsMonthly snapshots (no estimates, no pending bookings).',
    periodLabel: 'Reference period',
    savedPeriodsLabel: 'Saved months',
    refreshBtn: 'Refresh',
    loadingText: 'Loading monthly snapshot...',
    restrictedTitle: 'Executive panel restricted to Admin Level 1 and 2',
    restrictedBody:
      'Consolidated monthly aggregates (statsMonthly) and search telemetry are only available to Level 1 and Level 2 admins.',
    emptyTitle: 'Insufficient data for this period',
    emptyBody: (period) =>
      `No statsMonthly snapshot has been calculated for ${period} yet. No estimated values or misleading zeros are shown.`,
    goToStatsBtn: 'Compute in Reports → statsMonthly',
    refBadge: (period) => `Ref: ${period}`,
    comparedWith: (prev) => `vs. ${prev}`,
    noPrevPeriod: (prev) => `No prior month (${prev})`,
    updatedAtLabel: (d, name) => `Updated on ${d} by ${name}`,
    completedOnlyBadge: 'Completed bookings only',
    truncatedWarning: (s) =>
      `Warning: read cap reached on (${s}). Totals may be truncated.`,
    vsPrevLabel: 'vs. prior month',
    noPrevShort: 'No prior month',
    newFromZeroHint: 'prior base = 0 (—%)',
    sourcePrefix: 'Source:',
    updatedShortPrefix: 'Updated:',
    selfDeclaredBadge: 'Self-declared · Non-audited',
    footerDisclaimer:
      'The live KPI cards above show current platform state; this panel compares consolidated month-over-month snapshots. Declared revenue is not financially audited.',
    metrics: {
      searches: {
        label: 'Anonymous searches',
        source: '/searchLogs (anonymous telemetry)',
      },
      newTourists: {
        label: 'New tourists',
        source: '/tourists (accounts created in month)',
      },
      completedBookings: {
        label: 'Completed bookings',
        source: '/bookings (status = completed)',
      },
      verifiedReviews: {
        label: 'Verified reviews',
        source: '/reviews (published in month)',
      },
      serviceUnits: {
        label: 'Nights / services (closings)',
        source: 'monthly closings (effective declared/corrected)',
        systemHint: (n) => `System suggested: ${n}`,
      },
      declaredRevenue: {
        label: 'Declared revenue',
        source: 'monthly closings (self-declared)',
      },
    },
  },
  fr: {
    eyebrow: 'Phase 3 · Synthèse Exécutive (statsMonthly)',
    title: 'Comparaison mensuelle sur données consolidées',
    subtitle:
      'Référence historique fondée exclusivement sur les snapshots statsMonthly enregistrés (zéro estimation, zéro réservation en attente).',
    periodLabel: 'Période de référence',
    savedPeriodsLabel: 'Mois calculés',
    refreshBtn: 'Actualiser',
    loadingText: 'Chargement du snapshot mensuel...',
    restrictedTitle: 'Panneau exécutif réservé aux Administrateurs Niveau 1 et 2',
    restrictedBody:
      'Les agrégats mensuels consolidés (statsMonthly) et la télémétrie de recherche sont réservés aux niveaux 1 et 2.',
    emptyTitle: 'Données insuffisantes pour cette période',
    emptyBody: (period) =>
      `Aucun snapshot statsMonthly n’a encore été calculé pour ${period}. Aucune estimation ni zéro trompeur n’est affiché.`,
    goToStatsBtn: 'Calculer dans Rapports → statsMonthly',
    refBadge: (period) => `Réf : ${period}`,
    comparedWith: (prev) => `vs. ${prev}`,
    noPrevPeriod: (prev) => `Sans mois précédent (${prev})`,
    updatedAtLabel: (d, name) => `Mis à jour le ${d} par ${name}`,
    completedOnlyBadge: 'Réservations terminées uniquement',
    truncatedWarning: (s) =>
      `Attention : limite de lecture atteinte sur (${s}). Ces totaux peuvent être tronqués.`,
    vsPrevLabel: 'vs. mois précédent',
    noPrevShort: 'Sans mois précédent',
    newFromZeroHint: 'base antérieure = 0 (—%)',
    sourcePrefix: 'Source :',
    updatedShortPrefix: 'Mis à jour :',
    selfDeclaredBadge: 'Autodéclaré · Non audité',
    footerDisclaimer:
      'Les indicateurs en temps réel ci-dessus reflètent l’état actuel ; ce bloc compare les snapshots mensuels consolidés. Le revenu déclaré n’est pas audité financièrement.',
    metrics: {
      searches: {
        label: 'Recherches anonymes',
        source: '/searchLogs (télémétrie anonyme)',
      },
      newTourists: {
        label: 'Nouveaux touristes',
        source: '/tourists (comptes créés ce mois)',
      },
      completedBookings: {
        label: 'Réservations terminées',
        source: '/bookings (status = completed)',
      },
      verifiedReviews: {
        label: 'Avis vérifiés',
        source: '/reviews (publiés ce mois)',
      },
      serviceUnits: {
        label: 'Nuits / prestations (clôtures)',
        source: 'clôtures mensuelles (effectif déclaré/corrigé)',
        systemHint: (n) => `Suggéré par le système : ${n}`,
      },
      declaredRevenue: {
        label: 'Revenu déclaré',
        source: 'clôtures mensuelles (autodéclaré)',
      },
    },
  },
};

function formatDateTime(ms: number | undefined, locale: string): string {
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
}

interface DeltaDisplay {
  direction: 'up' | 'down' | 'flat' | 'missing';
  deltaText: string;
  pctText: string | null;
}

function buildDelta(
  currentVal: number,
  previousVal: number | undefined,
  locale: string,
  isCurrency: boolean,
  zeroBaseHint: string
): DeltaDisplay {
  if (typeof previousVal !== 'number') {
    return { direction: 'missing', deltaText: '', pctText: null };
  }
  const diff = currentVal - previousVal;
  const absFormatted = isCurrency
    ? `${Math.round(Math.abs(diff)).toLocaleString(locale)} Kz`
    : Math.round(Math.abs(diff)).toLocaleString(locale);
  const sign = diff > 0 ? '+' : diff < 0 ? '-' : '';
  const direction = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';

  let pctText: string | null = null;
  if (previousVal > 0) {
    const pct = (diff / previousVal) * 100;
    const pctSign = pct > 0 ? '+' : '';
    pctText = `${pctSign}${pct.toFixed(1)}%`;
  } else if (diff !== 0) {
    pctText = zeroBaseHint;
  } else {
    pctText = '0.0%';
  }

  return {
    direction,
    deltaText: diff === 0 ? (isCurrency ? '0 Kz' : '0') : `${sign}${absFormatted}`,
    pctText,
  };
}

export const AdminExecutiveSummaryCard: React.FC<AdminExecutiveSummaryCardProps> = ({
  language,
  isLevel1Or2,
  selectedPeriod,
  availablePeriods,
  onSelectPeriod,
  currentStats,
  previousStats,
  loading,
  onRefresh,
  onJumpToStatsMonthly,
}) => {
  const c = COPY[language] || COPY.pt;
  const locale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';

  if (!isLevel1Or2) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 flex items-start gap-3 text-xs">
        <Lock className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
            {c.eyebrow}
          </span>
          <h3 className="text-sm font-extrabold text-[#0B2545]">{c.restrictedTitle}</h3>
          <p className="text-slate-600 leading-relaxed">{c.restrictedBody}</p>
        </div>
      </div>
    );
  }

  const prevPeriodKey = shiftPeriodKey(selectedPeriod, -1);
  const updatedStr = formatDateTime(currentStats?.generatedAtMs, locale);

  const cards = currentStats
    ? [
        {
          id: 'searches',
          label: c.metrics.searches.label,
          valueStr: currentStats.searchesCount.toLocaleString(locale),
          accent: 'text-[#0B2545]',
          source: c.metrics.searches.source,
          delta: buildDelta(
            currentStats.searchesCount,
            previousStats?.searchesCount,
            locale,
            false,
            c.newFromZeroHint
          ),
          subHint: null as string | null,
          badge: null as string | null,
        },
        {
          id: 'newTourists',
          label: c.metrics.newTourists.label,
          valueStr: currentStats.newTouristsCount.toLocaleString(locale),
          accent: 'text-[#0B2545]',
          source: c.metrics.newTourists.source,
          delta: buildDelta(
            currentStats.newTouristsCount,
            previousStats?.newTouristsCount,
            locale,
            false,
            c.newFromZeroHint
          ),
          subHint: null,
          badge: null,
        },
        {
          id: 'completedBookings',
          label: c.metrics.completedBookings.label,
          valueStr: currentStats.completedBookingsCount.toLocaleString(locale),
          accent: 'text-emerald-700',
          source: c.metrics.completedBookings.source,
          delta: buildDelta(
            currentStats.completedBookingsCount,
            previousStats?.completedBookingsCount,
            locale,
            false,
            c.newFromZeroHint
          ),
          subHint: null,
          badge: null,
        },
        {
          id: 'verifiedReviews',
          label: c.metrics.verifiedReviews.label,
          valueStr: currentStats.verifiedReviewsCount.toLocaleString(locale),
          accent: 'text-[#0B2545]',
          source: c.metrics.verifiedReviews.source,
          delta: buildDelta(
            currentStats.verifiedReviewsCount,
            previousStats?.verifiedReviewsCount,
            locale,
            false,
            c.newFromZeroHint
          ),
          subHint: null,
          badge: null,
        },
        {
          id: 'serviceUnits',
          label: c.metrics.serviceUnits.label,
          valueStr: currentStats.closingDeclaredUnitsTotal.toLocaleString(locale),
          accent: 'text-[#EA580C]',
          source: c.metrics.serviceUnits.source,
          delta: buildDelta(
            currentStats.closingDeclaredUnitsTotal,
            previousStats?.closingDeclaredUnitsTotal,
            locale,
            false,
            c.newFromZeroHint
          ),
          subHint: c.metrics.serviceUnits.systemHint(currentStats.closingSystemUnitsTotal),
          badge: null,
        },
        {
          id: 'declaredRevenue',
          label: c.metrics.declaredRevenue.label,
          valueStr: `${Math.round(currentStats.closingDeclaredRevenueAoaTotal).toLocaleString(locale)} Kz`,
          accent: 'text-amber-900',
          source: c.metrics.declaredRevenue.source,
          delta: buildDelta(
            currentStats.closingDeclaredRevenueAoaTotal,
            previousStats?.closingDeclaredRevenueAoaTotal,
            locale,
            true,
            c.newFromZeroHint
          ),
          subHint: null,
          badge: c.selfDeclaredBadge,
        },
      ]
    : [];

  return (
    <div className="rounded-2xl border border-[#0B2545]/15 bg-gradient-to-br from-slate-50 via-white to-orange-50/30 p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-xl">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C] flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{c.eyebrow}</span>
          </span>
          <h3 className="text-base font-extrabold text-[#0B2545] mt-0.5">{c.title}</h3>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{c.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-end gap-2 text-xs">
          {availablePeriods.length > 0 && (
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                {c.savedPeriodsLabel}
              </label>
              <select
                value={availablePeriods.includes(selectedPeriod) ? selectedPeriod : ''}
                onChange={(e) => {
                  if (e.target.value && isValidPeriodKey(e.target.value)) {
                    onSelectPeriod(e.target.value);
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-[#0B2545] cursor-pointer"
              >
                {!availablePeriods.includes(selectedPeriod) && (
                  <option value="">{selectedPeriod}</option>
                )}
                {availablePeriods.map((pk) => (
                  <option key={pk} value={pk}>
                    {pk}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              {c.periodLabel}
            </label>
            <input
              type="month"
              value={selectedPeriod}
              onChange={(e) => {
                if (isValidPeriodKey(e.target.value)) {
                  onSelectPeriod(e.target.value);
                }
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-[#0B2545]"
            />
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B2545] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{c.refreshBtn}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-8 rounded-xl border border-slate-200 bg-white text-center text-xs text-slate-500">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#EA580C]" />
          <span>{c.loadingText}</span>
        </div>
      ) : !currentStats ? (
        <div className="p-6 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 text-center space-y-2.5 text-xs">
          <Calendar className="w-6 h-6 text-amber-600 mx-auto" aria-hidden="true" />
          <p className="text-sm font-extrabold text-[#0B2545]">{c.emptyTitle}</p>
          <p className="text-slate-600 max-w-md mx-auto leading-relaxed">
            {c.emptyBody(selectedPeriod)}
          </p>
          <button
            type="button"
            onClick={onJumpToStatsMonthly}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer"
          >
            <span>{c.goToStatsBtn}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#EA580C]" />
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {/* Period metadata bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] px-3 py-2 rounded-xl bg-white border border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-[#0B2545] tabular-nums">
                {c.refBadge(currentStats.periodKey)}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600 font-semibold tabular-nums">
                {previousStats ? c.comparedWith(prevPeriodKey) : c.noPrevPeriod(prevPeriodKey)}
              </span>
              <span className="text-slate-400">·</span>
              <span className="inline-flex items-center gap-1 text-emerald-800 font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>{c.completedOnlyBadge}</span>
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{c.updatedAtLabel(updatedStr, currentStats.generatedByName)}</span>
            </span>
          </div>

          {currentStats.truncatedSources && currentStats.truncatedSources.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-2 text-[11px]">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{c.truncatedWarning(currentStats.truncatedSources.join(', '))}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {cards.map((card) => (
              <div
                key={card.id}
                className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col justify-between gap-2.5 min-w-0"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[11px] font-bold text-slate-600">{card.label}</span>
                    {card.badge && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 font-bold text-[10px]">
                        {card.badge}
                      </span>
                    )}
                  </div>

                  <strong className={`text-xl font-extrabold tabular-nums block break-words ${card.accent}`}>
                    {card.valueStr}
                  </strong>

                  {card.subHint && (
                    <span className="text-[10px] font-semibold text-slate-500 block tabular-nums">
                      {card.subHint}
                    </span>
                  )}

                  {/* Period-over-period delta */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-0.5 tabular-nums">
                    {card.delta.direction === 'missing' ? (
                      <span className="text-slate-500 font-medium">{c.noPrevShort}</span>
                    ) : (
                      <>
                        <span
                          className={`inline-flex items-center gap-0.5 font-extrabold ${
                            card.delta.direction === 'up'
                              ? 'text-emerald-700'
                              : card.delta.direction === 'down'
                                ? 'text-rose-700'
                                : 'text-slate-600'
                          }`}
                        >
                          {card.delta.direction === 'up' ? (
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : card.delta.direction === 'down' ? (
                            <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{card.delta.deltaText}</span>
                        </span>
                        {card.delta.pctText && (
                          <span className="text-slate-500 font-semibold">({card.delta.pctText})</span>
                        )}
                        <span className="text-slate-400 text-[10px]">{c.vsPrevLabel}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-500 space-y-0.5">
                  <p className="truncate">
                    <span className="font-semibold text-slate-600">{c.sourcePrefix}</span>{' '}
                    {card.source}
                  </p>
                  <p className="tabular-nums">
                    <span className="font-semibold text-slate-600">{c.updatedShortPrefix}</span>{' '}
                    {updatedStr} · {c.refBadge(currentStats.periodKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-500 flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{c.footerDisclaimer}</span>
          </p>
        </div>
      )}
    </div>
  );
};
