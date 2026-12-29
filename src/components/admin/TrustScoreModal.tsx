import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lightbulb,
  MinusCircle,
  ShieldAlert,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import {
  CONFIRMED_REPORT_PENALTY,
  MAX_MODERATION_PENALTY,
  OPEN_REPORT_PENALTY,
  TrustScoreBreakdown,
} from '../../lib/trustScore';
import {
  getTrustActionLabel,
  getTrustClosingStatusLabel,
  getTrustComplianceItemLabel,
} from '../../lib/trustScoreLabels';
import { getEntityStatusBadgeClasses, getEntityStatusLabel } from '../../lib/entityStateMachine';
import { EntityProfileDoc } from '../../types';

interface TrustScoreModalProps {
  entity: EntityProfileDoc | null;
  breakdown: TrustScoreBreakdown | null;
  onClose: () => void;
}

export const TrustScoreModal: React.FC<TrustScoreModalProps> = ({
  entity,
  breakdown,
  onClose,
}) => {
  const { t, language } = useTranslation();
  const closeLabel = language === 'en' ? 'Close' : language === 'fr' ? 'Fermer' : 'Fechar';
  const ofHundredLabel =
    language === 'en'
      ? `${breakdown?.totalScore ?? 0} out of 100`
      : language === 'fr'
        ? `${breakdown?.totalScore ?? 0} sur 100`
        : `${breakdown?.totalScore ?? 0} de 100`;
  const realResponsesLabel =
    language === 'en'
      ? 'real responses'
      : language === 'fr'
        ? 'réponses réelles'
        : 'respostas reais';
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const l = {
    complianceTitle:
      language === 'en'
        ? 'Documentary Compliance'
        : language === 'fr'
          ? 'Conformité Documentaire'
          : 'Conformidade Documental',
    exemptLabel: language === 'en' ? 'Exempt' : language === 'fr' ? 'Dispensé' : 'Dispensado',
    expiredLabel: language === 'en' ? 'Expired' : language === 'fr' ? 'Expirado' : 'Expirado',
    closingTitle:
      language === 'en'
        ? 'Monthly Closing Regularity'
        : language === 'fr'
          ? 'Régularité de Clôture Mensuelle'
          : 'Regularidade do Fecho Mensal',
    notRequiredNote:
      language === 'en'
        ? 'Not required yet (respects launch cutoff and entity creation date). Weight redistributed automatically.'
        : language === 'fr'
          ? 'Pas encore requis (respecte la date de lancement et de création). Poids redistribué automatiquement.'
          : 'Ainda não exigível (respeita o corte de lançamento e a criação da entidade). Peso redistribuído automaticamente.',
    refPeriodLabel:
      language === 'en' ? 'Ref. period' : language === 'fr' ? 'Période réf.' : 'Período ref.',
    nonExistentTitle:
      language === 'en'
        ? 'Integrity alert: Tourist reported place did not exist'
        : language === 'fr'
          ? 'Alerte d’intégrité : Lieu signalé comme inexistant'
          : 'Alerta de integridade: Turista reportou que o local não existia',
    nonExistentBody: (n: number) =>
      language === 'en'
        ? `${n} verified review(s) flagged placeActuallyExisted = false. Visual alert only (0 automatic penalty points to avoid duplicating moderationReports). Manual admin review recommended.`
        : language === 'fr'
          ? `${n} avis vérifié(s) signalent placeActuallyExisted = false. Alerte visuelle uniquement (0 pt de pénalité automatique pour éviter tout doublon avec moderationReports). Révision manuelle recommandée.`
          : `${n} avaliação(ões) verificada(s) marcaram placeActuallyExisted = false. Apenas alerta visual (0 pts de penalização automática para não duplicar com moderationReports). Recomenda-se revisão manual.`,
    missingTitle:
      language === 'en'
        ? 'Missing criteria'
        : language === 'fr'
          ? 'Critères manquants'
          : 'Critérios em falta',
    missingNone:
      language === 'en'
        ? 'No missing operational or documentary criteria.'
        : language === 'fr'
          ? 'Aucun critère opérationnel ou documentaire manquant.'
          : 'Sem critérios operacionais ou documentais em falta.',
    recsTitle:
      language === 'en'
        ? 'Practical recommendations to improve'
        : language === 'fr'
          ? 'Recommandations pratiques pour s’améliorer'
          : 'Recomendações práticas para melhorar',
    recsNone:
      language === 'en'
        ? 'Profile meets all current trust recommendations.'
        : language === 'fr'
          ? 'Le profil respecte toutes les recommandations actuelles.'
          : 'O perfil cumpre todas as recomendações atuais de confiança.',
    formulaNote:
      language === 'en'
        ? 'Weights: Completeness 30% · Compliance 20% · Response 15% · Reviews 25% · Monthly closing 10% (when applicable). Minus moderation report penalties (max -45 pts).'
        : language === 'fr'
          ? 'Pondérations : Complétude 30 % · Conformité 20 % · Réponse 15 % · Avis 25 % · Clôture mensuelle 10 % (si applicable). Moins pénalités de modération (max -45 pts).'
          : 'Pesos: Completude 30% · Conformidade 20% · Resposta 15% · Avaliações 25% · Fecho mensal 10% (quando exigível). Desconta penalizações por denúncias (máx. -45 pts).',
    entityStatusPrefix:
      language === 'en' ? 'Status' : language === 'fr' ? 'Statut' : 'Estado',
  };

  useEffect(() => {
    if (!entity || !breakdown) return;
    closeBtnRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [entity, breakdown, onClose]);

  if (!entity || !breakdown) return null;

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

  const checkLabels = {
    coverPhoto: t.ext.adminPanel.trustCheckCover,
    video: t.ext.adminPanel.trustCheckVideo,
    description: t.ext.adminPanel.trustCheckDesc,
    basePrice: t.ext.adminPanel.trustCheckPrice,
    catalog: t.ext.adminPanel.trustCheckCatalog,
    validGps: t.ext.adminPanel.trustCheckGps,
  };

  const completenessPillar = breakdown.pillars.find((p) => p.key === 'completeness')!;
  const compliancePillar = breakdown.pillars.find((p) => p.key === 'compliance')!;
  const responsePillar = breakdown.pillars.find((p) => p.key === 'responseTime')!;
  const reviewsPillar = breakdown.pillars.find((p) => p.key === 'reviews')!;
  const closingPillar = breakdown.pillars.find((p) => p.key === 'monthlyClosing')!;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="trust-score-modal-title"
    >
      <div
        className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#0B2545] text-white flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-orange-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.ext.adminPanel.trustModalTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 id="trust-score-modal-title" className="text-lg font-extrabold">
                {entity.name}
              </h3>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${getEntityStatusBadgeClasses(
                  breakdown.entityStatus
                )}`}
              >
                {l.entityStatusPrefix}: {getEntityStatusLabel(breakdown.entityStatus, language)}
              </span>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            aria-label={closeLabel}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Headline Score */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <span className="text-3xl font-black text-[#0B2545] tabular-nums">
                  {breakdown.totalScore}
                  <span className="text-sm font-bold text-slate-600"> / 100</span>
                </span>
                <span
                  className={`px-2.5 py-1 rounded-lg border font-extrabold text-[11px] ${bandMeta.cls}`}
                >
                  {bandMeta.label}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 max-w-lg">{l.formulaNote}</p>
            </div>
            <div className="text-right tabular-nums space-y-0.5">
              <div className="text-[11px] text-slate-600">
                {t.ext.adminPanel.trustPillarsRatioPrefix}{' '}
                <strong>
                  {breakdown.dataPillarsCount}/{breakdown.totalAvailablePillars}
                </strong>
              </div>
              <div className="text-[11px] text-slate-700">
                {t.ext.adminPanel.trustBaseScoreLabel}:{' '}
                <strong>{breakdown.baseWeightedScore.toFixed(1)}</strong>
              </div>
              <div className="text-[11px] text-rose-700 font-bold">
                {t.ext.adminPanel.trustPenaltyAppliedLabel}: -{breakdown.penalties.appliedPenaltyPoints}{' '}
                pts
              </div>
            </div>
          </div>

          <div
            className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden"
            role="progressbar"
            aria-valuenow={breakdown.totalScore}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${t.ext.adminPanel.trustModalTitle}: ${ofHundredLabel}`}
          >
            <div
              className={`h-full transition-[width] duration-300 ${bandMeta.bar}`}
              style={{ width: `${breakdown.totalScore}%` }}
            />
          </div>

          {/* Admin-only visual integrity alert for placeActuallyExisted === false (NO automatic point penalty) */}
          {breakdown.integrityAlerts.flaggedNonExistentReviewsCount > 0 && (
            <div className="p-3.5 rounded-xl border-2 border-rose-400 bg-rose-50 text-rose-950 flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <strong className="block text-xs font-extrabold">{l.nonExistentTitle}</strong>
                <p className="text-[11px] leading-relaxed">
                  {l.nonExistentBody(breakdown.integrityAlerts.flaggedNonExistentReviewsCount)}
                </p>
              </div>
            </div>
          )}

          {/* Pillar 1: Completeness */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm text-[#0B2545]">
                1. {t.ext.adminPanel.trustPillarCompleteness}
              </strong>
              <span className="tabular-nums font-extrabold text-[#0B2545]">
                {breakdown.completeness.score}/100 · {completenessPillar.baseWeight}%{' '}
                {completenessPillar.effectiveWeight !== completenessPillar.baseWeight && (
                  <span className="text-orange-700">→ {completenessPillar.effectiveWeight}%</span>
                )}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {breakdown.completeness.items.map((item) => (
                <div
                  key={item.key}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-1.5 text-slate-700">
                    {item.status === 'complete' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : item.status === 'no_data' ? (
                      <MinusCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                    <span>{checkLabels[item.key]}</span>
                  </span>
                  <span className="font-mono text-[11px] font-bold tabular-nums text-slate-600">
                    {item.status === 'no_data' ? 'N/D' : `${item.earnedPoints}/${item.maxPoints}`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pillar 2: Documentary Compliance (Fase 1) */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm text-[#0B2545] flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-[#0B2545]" aria-hidden="true" />
                <span>2. {l.complianceTitle}</span>
              </strong>
              <span className="tabular-nums font-extrabold text-[#0B2545]">
                {breakdown.compliance.score}/100 · {compliancePillar.baseWeight}%{' '}
                {compliancePillar.effectiveWeight !== compliancePillar.baseWeight && (
                  <span className="text-orange-700">→ {compliancePillar.effectiveWeight}%</span>
                )}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {breakdown.compliance.items.map((item) => (
                <div
                  key={item.key}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-1.5 text-slate-700">
                    {item.status === 'complete' || item.status === 'exempt' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : item.status === 'expired' ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                    <span>
                      {getTrustComplianceItemLabel(item.key, language)}
                      {item.status === 'exempt' && (
                        <span className="ml-1 text-[10px] font-bold text-slate-500">
                          ({l.exemptLabel})
                        </span>
                      )}
                      {item.status === 'expired' && (
                        <span className="ml-1 text-[10px] font-bold text-rose-700">
                          ({l.expiredLabel})
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] font-bold tabular-nums text-slate-600">
                    {item.earnedPoints}/{item.maxPoints}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pillar 3: Response Time */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm text-[#0B2545] flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#EA580C]" />
                <span>3. {t.ext.adminPanel.trustPillarResponse}</span>
              </strong>
              {breakdown.response.hasData ? (
                <span className="tabular-nums font-extrabold text-[#0B2545]">
                  {breakdown.response.score}/100 · {responsePillar.baseWeight}%
                  {responsePillar.effectiveWeight !== responsePillar.baseWeight && (
                    <span className="text-orange-700"> → {responsePillar.effectiveWeight}%</span>
                  )}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold text-[10px]">
                  {t.ext.adminPanel.trustNoDataBadge}
                </span>
              )}
            </div>
            {breakdown.response.hasData ? (
              <p className="text-slate-600 tabular-nums">
                {t.ext.adminPanel.trustResponseAvgPrefix}{' '}
                <strong>{Math.round(breakdown.response.avgMinutes || 0)} min</strong> (
                {breakdown.response.responseCount} {realResponsesLabel})
              </p>
            ) : (
              <p className="text-slate-500">
                {t.ext.adminPanel.trustRedistributedNote} ({responsePillar.baseWeight}%).
              </p>
            )}
          </div>

          {/* Pillar 4: Reviews */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm text-[#0B2545] flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500" />
                <span>4. {t.ext.adminPanel.trustPillarReviews}</span>
              </strong>
              {breakdown.reviews.hasData ? (
                <span className="tabular-nums font-extrabold text-[#0B2545]">
                  {breakdown.reviews.score}/100 · {reviewsPillar.baseWeight}%
                  {reviewsPillar.effectiveWeight !== reviewsPillar.baseWeight && (
                    <span className="text-orange-700"> → {reviewsPillar.effectiveWeight}%</span>
                  )}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold text-[10px]">
                  {t.ext.adminPanel.trustNoDataBadge}
                </span>
              )}
            </div>
            {breakdown.reviews.hasData ? (
              <p className="text-slate-600 tabular-nums">
                <strong>{breakdown.reviews.averageRating?.toFixed(2)} ★</strong> (
                {breakdown.reviews.reviewsCount}) · {t.ext.adminPanel.trustConfidenceLabel}:{' '}
                <strong>{Math.round((breakdown.reviews.confidenceFactor || 1) * 100)}%</strong>
              </p>
            ) : (
              <p className="text-slate-500">
                {t.ext.adminPanel.trustRedistributedNote} ({reviewsPillar.baseWeight}%).
              </p>
            )}
          </div>

          {/* Pillar 5: Monthly Closing Regularity */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm text-[#0B2545] flex items-center gap-1.5">
                <CalendarCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>5. {l.closingTitle}</span>
              </strong>
              {breakdown.monthlyClosing.applicable && breakdown.monthlyClosing.score !== null ? (
                <span className="tabular-nums font-extrabold text-[#0B2545]">
                  {breakdown.monthlyClosing.score}/100 · {closingPillar.baseWeight}%
                  {closingPillar.effectiveWeight !== closingPillar.baseWeight && (
                    <span className="text-orange-700"> → {closingPillar.effectiveWeight}%</span>
                  )}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold text-[10px]">
                  {t.ext.adminPanel.trustNoDataBadge}
                </span>
              )}
            </div>
            {breakdown.monthlyClosing.applicable ? (
              <p className="text-slate-600 tabular-nums">
                <strong>
                  {getTrustClosingStatusLabel(breakdown.monthlyClosing.status, language)}
                </strong>{' '}
                · {l.refPeriodLabel}: {breakdown.monthlyClosing.periodKey}
              </p>
            ) : (
              <p className="text-slate-500">{l.notRequiredNote}</p>
            )}
          </div>

          {/* Missing Criteria & Practical Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2">
              <strong className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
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
            </div>

            <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2">
              <strong className="text-xs font-extrabold uppercase tracking-wider text-[#0B2545] flex items-center gap-1.5">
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

          {/* Moderation Penalties (Admin Exclusive) */}
          <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm text-rose-900">
                {t.ext.adminPanel.trustPenaltyHeading}
              </strong>
              <span className="font-extrabold text-rose-700 tabular-nums">
                -{breakdown.penalties.appliedPenaltyPoints} / -{MAX_MODERATION_PENALTY} pts
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 tabular-nums">
              <div className="p-2.5 rounded-lg bg-white border border-rose-100">
                <div className="text-[10px] text-slate-500">
                  {t.ext.adminPanel.trustOpenReportsLabel}
                </div>
                <div className="font-extrabold text-amber-700 mt-0.5">
                  {breakdown.penalties.openReportsCount} (-
                  {breakdown.penalties.openReportsCount * OPEN_REPORT_PENALTY} pts)
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-rose-100">
                <div className="text-[10px] text-slate-500">
                  {t.ext.adminPanel.trustConfirmedReportsLabel}
                </div>
                <div className="font-extrabold text-rose-700 mt-0.5">
                  {breakdown.penalties.confirmedReportsCount} (-
                  {breakdown.penalties.confirmedReportsCount * CONFIRMED_REPORT_PENALTY} pts)
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-rose-100">
                <div className="text-[10px] text-slate-500">
                  {t.ext.adminPanel.trustDismissedReportsLabel}
                </div>
                <div className="font-extrabold text-slate-600 mt-0.5">
                  {breakdown.penalties.dismissedReportsCount} (0 pts)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
