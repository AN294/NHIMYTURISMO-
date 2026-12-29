import { isValidAngolaCoordinates } from './geocoding';
import {
  AlvarasExpiryTier,
  evaluateAlvaraExpiry,
  evaluateEntityComplianceCompleteness,
  isValidAngolaNif,
  isValidIsoDateOnly,
  MissingComplianceResult,
} from './entityCompliance';
import {
  EntityLifecycleStatus,
  resolveEntityLifecycleStatus,
} from './entityStateMachine';
import { evaluateEntityMonthlyClosingStatus } from './monthlyClosing';
import {
  EntityProfileDoc,
  ModerationReportDoc,
  MonthlyClosingTrackingStatus,
  VerifiedReviewDoc,
} from '../types';

export type TrustScoreBand = 'excellent' | 'good' | 'attention' | 'priority';
export type TrustScoreAudience = 'admin' | 'entity';
export type TrustScorePillarKey =
  | 'completeness'
  | 'compliance'
  | 'responseTime'
  | 'reviews'
  | 'monthlyClosing';

export interface TrustScoreChecklistItem {
  key: 'coverPhoto' | 'video' | 'description' | 'basePrice' | 'catalog' | 'validGps';
  maxPoints: number;
  earnedPoints: number;
  status: 'complete' | 'missing' | 'no_data';
}

export interface TrustScoreComplianceItem {
  key: 'nif' | 'alvaraNumber' | 'alvaraExpiresAt' | 'alvaraDocument' | 'staffCount' | 'capacityValue';
  maxPoints: number;
  earnedPoints: number;
  status: 'complete' | 'missing' | 'expired' | 'exempt';
}

export type TrustScoreActionKey =
  | 'coverPhoto'
  | 'video'
  | 'description'
  | 'basePrice'
  | 'catalog'
  | 'validGps'
  | 'nif'
  | 'alvaraNumber'
  | 'alvaraExpiresAt'
  | 'alvaraExpired'
  | 'alvaraExpiringSoon'
  | 'alvaraDocument'
  | 'staffCount'
  | 'capacityValue'
  | 'monthlyClosingOverdue2m'
  | 'monthlyClosingOverdue1m'
  | 'monthlyClosingPending'
  | 'slowResponse'
  | 'lowReviews'
  | 'entityStatusExpired'
  | 'entityStatusSuspended'
  | 'entityStatusRejected';

export interface TrustScoreRecommendation {
  key: TrustScoreActionKey;
  pillar: TrustScorePillarKey | 'status';
  priority: 'high' | 'medium' | 'low';
  impactHint?: string;
}

export interface TrustScorePillar {
  key: TrustScorePillarKey;
  baseWeight: number;
  effectiveWeight: number; // 0 when no real data / not applicable
  hasData: boolean;
  score: number | null; // 0..100 when hasData === true
}

export interface TrustScoreBreakdown {
  audience: TrustScoreAudience;
  totalScore: number; // 0..100 rounded integer
  band: TrustScoreBand;
  baseWeightedScore: number; // 0..100 before moderation penalty
  dataPillarsCount: number; // active pillars with real data
  totalAvailablePillars: number; // 4 when closing not required yet, else 5
  entityStatus: EntityLifecycleStatus;
  completeness: {
    score: number; // 0..100
    items: TrustScoreChecklistItem[];
    catalogCount: number | null; // null if not yet loaded
  };
  compliance: {
    score: number; // 0..100
    isComplete: boolean;
    alvaraExempt: boolean;
    alvaraExpiryTier: AlvarasExpiryTier | null;
    daysUntilAlvaraExpiry: number | null;
    missingFields: MissingComplianceResult['missingFields'];
    items: TrustScoreComplianceItem[];
  };
  response: {
    hasData: boolean;
    score: number | null;
    avgMinutes: number | null;
    responseCount: number;
  };
  reviews: {
    hasData: boolean;
    score: number | null;
    rawRatingScore: number | null;
    confidenceFactor: number | null;
    averageRating: number | null;
    reviewsCount: number;
  };
  monthlyClosing: {
    applicable: boolean;
    status: MonthlyClosingTrackingStatus;
    periodKey: string;
    missingConsecutiveMonths: number;
    score: number | null;
  };
  /** Alerta visual EXCLUSIVO do Admin (sem penalização automática de pontos) */
  integrityAlerts: {
    flaggedNonExistentReviewsCount: number;
  };
  penalties: {
    openReportsCount: number;
    confirmedReportsCount: number;
    dismissedReportsCount: number;
    rawPenaltyPoints: number;
    appliedPenaltyPoints: number; // capped at 45 (always 0 for audience === 'entity')
  };
  missingItems: TrustScoreActionKey[];
  recommendations: TrustScoreRecommendation[];
  pillars: TrustScorePillar[];
}

