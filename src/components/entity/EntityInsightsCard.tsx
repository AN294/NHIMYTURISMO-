import React, { useEffect, useState } from 'react';
import { useEntityAuth } from '../../contexts/EntityAuthContext';
import { useTranslation } from '../../i18n';
import type { Language } from '../../types';
import {
  MIN_PEER_SAMPLE_SIZE,
  type ComparativeInsightsResult,
} from '../../lib/entityFaseCHelpers';
import {
  BarChart3,
  Clock,
  Info,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';

interface EntityInsightsCardProps {
  provinceName: string;
  categoryLabel: string;
}

const LOCALE_MAP: Record<Language, string> = {
  pt: 'pt-AO',
  en: 'en-US',
  fr: 'fr-FR',
};

const COPY: Record<
  Language,
  {
    loadErr: string;
    ariaSection: string;
    title: string;
    subtitle: (cat: string, prov: string) => string;
    refresh: string;
    insufficientTitle: (count: number, min: number) => string;
    insufficientBody: (min: number) => string;
    avgPriceLabel: string;
    yourPrice: (val: string, n: number) => string;
    noPriceSample: (n: number, min: number) => string;
    avgResponseLabel: string;
    yourTime: (val: string, n: number) => string;
    noResponsesYet: string;
    noResponseSample: (n: number, min: number) => string;
    avgCompletenessLabel: string;
    yourProfile: (pct: number, n: number) => string;
    verifiedBadgesLabel: string;
    comparedBase: (n: number) => string;
    footerNote: string;
  }
> = {
  pt: {
    loadErr: 'Não foi possível carregar os indicadores comparativos agora.',
    ariaSection: 'Centro de insights comparativos anónimos',
    title: 'Comparativo Anónimo da Região',
    subtitle: (cat, prov) =>
      `${cat} em ${prov} · apenas médias agregadas de registos reais publicados (zero nomes ou dados individuais).`,
    refresh: 'Atualizar',
    insufficientTitle: (c, m) =>
      `Amostra ainda insuficiente para comparação anónima (${c} de ${m} pares necessários).`,
    insufficientBody: (m) =>
      `Para proteger a privacidade e nunca inventar números, as médias comparativas só são exibidas quando existem pelo menos ${m} outras entidades ativas na mesma categoria e província.`,
    avgPriceLabel: 'Preço base médio',
    yourPrice: (v, n) => `Seu preço: ${v} Kz · amostra n=${n}`,
    noPriceSample: (n, m) => `Sem amostra suficiente de preços (${n}/${m})`,
    avgResponseLabel: 'Tempo médio de resposta',
    yourTime: (v, n) => `Seu tempo: ${v} · n=${n}`,
    noResponsesYet: 'Sem respostas ainda',
    noResponseSample: (n, m) => `Sem amostra suficiente de respostas (${n}/${m})`,
    avgCompletenessLabel: 'Completude média (pública)',
    yourProfile: (p, n) => `Seu perfil: ${p}% · n=${n}`,
    verifiedBadgesLabel: 'Selos verificados',
    comparedBase: (n) => `Base comparada: ${n} entidades ativas`,
    footerNote:
      'Dados agregados anonimamente a partir das fichas públicas ativas da mesma categoria e província. Nenhum nome, contacto ou métrica individual de terceiros é exposto.',
  },
  en: {
    loadErr: 'Could not load comparative indicators right now.',
    ariaSection: 'Anonymous comparative insights center',
    title: 'Anonymous Regional Benchmark',
    subtitle: (cat, prov) =>
      `${cat} in ${prov} · only aggregated averages from real published listings (zero names or individual data).`,
    refresh: 'Refresh',
    insufficientTitle: (c, m) =>
      `Insufficient sample for anonymous comparison (${c} of ${m} required peers).`,
    insufficientBody: (m) =>
      `To protect privacy and never invent numbers, comparative averages are only displayed when at least ${m} other active entities exist in the same category and province.`,
    avgPriceLabel: 'Average base price',
    yourPrice: (v, n) => `Your price: ${v} Kz · sample n=${n}`,
    noPriceSample: (n, m) => `Not enough price data (${n}/${m})`,
    avgResponseLabel: 'Average response time',
    yourTime: (v, n) => `Your time: ${v} · n=${n}`,
    noResponsesYet: 'No responses yet',
    noResponseSample: (n, m) => `Not enough response data (${n}/${m})`,
    avgCompletenessLabel: 'Average completeness (public)',
    yourProfile: (p, n) => `Your profile: ${p}% · n=${n}`,
    verifiedBadgesLabel: 'Verified badges',
    comparedBase: (n) => `Comparison base: ${n} active entities`,
    footerNote:
      'Data anonymously aggregated from active public profiles in the same category and province. No third-party name, contact, or individual metric is exposed.',
  },
  fr: {
    loadErr: 'Impossible de charger les indicateurs comparatifs pour le moment.',
    ariaSection: 'Centre d’indicateurs comparatifs anonymes',
    title: 'Comparatif Anonyme de la Région',
    subtitle: (cat, prov) =>
      `${cat} à ${prov} · uniquement des moyennes agrégées de fiches réelles publiées (aucun nom ni donnée individuelle).`,
    refresh: 'Actualiser',
    insufficientTitle: (c, m) =>
      `Échantillon insuffisant pour la comparaison anonyme (${c} sur ${m} pairs requis).`,
    insufficientBody: (m) =>
      `Pour protéger la confidentialité et ne jamais inventer de chiffres, les moyennes comparatives ne sont affichées que lorsqu’au moins ${m} autres entités actives existent dans la même catégorie et province.`,
    avgPriceLabel: 'Prix de base moyen',
    yourPrice: (v, n) => `Votre prix : ${v} Kz · échantillon n=${n}`,
    noPriceSample: (n, m) => `Échantillon de prix insuffisant (${n}/${m})`,
    avgResponseLabel: 'Temps moyen de réponse',
    yourTime: (v, n) => `Votre temps : ${v} · n=${n}`,
    noResponsesYet: 'Aucune réponse pour le moment',
    noResponseSample: (n, m) => `Échantillon de réponses insuffisant (${n}/${m})`,
    avgCompletenessLabel: 'Complétude moyenne (publique)',
    yourProfile: (p, n) => `Votre profil : ${p}% · n=${n}`,
    verifiedBadgesLabel: 'Labels vérifiés',
    comparedBase: (n) => `Base comparée : ${n} entités actives`,
    footerNote:
      'Données agrégées de manière anonyme à partir des fiches publiques actives de la même catégorie et province. Aucun nom, contact ou indicateur individuel de tiers n’est exposé.',
  },
};

export const EntityInsightsCard: React.FC<EntityInsightsCardProps> = ({
  provinceName,
  categoryLabel,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];
  const locale = LOCALE_MAP[language];

  const { entityProfile, fetchComparativeInsights } = useEntityAuth();
  const [insights, setInsights] = useState<ComparativeInsightsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadInsights = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchComparativeInsights();
      setInsights(data);
    } catch {
      setErrorMsg(c.loadErr);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!entityProfile?.id) return;
    void loadInsights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityProfile?.id, entityProfile?.category, entityProfile?.primaryProvinceId]);

  return (
    <section
      aria-label={c.ariaSection}
      className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-2xs space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#0B2545] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#EA580C]" />
            <span>{c.title}</span>
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">{c.subtitle(categoryLabel, provinceName)}</p>
        </div>

        <button
          type="button"
          onClick={() => void loadInsights()}
          disabled={loading}
          className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{c.refresh}</span>
        </button>
      </div>

      {loading && !insights ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-24 rounded-xl bg-slate-100 border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : errorMsg ? (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
          {errorMsg}
        </div>
      ) : insights && !insights.sufficientSample ? (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3 text-xs">
          <Info className="w-4 h-4 text-[#0B2545] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-[#0B2545]">
              {c.insufficientTitle(insights.peerCount, MIN_PEER_SAMPLE_SIZE)}
            </p>
            <p className="text-slate-600 leading-relaxed">
              {c.insufficientBody(MIN_PEER_SAMPLE_SIZE)}
            </p>
          </div>
        </div>
      ) : insights ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-500 font-bold flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>{c.avgPriceLabel}</span>
              </span>
              {insights.avgPeerPriceAoa !== null ? (
                <>
                  <p className="text-xl font-black text-[#0B2545] tabular-nums">
                    {insights.avgPeerPriceAoa.toLocaleString(locale)} Kz
                  </p>
                  <p className="text-[11px] text-slate-600 tabular-nums">
                    {c.yourPrice(
                      insights.entityPriceAoa.toLocaleString(locale),
                      insights.priceSampleSize
                    )}
                  </p>
                </>
              ) : (
                <p className="text-xs font-semibold text-slate-500 pt-1">
                  {c.noPriceSample(insights.priceSampleSize, MIN_PEER_SAMPLE_SIZE)}
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-500 font-bold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-700" />
                <span>{c.avgResponseLabel}</span>
              </span>
              {insights.avgPeerResponseMinutes !== null ? (
                <>
                  <p className="text-xl font-black text-[#0B2545] tabular-nums">
                    {insights.avgPeerResponseMinutes} min
                  </p>
                  <p className="text-[11px] text-slate-600 tabular-nums">
                    {c.yourTime(
                      insights.entityAvgResponseMinutes !== null
                        ? `${insights.entityAvgResponseMinutes} min`
                        : c.noResponsesYet,
                      insights.responseSampleSize
                    )}
                  </p>
                </>
              ) : (
                <p className="text-xs font-semibold text-slate-500 pt-1">
                  {c.noResponseSample(insights.responseSampleSize, MIN_PEER_SAMPLE_SIZE)}
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-500 font-bold">{c.avgCompletenessLabel}</span>
              <p className="text-xl font-black text-[#0B2545] tabular-nums">
                {insights.avgPeerCompletenessPct}%
              </p>
              <p className="text-[11px] text-slate-600 tabular-nums">
                {c.yourProfile(insights.entityCompletenessPct, insights.peerCount)}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-500 font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>{c.verifiedBadgesLabel}</span>
              </span>
              <p className="text-xl font-black text-[#0B2545] tabular-nums">
                {insights.verifiedPeersPct}%
              </p>
              <p className="text-[11px] text-slate-600 tabular-nums">
                {c.comparedBase(insights.peerCount)}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-500">{c.footerNote}</p>
        </div>
      ) : null}
    </section>
  );
};
