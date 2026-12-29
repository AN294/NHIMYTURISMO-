import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Globe2,
  Info,
  Layers,
  Lock,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { getNationalityLabel } from '../../lib/touristProfile';
import {
  Language,
  StatsMonthlyDoc,
  StatsMonthlyNationalityBucketMap,
  TouristNationalitySlug,
} from '../../types';

interface AdminNationalityCategoryPanelProps {
  language: Language;
  isLevel1Or2: boolean;
  selectedPeriod: string;
  statsMonthly: StatsMonthlyDoc | null;
  loading: boolean;
  onJumpToStatsMonthly: () => void;
}

type NatViewMode = 'newTourists' | 'byProvince' | 'byCategory';

export const AdminNationalityCategoryPanel: React.FC<AdminNationalityCategoryPanelProps> = ({
  language,
  isLevel1Or2,
  selectedPeriod,
  statsMonthly,
  loading,
  onJumpToStatsMonthly,
}) => {
  const { t } = useTranslation();
  const locale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';

  const [mode, setMode] = useState<NatViewMode>('newTourists');
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('');

  const getCategoryLabel = (slug: string): string => {
    switch (slug) {
      case 'hoteis':
        return t.categories.hoteis;
      case 'alojamentos':
        return t.categories.alojamentos;
      case 'guias':
        return t.categories.guias;
      case 'restaurantes':
        return t.categories.restaurantes;
      case 'transportes_experiencias':
        return t.categories.transportes;
      case 'saude':
        return t.categories.saude;
      default:
        return slug || '—';
    }
  };

  const provinceNameMap = useMemo(
    () => new Map(ANGOLA_PROVINCES.map((p) => [p.id, p.name])),
    []
  );

  const l = {
    eyebrow:
      language === 'en'
        ? 'Phase 3 · Nationality & Category Indicators'
        : language === 'fr'
          ? 'Phase 3 · Indicateurs par Nationalité et Catégorie'
          : 'Fase 3 · Indicadores por Nacionalidade e Categoria',
    title:
      language === 'en'
        ? 'Audience origin (privacy-masked) & category performance'
        : language === 'fr'
          ? 'Origine des visiteurs (anonymisée) & performance par catégorie'
          : 'Origem dos turistas (anonimizada) e desempenho por categoria',
    restrictedTitle:
      language === 'en'
        ? 'Nationality and category indicators restricted to Level 1 & 2'
        : language === 'fr'
          ? 'Indicateurs de nationalité et catégorie réservés aux niveaux 1 et 2'
          : 'Indicadores de nacionalidade e categoria restritos a Nível 1 e 2',
    restrictedBody:
      language === 'en'
        ? 'Consolidated statsMonthly breakdowns are only available to Admin Level 1 and Level 2.'
        : language === 'fr'
          ? 'Les répartitions consolidées statsMonthly sont réservées aux administrateurs Niveau 1 et 2.'
          : 'As segmentações consolidadas de statsMonthly estão disponíveis apenas para Administradores Nível 1 e 2.',
    missingSnapshot:
      language === 'en'
        ? `Insufficient data for ${selectedPeriod}. No statsMonthly snapshot saved yet.`
        : language === 'fr'
          ? `Données insuffisantes pour ${selectedPeriod}. Aucun snapshot statsMonthly enregistré.`
          : `Sem dados suficientes para ${selectedPeriod}. Ainda não existe snapshot statsMonthly gravado.`,
    outdatedNat:
      language === 'en'
        ? `Snapshot ${selectedPeriod} predates nationality aggregation — recompute statsMonthly in Reports to populate it.`
        : language === 'fr'
          ? `Le snapshot ${selectedPeriod} est antérieur à l’agrégation par nationalité — recalculez statsMonthly dans Rapports.`
          : `O snapshot ${selectedPeriod} é anterior à agregação por nacionalidade — recalcula statsMonthly em Relatórios.`,
    outdatedCat:
      language === 'en'
        ? 'Some category metrics (ratings / current response avg) require recomputing this snapshot.'
        : language === 'fr'
          ? 'Certains indicateurs par catégorie (notes / délai actuel) nécessitent de recalculer ce snapshot.'
          : 'Alguns indicadores por categoria (avaliação média / tempo de resposta atual) exigem recalcular este snapshot.',
    recalcBtn:
      language === 'en' ? 'Go to statsMonthly' : language === 'fr' ? 'Aller à statsMonthly' : 'Ir para statsMonthly',
    privacyBadge: (n: number) =>
      language === 'en'
        ? `Privacy threshold: groups < ${n} distinct tourists are merged into "Other / Small sample"`
        : language === 'fr'
          ? `Seuil de confidentialité : les groupes < ${n} touristes distincts sont regroupés dans « Autres / Petit échantillon »`
          : `Limiar de privacidade: grupos < ${n} turistas distintos são agrupados em "Outras / Amostra pequena"`,
    modeNew:
      language === 'en' ? 'New tourists' : language === 'fr' ? 'Nouveaux touristes' : 'Novos turistas',
    modeProv:
      language === 'en' ? 'By visited province' : language === 'fr' ? 'Par province visitée' : 'Por província visitada',
    modeCat:
      language === 'en' ? 'By category' : language === 'fr' ? 'Par catégorie' : 'Por categoria',
    smallSampleLabel:
      language === 'en'
        ? 'Other / Small sample (< 3)'
        : language === 'fr'
          ? 'Autres / Petit échantillon (< 3)'
          : 'Outras / Amostra pequena (< 3)',
    notInformedLabel:
      language === 'en' ? 'Not informed' : language === 'fr' ? 'Non renseigné' : 'Não informado',
    noNatData:
      language === 'en'
        ? 'No tourists recorded in this slice.'
        : language === 'fr'
          ? 'Aucun touriste enregistré dans ce segment.'
          : 'Sem turistas registados neste recorte.',
    totalDistinctLabel:
      language === 'en'
        ? 'Total distinct tourists'
        : language === 'fr'
          ? 'Total touristes distincts'
          : 'Total de turistas distintos',
    catTableTitle:
      language === 'en'
        ? 'Category performance'
        : language === 'fr'
          ? 'Performance par catégorie'
          : 'Desempenho por categoria',
    responseDisclaimer:
      language === 'en'
        ? 'Avg. response column shows the CURRENT cumulative average across active entities in each category (NOT monthly historical).'
        : language === 'fr'
          ? 'La colonne Délai de réponse affiche la moyenne cumulée ACTUELLE des entités actives (NON exclusive du mois).'
          : 'A coluna Tempo de resposta mostra a MÉDIA ATUAL ACUMULADA das entidades ativas da categoria (não exclusiva do mês).',
    colCat: language === 'en' ? 'Category' : language === 'fr' ? 'Catégorie' : 'Categoria',
    colSearches: language === 'en' ? 'Searches' : language === 'fr' ? 'Recherches' : 'Pesquisas',
    colTourists: language === 'en' ? 'Tourists' : language === 'fr' ? 'Touristes' : 'Turistas',
    colBookings: language === 'en' ? 'Completed' : language === 'fr' ? 'Terminées' : 'Concluídas',
    colRating: language === 'en' ? 'Avg. rating' : language === 'fr' ? 'Note moy.' : 'Avaliação média',
    colRespCurrent:
      language === 'en'
        ? 'Resp. avg (current*)'
        : language === 'fr'
          ? 'Délai moy. (actuel*)'
          : 'Resp. média (atual*)',
    colRev:
      language === 'en'
        ? 'Decl. rev. (Kz)'
        : language === 'fr'
          ? 'Rev. décl. (Kz)'
          : 'Fat. decl. (Kz)',
    selfDeclaredTag:
      language === 'en'
        ? 'Self-declared · Non-audited'
        : language === 'fr'
          ? 'Autodéclaré · Non audité'
          : 'Autodeclarado · Não auditado',
    truncatedWarn: (s: string) =>
      language === 'en'
        ? `Read cap hit on (${s}); totals may be truncated.`
        : language === 'fr'
          ? `Limite de lecture atteinte sur (${s}) ; les totaux peuvent être tronqués.`
          : `Limite de leitura atingido em (${s}); estes totais podem estar truncados.`,
    emptyCat:
      language === 'en'
        ? 'No category data for this period.'
        : language === 'fr'
          ? 'Aucune donnée par catégorie pour cette période.'
          : 'Sem dados por categoria neste período.',
    entitiesSuffix:
      language === 'en' ? 'ent.' : language === 'fr' ? 'ent.' : 'ent.',
  };

  if (!isLevel1Or2) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 flex items-start gap-3 text-xs">
        <Lock className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
            {l.eyebrow}
          </span>
          <h3 className="text-sm font-extrabold text-[#0B2545]">{l.restrictedTitle}</h3>
          <p className="text-slate-600 leading-relaxed">{l.restrictedBody}</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return null;
  }

  if (!statsMonthly) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="space-y-0.5">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
            {l.eyebrow}
          </span>
          <p className="font-bold text-[#0B2545]">{l.missingSnapshot}</p>
        </div>
        <button
          type="button"
          onClick={onJumpToStatsMonthly}
          className="px-3.5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>{l.recalcBtn}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#EA580C]" />
        </button>
      </div>
    );
  }

  const byNat = statsMonthly.byNationality;
  const provKeys = byNat ? Object.keys(byNat.byProvince || {}).sort() : [];
  const catNatKeys = byNat ? Object.keys(byNat.byCategory || {}).sort() : [];

  const activeProvKey =
    selectedProvinceId && provKeys.includes(selectedProvinceId)
      ? selectedProvinceId
      : provKeys[0] || '';
  const activeCatNatKey =
    selectedCategorySlug && catNatKeys.includes(selectedCategorySlug)
      ? selectedCategorySlug
      : catNatKeys[0] || '';

  const activeNatBucket: StatsMonthlyNationalityBucketMap | null = !byNat
    ? null
    : mode === 'newTourists'
      ? byNat.newTourists
      : mode === 'byProvince'
        ? activeProvKey
          ? byNat.byProvince[activeProvKey] || null
          : null
        : activeCatNatKey
          ? byNat.byCategory[activeCatNatKey] || null
          : null;

  const natRows = activeNatBucket
    ? [
        ...Object.entries(activeNatBucket.groups || {})
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .map(([slug, count]) => ({
            key: slug,
            label: getNationalityLabel(slug as TouristNationalitySlug, language),
            count,
            tone: 'bg-[#0B2545]',
          })),
        ...(activeNatBucket.notInformed > 0
          ? [
              {
                key: 'not_informed',
                label: l.notInformedLabel,
                count: activeNatBucket.notInformed,
                tone: 'bg-slate-500',
              },
            ]
          : []),
        ...(activeNatBucket.smallSample > 0
          ? [
              {
                key: 'small_sample',
                label: l.smallSampleLabel,
                count: activeNatBucket.smallSample,
                tone: 'bg-amber-500',
              },
            ]
          : []),
      ]
    : [];

  const categoryEntries = Object.entries(statsMonthly.byCategory || {}).sort(
    (a, b) => (b[1].completedBookings || 0) - (a[1].completedBookings || 0) || a[0].localeCompare(b[0])
  );
  const hasExtendedCatFields =
    categoryEntries.length === 0 ||
    categoryEntries.some(
      ([, b]) => b.ratingCount !== undefined || b.currentResponseEntitiesCount !== undefined
    );

  const relevantTruncated = (statsMonthly.truncatedSources || []).filter(
    (s) => s === 'tourists' || s === 'bookings' || s === 'reviews'
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C] flex items-center gap-1.5">
            <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{l.eyebrow}</span>
          </span>
          <h3 className="text-base font-extrabold text-[#0B2545] mt-0.5">{l.title}</h3>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            statsMonthly/{statsMonthly.periodKey}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-[10px]">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>{l.privacyBadge(byNat?.minGroupThreshold ?? 3)}</span>
        </span>
      </div>

      {relevantTruncated.length > 0 && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-2 text-[11px]">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{l.truncatedWarn(relevantTruncated.join(', '))}</span>
        </div>
      )}

      {/* Nationality Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
        {!byNat ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-amber-950">
            <span className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{l.outdatedNat}</span>
            </span>
            <button
              type="button"
              onClick={onJumpToStatsMonthly}
              className="px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{l.recalcBtn}</span>
              <ArrowRight className="w-3 h-3 text-[#EA580C]" />
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['newTourists', l.modeNew],
                    ['byProvince', l.modeProv],
                    ['byCategory', l.modeCat],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={mode === key}
                    onClick={() => setMode(key)}
                    className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer transition-colors ${
                      mode === key
                        ? 'bg-[#0B2545] text-white border-[#0B2545]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {mode === 'byProvince' && provKeys.length > 0 && (
                <select
                  value={activeProvKey}
                  onChange={(e) => setSelectedProvinceId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-[#0B2545] cursor-pointer"
                >
                  {provKeys.map((pk) => (
                    <option key={pk} value={pk}>
                      {provinceNameMap.get(pk) || pk}
                    </option>
                  ))}
                </select>
              )}

              {mode === 'byCategory' && catNatKeys.length > 0 && (
                <select
                  value={activeCatNatKey}
                  onChange={(e) => setSelectedCategorySlug(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-[#0B2545] cursor-pointer"
                >
                  {catNatKeys.map((ck) => (
                    <option key={ck} value={ck}>
                      {getCategoryLabel(ck)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {!activeNatBucket || natRows.length === 0 ? (
              <p className="text-slate-500 py-2">{l.noNatData}</p>
            ) : (
              <div className="space-y-2">
                <div className="text-[11px] font-bold text-slate-600 tabular-nums">
                  {l.totalDistinctLabel}:{' '}
                  <strong className="text-[#0B2545]">{activeNatBucket.totalDistinct}</strong>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {natRows.map((row) => {
                    const pct =
                      activeNatBucket.totalDistinct > 0
                        ? Math.round((row.count / activeNatBucket.totalDistinct) * 100)
                        : 0;
                    return (
                      <div
                        key={row.key}
                        className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="font-bold text-[#0B2545] truncate">{row.label}</span>
                          <span className="font-extrabold text-[#0B2545] shrink-0">
                            {row.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${row.tone}`}
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Category Summary Table */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-extrabold text-sm text-[#0B2545] flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
            <span>{l.catTableTitle}</span>
          </h4>
          <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 font-bold text-[10px]">
            {l.selfDeclaredTag}
          </span>
        </div>

        {!hasExtendedCatFields && (
          <p className="text-[11px] text-amber-800 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>{l.outdatedCat}</span>
          </p>
        )}

        {categoryEntries.length === 0 ? (
          <p className="text-slate-500 p-3 rounded-xl border border-dashed border-slate-300">
            {l.emptyCat}
          </p>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-100 text-[10px] uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2">{l.colCat}</th>
                  <th className="px-2 py-2 text-right">{l.colSearches}</th>
                  <th className="px-2 py-2 text-right">{l.colTourists}</th>
                  <th className="px-2 py-2 text-right">{l.colBookings}</th>
                  <th className="px-2 py-2 text-right">{l.colRating}</th>
                  <th className="px-2 py-2 text-right">{l.colRespCurrent}</th>
                  <th className="px-3 py-2 text-right">{l.colRev}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {categoryEntries.map(([catKey, bucket]) => (
                  <tr key={catKey}>
                    <td className="px-3 py-2 font-bold text-[#0B2545]">
                      {getCategoryLabel(catKey)}
                    </td>
                    <td className="px-2 py-2 text-right">{bucket.searches}</td>
                    <td className="px-2 py-2 text-right">
                      {typeof bucket.uniqueTourists === 'number' ? bucket.uniqueTourists : '—'}
                    </td>
                    <td className="px-2 py-2 text-right font-semibold text-emerald-700">
                      {bucket.completedBookings}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {typeof bucket.averageRating === 'number' &&
                      (bucket.ratingCount || 0) > 0 ? (
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-700">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          {bucket.averageRating.toFixed(2)} ({bucket.ratingCount})
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {typeof bucket.currentAvgResponseMinutes === 'number' &&
                      (bucket.currentResponseEntitiesCount || 0) > 0 ? (
                        <span>
                          {Math.round(bucket.currentAvgResponseMinutes)} min{' '}
                          <span className="text-[10px] text-slate-400">
                            ({bucket.currentResponseEntitiesCount} {l.entitiesSuffix})
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {Math.round(bucket.declaredRevenueAoa || 0).toLocaleString(locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-[11px] text-slate-500 flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>* {l.responseDisclaimer}</span>
        </p>
      </div>
    </div>
  );
};