export const TRUST_PILLAR_WEIGHTS = {
  completeness: 30,
  compliance: 20,
  responseTime: 15,
  reviews: 25,
  monthlyClosing: 10,
} as const;

export const MAX_MODERATION_PENALTY = 45;
export const OPEN_REPORT_PENALTY = 10;
export const CONFIRMED_REPORT_PENALTY = 15;

export function normalizeSearchText(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function parseFirestoreTimestampMs(ts: unknown): number | null {
  if (!ts) return null;
  if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) return ts;
  if (ts instanceof Date) {
    const ms = ts.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toMillis' in ts &&
    typeof (ts as { toMillis: () => number }).toMillis === 'function'
  ) {
    const ms = (ts as { toMillis: () => number }).toMillis();
    return Number.isFinite(ms) ? ms : null;
  }
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    const d = (ts as { toDate: () => Date }).toDate();
    const ms = d.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    const sec = Number((ts as { seconds?: unknown }).seconds);
    if (Number.isFinite(sec) && sec > 0) return sec * 1000;
  }
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function scoreResponseMinutes(minutes: number): number {
  if (minutes <= 15) return 100;
  if (minutes <= 30) return 90;
  if (minutes <= 60) return 78;
  if (minutes <= 120) return 65;
  if (minutes <= 240) return 50;
  if (minutes <= 720) return 35;
  return 20;
}

function scoreMonthlyClosingStatus(status: MonthlyClosingTrackingStatus): number | null {
  switch (status) {
    case 'not_required_yet':
      return null;
    case 'confirmed_on_time':
      return 100;
    case 'pending':
      return 80;
    case 'confirmed_overdue':
      return 75;
    case 'overdue_1m':
      return 35;
    case 'overdue_2m_plus':
      return 0;
  }
}

function classifyBand(score: number): TrustScoreBand {
  if (score >= 80) return 'excellent';
  if (score >= 60) return 'good';
  if (score >= 40) return 'attention';
  return 'priority';
}

export function aggregateReviewsByEntity(
  reviews: VerifiedReviewDoc[]
): Record<string, { count: number; avgRating: number; nonExistentCount: number }> {
  const buckets: Record<string, { count: number; sum: number; nonExistentCount: number }> = {};
  for (const r of reviews) {
    if (!r.entityId || typeof r.rating !== 'number' || !Number.isFinite(r.rating)) continue;
    const b = buckets[r.entityId] || { count: 0, sum: 0, nonExistentCount: 0 };
    b.count += 1;
    b.sum += Math.max(0, Math.min(5, r.rating));
    if (r.placeActuallyExisted === false) {
      b.nonExistentCount += 1;
    }
    buckets[r.entityId] = b;
  }
  const result: Record<string, { count: number; avgRating: number; nonExistentCount: number }> = {};
  for (const [entityId, b] of Object.entries(buckets)) {
    result[entityId] = {
      count: b.count,
      avgRating: b.sum / b.count,
      nonExistentCount: b.nonExistentCount,
    };
  }
  return result;
}

