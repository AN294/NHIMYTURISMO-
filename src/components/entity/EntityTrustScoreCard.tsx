import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  Info,
  Lightbulb,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { computeEntityTrustScore } from '../../lib/trustScore';
import {
  getTrustActionLabel,
  getTrustClosingStatusLabel,
  getTrustComplianceItemLabel,
} from '../../lib/trustScoreLabels';
import { getEntityStatusBadgeClasses, getEntityStatusLabel } from '../../lib/entityStateMachine';
import { EntityProfileDoc, EntityReviewDoc } from '../../types';

interface EntityTrustScoreCardProps {
  entityProfile: EntityProfileDoc;
  catalogCount: number;
  reviews: Array<Pick<EntityReviewDoc, 'rating'>>;
}

/**
 * Painel operacional PRÓPRIO de TrustScore para a entidade (Secção 7.5).
 * SEGURANÇA:
 * - Usa audience: 'entity' (ignora qualquer array de moderação).
 * - NUNCA consulta nem expõe moderationReports, denunciantes ou alertas internos de integridade.
 * - Calcula apenas com dados que já pertencem / estão visíveis à própria entidade.
 */
export const EntityTrustScoreCard: React.FC<EntityTrustScoreCardProps> = ({
  entityProfile,
  catalogCount,
  reviews,
}) => {
  const { language, t } = useTranslation();

  const breakdown = useMemo(() => {
    let count = 0;
    let sum = 0;
    for (const r of reviews) {
      if (typeof r.rating !== 'number' || !Number.isFinite(r.rating)) continue;
      count += 1;
      sum += Math.max(0, Math.min(5, r.rating));
    }
    return computeEntityTrustScore({
      entity: entityProfile,
      catalogCount,
      reviewStats: count > 0 ? { count, avgRating: sum / count } : null,
      audience: 'entity',
    });
  }, [entityProfile, catalogCount, reviews]);

  const l = {
    eyebrow:
      language === 'en'
        ? 'Operational Trust Score'
        : language === 'fr'
          ? 'Score de Confiance Opérationnel'
          : 'Índice de Confiança Operacional',
    title:
      language === 'en'
        ? 'How your profile performs'
        : language === 'fr'
          ? 'Performance de votre profil'
          : 'Como está o desempenho do teu perfil',
    subtitle:
      language === 'en'
        ? 'Based on your profile completeness, documentary compliance, response speed, verified reviews, and monthly closing regularity.'
        : language === 'fr'
          ? 'Calculé à partir de la complétude du profil, la conformité documentaire, la réactivité, les avis vérifiés et la clôture mensuelle.'
          : 'Calculado com base na completude do perfil, conformidade documental, rapidez de resposta, avaliações verificadas e fecho mensal.',
    pillars: {
      completeness:
        language === 'en' ? 'Completeness' : language === 'fr' ? 'Complétude' : 'Completude',
      compliance:
        language === 'en' ? 'Compliance' : language === 'fr' ? 'Conformité' : 'Conformidade',
      responseTime:
        language === 'en' ? 'Response' : language === 'fr' ? 'Réponse' : 'Resposta',
      reviews: language === 'en' ? 'Reviews' : language === 'fr' ? 'Avis' : 'Avaliações',
      monthlyClosing:
        language === 'en' ? 'Monthly closing' : language === 'fr' ? 'Clôture mensuelle' : 'Fecho mensal',
    },
    noData: language === 'en' ? 'N/A' : 'N/D',
    missingTitle:
      language === 'en'
        ? 'Missing criteria'
        : language === 'fr'
          ? 'Critères manquants'
          : 'Critérios em falta',
    missingNone:
      language === 'en'
        ? 'All operational and documentary items are filled in.'
        : language === 'fr'
          ? 'Tous les éléments opérationnels et documentaires sont complets.'
          : 'Todos os critérios operacionais e documentais estão preenchidos.',
    recsTitle:
      language === 'en'
        ? 'Recommended next steps'
        : language === 'fr'
          ? 'Actions recommandées'
          : 'Recomendações para melhorar',
    recsNone:
      language === 'en'
        ? 'Great work! Your profile meets all current recommendations.'
        : language === 'fr'
          ? 'Bravo ! Votre profil respecte toutes les recommandations actuelles.'
          : 'Excelente! O teu perfil cumpre todas as recomendações atuais.',
    moderationDisclaimer:
      language === 'en'
        ? 'This score reflects only your operational and documentary indicators; any moderation reviews are handled separately by the NHIMY team.'
        : language === 'fr'
          ? 'Ce score reflète uniquement vos indicateurs opérationnels et documentaires ; toute révision de modération est gérée séparément par l’équipe NHIMY.'
          : 'Esta pontuação reflete apenas os indicadores operacionais e documentais do teu perfil; eventuais decisões de moderação são geridas separadamente pela equipa NHIMY.',
    pendingComplianceLabel:
      language === 'en'
        ? 'Pending compliance items'
        : language === 'fr'
          ? 'Éléments de conformité en attente'
          : 'Pendências de conformidade',
  };

  const bandMeta = {
    excellent: {
      label: t.ext.adminPanel.trustBandExcellent,
      cls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      bar: 'bg-emerald-600',
    },
    good: {
      label: t.ext.adminPanel.trustBandGood,
      cls: 'bg-blue-100 text-blue-800 border-blue-200',
      bar: 'bg-blue-600',
    },
    attention: {
      label: t.ext.adminPanel.trustBandAttention,
      cls: 'bg-amber-100 text-amber-800 border-amber-200',
      bar: 'bg-amber-500',
    },
    priority: {
      label: t.ext.adminPanel.trustBandPriority,
      cls: 'bg-rose-100 text-rose-800 border-rose-200',
      bar: 'bg-rose-600',
    },
  }[breakdown.band];

  const pillarIcons = {
    completeness: <CheckCircle2 className="w-3.5 h-3.5 text-[#EA580C]" />,
    compliance: <FileCheck2 className="w-3.5 h-3.5 text-[#0B2545]" />,
    responseTime: <Clock className="w-3.5 h-3.5 text-sky-700" />,
    reviews: <Star className="w-3.5 h-3.5 text-amber-500" />,
    monthlyClosing: <CalendarCheck className="w-3.5 h-3.5 text-emerald-700" />,
  };

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{l.eyebrow}</span>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-extrabold text-[#0B2545]">{l.title}</h3>
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${getEntityStatusBadgeClasses(
                breakdown.entityStatus
              )}`}
            >
              {getEntityStatusLabel(breakdown.entityStatus, language)}
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{l.subtitle}</p>
        </div>

        <div className="text-right shrink-0">
          <div className="flex items-baseline justify-end gap-1.5">
            <span className="text-3xl font-black text-[#0B2545] tabular-nums">
              {breakdown.totalScore}
            </span>
            <span className="text-xs font-bold text-slate-500">/ 100</span>
          </div>
          <span
            className={`inline-block mt-1 px-2.5 py-0.5 rounded-lg border text-[11px] font-extrabold ${bandMeta.cls}`}
          >
            {bandMeta.label}
          </span>
        </div>
      </div>

      <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
        <div
          className={`h-full transition-[width] duration-300 ${bandMeta.bar}`}
          style={{ width: `${breakdown.totalScore}%` }}
        />
      </div>

      {/* 5 Pillars Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
        {breakdown.pillars.map((p) => (
          <div
            key={p.key}
            className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
          >
            <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
              {pillarIcons[p.key]}
              <span className="truncate">{l.pillars[p.key]}</span>
            </span>
            <div className="text-lg font-extrabold text-[#0B2545] tabular-nums">
              {p.hasData && p.score !== null ? `${p.score}/100` : l.noData}
            </div>
            <span className="text-[10px] text-slate-500 tabular-nums block">
              {p.hasData
                ? `${p.effectiveWeight}%`
                : p.key === 'monthlyClosing'
                  ? getTrustClosingStatusLabel(breakdown.monthlyClosing.status, language)
                  : `${p.baseWeight}% → ${l.noData}`}
            </span>
          </div>
        ))}
      </div>

      {/* Missing Criteria & Actionable Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2">
          <strong className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
            <span>
              {l.missingTitle} ({breakdown.missingItems.length})
            </span>
          </strong>
          {breakdown.missingItems.length === 0 ? (
            <p className="text-[11px] text-emerald-800 font-semibold">{l.missingNone}</p>
          ) : (
            <ul className="space-y-1 text-[11px] text-amber-950 list-disc pl-4">
              {breakdown.missingItems.map((key) => (
                <li key={key}>{getTrustActionLabel(key, language).missingLabel}</li>
              ))}
            </ul>
          )}
          {breakdown.compliance.missingFields.length > 0 && (
            <p className="text-[10px] text-amber-900/80 pt-1 border-t border-amber-200/70">
              {l.pendingComplianceLabel}:{' '}
              {breakdown.compliance.items
                .filter((i) => i.status === 'missing' || i.status === 'expired')
                .map((i) => getTrustComplianceItemLabel(i.key, language))
                .join(', ')}
            </p>
          )}
        </div>

        <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2">
          <strong className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B2545] flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
            <span>
              {l.recsTitle} ({breakdown.recommendations.length})
            </span>
          </strong>
          {breakdown.recommendations.length === 0 ? (
            <p className="text-[11px] text-emerald-800 font-semibold">{l.recsNone}</p>
          ) : (
            <ul className="space-y-1.5 text-[11px] text-[#0B2545]">
              {breakdown.recommendations.slice(0, 6).map((rec) => (
                <li key={rec.key} className="flex items-start gap-1.5">
                  <span
                    className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                      rec.priority === 'high'
                        ? 'bg-rose-500'
                        : rec.priority === 'medium'
                          ? 'bg-amber-500'
                          : 'bg-blue-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {getTrustActionLabel(rec.key, language).recommendation}
                    {rec.impactHint && (
                      <span className="ml-1 font-bold text-slate-600 tabular-nums">
                        ({rec.impactHint})
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-500 flex items-start gap-1.5">
        <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{l.moderationDisclaimer}</span>
      </p>
    </div>
  );
};