const PRIORITY_ORDER: Record<TrustScoreRecommendation['priority'], number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function computeEntityTrustScore(params: {
  entity: EntityProfileDoc;
  catalogCount: number | null; // null if count unavailable/not loaded
  reviewStats?: { count: number; avgRating: number; nonExistentCount?: number } | null;
  reports?: ModerationReportDoc[];
  audience?: TrustScoreAudience;
  nowMs?: number;
}): TrustScoreBreakdown {
  const {
    entity,
    catalogCount,
    reviewStats,
    reports = [],
    audience = 'admin',
    nowMs = Date.now(),
  } = params;

  const isAdminAudience = audience === 'admin';
  const entityStatus = resolveEntityLifecycleStatus(entity, nowMs);

  // 1. Profile Completeness (30%)
  const hasCoverPhoto = Boolean(entity.entrancePhotoUrl?.trim());
  const hasVideo = Boolean(entity.promoVideoUrl?.trim() || entity.houseVideoUrl?.trim());
  const longestDescLen = Math.max(
    (entity.descriptionPt || '').trim().length,
    (entity.descriptionEn || '').trim().length,
    (entity.descriptionFr || '').trim().length
  );
  const hasDescription = longestDescLen >= 20;
  const hasBasePrice = Number(entity.basePriceAoa) > 0;
  const hasValidGps =
    entity.hasValidGps === true && isValidAngolaCoordinates(entity.latitude, entity.longitude);

  const checklist: TrustScoreChecklistItem[] = [
    {
      key: 'coverPhoto',
      maxPoints: 18,
      earnedPoints: hasCoverPhoto ? 18 : 0,
      status: hasCoverPhoto ? 'complete' : 'missing',
    },
    {
      key: 'video',
      maxPoints: 12,
      earnedPoints: hasVideo ? 12 : 0,
      status: hasVideo ? 'complete' : 'missing',
    },
    {
      key: 'description',
      maxPoints: 20,
      earnedPoints: hasDescription ? 20 : 0,
      status: hasDescription ? 'complete' : 'missing',
    },
    {
      key: 'basePrice',
      maxPoints: 15,
      earnedPoints: hasBasePrice ? 15 : 0,
      status: hasBasePrice ? 'complete' : 'missing',
    },
    {
      key: 'catalog',
      maxPoints: 15,
      earnedPoints: catalogCount === null ? 0 : catalogCount > 0 ? 15 : 0,
      status: catalogCount === null ? 'no_data' : catalogCount > 0 ? 'complete' : 'missing',
    },
    {
      key: 'validGps',
      maxPoints: 20,
      earnedPoints: hasValidGps ? 20 : 0,
      status: hasValidGps ? 'complete' : 'missing',
    },
  ];

  const availableCompletenessMax = checklist.reduce(
    (sum, item) => (item.status === 'no_data' ? sum : sum + item.maxPoints),
    0
  );
  const earnedCompleteness = checklist.reduce((sum, item) => sum + item.earnedPoints, 0);
  const completenessScore =
    availableCompletenessMax > 0
      ? Math.round((earnedCompleteness / availableCompletenessMax) * 100)
      : 0;

  // 2. Documentary Compliance (20% — Fase 1)
  const complianceResult = evaluateEntityComplianceCompleteness(entity);
  const alvaraExpiry = evaluateAlvaraExpiry(entity, nowMs);
  const alvaraExempt = entity.alvaraNotApplicable === true;
  const hasNif = isValidAngolaNif(entity.nif);
  const hasAlvaraNum = Boolean(String(entity.alvaraNumber || '').trim());
  const hasAlvaraDate = isValidIsoDateOnly(entity.alvaraExpiresAt);
  const isAlvaraExp = alvaraExpiry?.tier === 'expired';
  const hasAlvaraDoc = Boolean(String(entity.alvaraStoragePath || '').trim());
  const hasStaffCount =
    typeof entity.staffCount === 'number' && Number.isFinite(entity.staffCount) && entity.staffCount >= 0;
  const hasCapacity =
    typeof entity.capacityValue === 'number' &&
    Number.isFinite(entity.capacityValue) &&
    entity.capacityValue >= 0;

  const complianceItems: TrustScoreComplianceItem[] = [
    {
      key: 'nif',
      maxPoints: 25,
      earnedPoints: hasNif ? 25 : 0,
      status: hasNif ? 'complete' : 'missing',
    },
    {
      key: 'alvaraNumber',
      maxPoints: 20,
      earnedPoints: alvaraExempt || hasAlvaraNum ? 20 : 0,
      status: alvaraExempt ? 'exempt' : hasAlvaraNum ? 'complete' : 'missing',
    },
    {
      key: 'alvaraExpiresAt',
      maxPoints: 20,
      earnedPoints: alvaraExempt ? 20 : isAlvaraExp ? 0 : hasAlvaraDate ? 20 : 0,
      status: alvaraExempt
        ? 'exempt'
        : isAlvaraExp
          ? 'expired'
          : hasAlvaraDate
            ? 'complete'
            : 'missing',
    },
    {
      key: 'alvaraDocument',
      maxPoints: 20,
      earnedPoints: alvaraExempt || hasAlvaraDoc ? 20 : 0,
      status: alvaraExempt ? 'exempt' : hasAlvaraDoc ? 'complete' : 'missing',
    },
    {
      key: 'staffCount',
      maxPoints: 8,
      earnedPoints: hasStaffCount ? 8 : 0,
      status: hasStaffCount ? 'complete' : 'missing',
    },
    {
      key: 'capacityValue',
      maxPoints: 7,
      earnedPoints: hasCapacity ? 7 : 0,
      status: hasCapacity ? 'complete' : 'missing',
    },
  ];
  const complianceEarned = complianceItems.reduce((sum, item) => sum + item.earnedPoints, 0);
  const complianceScore = Math.max(0, Math.min(100, Math.round(complianceEarned)));

  // 3. Real Response Time (15% — strictly from real chat/booking history)
  const responseCount = Math.max(0, Number(entity.responseCount) || 0);
  const avgMinutesRaw = entity.avgResponseMinutes;
  const hasResponseData =
    responseCount > 0 &&
    typeof avgMinutesRaw === 'number' &&
    Number.isFinite(avgMinutesRaw) &&
    avgMinutesRaw >= 0;
  const responseScore = hasResponseData ? scoreResponseMinutes(avgMinutesRaw) : null;

  // 4. Real Verified Reviews (25% — strictly from /reviews collection)
  const reviewsCount = reviewStats?.count ?? 0;
  const avgRating = reviewStats && reviewsCount > 0 ? reviewStats.avgRating : null;
  const hasReviewsData = reviewsCount > 0 && avgRating !== null;
  const rawRatingScore = hasReviewsData ? Math.max(0, Math.min(100, (avgRating / 5) * 100)) : null;
  const confidenceFactor = hasReviewsData ? Math.min(1, 0.7 + reviewsCount * 0.06) : null;
  const reviewsScore =
    rawRatingScore !== null && confidenceFactor !== null
      ? Math.round(rawRatingScore * confidenceFactor)
      : null;

  // 5. Monthly Closing Regularity (10% — only when required after launch / entity creation)
  const closingEval = evaluateEntityMonthlyClosingStatus(entity, null, nowMs);
  const closingScore = scoreMonthlyClosingStatus(closingEval.status);
  const closingApplicable = closingEval.status !== 'not_required_yet';

  const rawPillars: {
    key: TrustScorePillarKey;
    baseWeight: number;
    hasData: boolean;
    score: number | null;
  }[] = [
    {
      key: 'completeness',
      baseWeight: TRUST_PILLAR_WEIGHTS.completeness,
      hasData: true,
      score: completenessScore,
    },
    {
      key: 'compliance',
      baseWeight: TRUST_PILLAR_WEIGHTS.compliance,
      hasData: true,
      score: complianceScore,
    },
    {
      key: 'responseTime',
      baseWeight: TRUST_PILLAR_WEIGHTS.responseTime,
      hasData: hasResponseData,
      score: responseScore,
    },
    {
      key: 'reviews',
      baseWeight: TRUST_PILLAR_WEIGHTS.reviews,
      hasData: hasReviewsData,
      score: reviewsScore,
    },
    {
      key: 'monthlyClosing',
      baseWeight: TRUST_PILLAR_WEIGHTS.monthlyClosing,
      hasData: closingApplicable && closingScore !== null,
      score: closingScore,
    },
  ];

  const activeWeightSum = rawPillars.reduce(
    (sum, p) => (p.hasData ? sum + p.baseWeight : sum),
    0
  );

  const pillars: TrustScorePillar[] = rawPillars.map((p) => ({
    ...p,
    effectiveWeight:
      p.hasData && activeWeightSum > 0
        ? Math.round((p.baseWeight / activeWeightSum) * 1000) / 10
        : 0,
  }));

  const baseWeightedScore =
    activeWeightSum > 0
      ? rawPillars.reduce(
          (sum, p) =>
            p.hasData && p.score !== null ? sum + p.score * (p.baseWeight / activeWeightSum) : sum,
          0
        )
      : 0;

  // 6. Moderation Penalties (STRICTLY ADMIN ONLY — audience === 'entity' never sees/applies them)
  let openReportsCount = 0;
  let confirmedReportsCount = 0;
  let dismissedReportsCount = 0;
  let rawPenaltyPoints = 0;
  let appliedPenaltyPoints = 0;

  if (isAdminAudience) {
    const entityReports = reports.filter((r) => r.targetEntityId === entity.id);
    openReportsCount = entityReports.filter(
      (r) => r.status === 'open' || r.status === 'under_review'
    ).length;
    confirmedReportsCount = entityReports.filter((r) => r.status === 'resolved').length;
    dismissedReportsCount = entityReports.filter((r) => r.status === 'dismissed').length;
    rawPenaltyPoints =
      openReportsCount * OPEN_REPORT_PENALTY + confirmedReportsCount * CONFIRMED_REPORT_PENALTY;
    appliedPenaltyPoints = Math.min(MAX_MODERATION_PENALTY, rawPenaltyPoints);
  }

  // Visual integrity alert ONLY for Admin (NO automatic point penalty, per Bloco 2 decision)
  const flaggedNonExistentReviewsCount = isAdminAudience
    ? Math.max(0, Number(reviewStats?.nonExistentCount) || 0)
    : 0;

  const totalScore = Math.round(
    Math.max(0, Math.min(100, baseWeightedScore - appliedPenaltyPoints))
  );

  // 7. Build deterministic Missing Items & Practical Recommendations
  const missingItems: TrustScoreActionKey[] = [];
  const recommendations: TrustScoreRecommendation[] = [];

  if (entityStatus === 'EXPIRED_DOCUMENTS') {
    recommendations.push({
      key: 'entityStatusExpired',
      pillar: 'status',
      priority: 'high',
    });
  } else if (entityStatus === 'SUSPENDED') {
    recommendations.push({
      key: 'entityStatusSuspended',
      pillar: 'status',
      priority: 'high',
    });
  } else if (entityStatus === 'REJECTED') {
    recommendations.push({
      key: 'entityStatusRejected',
      pillar: 'status',
      priority: 'high',
    });
  }

  for (const item of checklist) {
    if (item.status === 'missing') {
      missingItems.push(item.key);
      recommendations.push({
        key: item.key,
        pillar: 'completeness',
        priority: item.key === 'validGps' || item.key === 'coverPhoto' ? 'high' : 'medium',
        impactHint: `+${item.maxPoints} pts`,
      });
    }
  }

  for (const item of complianceItems) {
    if (item.status === 'expired') {
      missingItems.push('alvaraExpired');
      recommendations.push({
        key: 'alvaraExpired',
        pillar: 'compliance',
        priority: 'high',
        impactHint: `+${item.maxPoints} pts`,
      });
    } else if (item.status === 'missing') {
      missingItems.push(item.key);
      recommendations.push({
        key: item.key,
        pillar: 'compliance',
        priority: item.key === 'nif' || item.key === 'alvaraDocument' ? 'high' : 'medium',
        impactHint: `+${item.maxPoints} pts`,
      });
    }
  }

  if (alvaraExpiry && alvaraExpiry.tier !== 'expired') {
    recommendations.push({
      key: 'alvaraExpiringSoon',
      pillar: 'compliance',
      priority: alvaraExpiry.tier === 'd7' ? 'high' : 'medium',
      impactHint: `${alvaraExpiry.daysUntilExpiry}d`,
    });
  }

  if (closingEval.status === 'overdue_2m_plus') {
    missingItems.push('monthlyClosingOverdue2m');
    recommendations.push({
      key: 'monthlyClosingOverdue2m',
      pillar: 'monthlyClosing',
      priority: 'high',
      impactHint: closingEval.periodKey,
    });
  } else if (closingEval.status === 'overdue_1m') {
    missingItems.push('monthlyClosingOverdue1m');
    recommendations.push({
      key: 'monthlyClosingOverdue1m',
      pillar: 'monthlyClosing',
      priority: 'high',
      impactHint: closingEval.periodKey,
    });
  } else if (closingEval.status === 'pending') {
    recommendations.push({
      key: 'monthlyClosingPending',
      pillar: 'monthlyClosing',
      priority: 'medium',
      impactHint: closingEval.periodKey,
    });
  }

  if (hasResponseData && responseScore !== null && responseScore < 78) {
    recommendations.push({
      key: 'slowResponse',
      pillar: 'responseTime',
      priority: responseScore <= 35 ? 'high' : 'medium',
      impactHint: `${Math.round(avgMinutesRaw)} min`,
    });
  }

  if (hasReviewsData && avgRating !== null && avgRating < 4.0) {
    recommendations.push({
      key: 'lowReviews',
      pillar: 'reviews',
      priority: 'low',
      impactHint: `${avgRating.toFixed(1)}★`,
    });
  }

  recommendations.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);

  return {
    audience,
    totalScore,
    band: classifyBand(totalScore),
    baseWeightedScore: Math.round(baseWeightedScore * 10) / 10,
    dataPillarsCount: rawPillars.filter((p) => p.hasData).length,
    totalAvailablePillars: closingApplicable ? 5 : 4,
    entityStatus,
    completeness: {
      score: completenessScore,
      items: checklist,
      catalogCount,
    },
    compliance: {
      score: complianceScore,
      isComplete: complianceResult.isComplete && !isAlvaraExp,
      alvaraExempt,
      alvaraExpiryTier: alvaraExpiry?.tier ?? null,
      daysUntilAlvaraExpiry: alvaraExpiry?.daysUntilExpiry ?? null,
      missingFields: complianceResult.missingFields,
      items: complianceItems,
    },
    response: {
      hasData: hasResponseData,
      score: responseScore,
      avgMinutes: hasResponseData ? avgMinutesRaw : null,
      responseCount,
    },
    reviews: {
      hasData: hasReviewsData,
      score: reviewsScore,
      rawRatingScore: rawRatingScore !== null ? Math.round(rawRatingScore * 10) / 10 : null,
      confidenceFactor: confidenceFactor !== null ? Math.round(confidenceFactor * 100) / 100 : null,
      averageRating: avgRating !== null ? Math.round(avgRating * 100) / 100 : null,
      reviewsCount,
    },
    monthlyClosing: {
      applicable: closingApplicable,
      status: closingEval.status,
      periodKey: closingEval.periodKey,
      missingConsecutiveMonths: closingEval.missingConsecutiveMonths,
      score: closingScore,
    },
    integrityAlerts: {
      flaggedNonExistentReviewsCount,
    },
    penalties: {
      openReportsCount,
      confirmedReportsCount,
      dismissedReportsCount,
      rawPenaltyPoints,
      appliedPenaltyPoints,
    },
    missingItems,
    recommendations,
    pillars,
  };
}
