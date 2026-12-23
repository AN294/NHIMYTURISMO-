import { isValidAngolaCoordinates } from './geocoding';
import { EntityProfileDoc, ModerationReportDoc, VerifiedReviewDoc } from '../types';

export type TrustScoreBand = 'excellent' | 'good' | 'attention' | 'priority';

export interface TrustScoreChecklistItem {
  key: 'coverPhoto' | 'video' | 'description' | 'basePrice' | 'catalog' | 'validGps';
  maxPoints: number;
  earnedPoints: number;
  status: 'complete' | 'missing' | 'no_data';
}

export interface TrustScorePillar {
  key: 'completeness' | 'responseTime' | 'reviews';
  baseWeight: number;
  effectiveWeight: number; // 0 when no real data exists
  hasData: boolean;
  score: number | null; // 0..100 when hasData === true
}

export interface TrustScoreBreakdown {
  totalScore: number; // 0..100 rounded integer
  band: TrustScoreBand;
  baseWeightedScore: number; // 0..100 before moderation penalty
  dataPillarsCount: number; // 1..3
  completeness: {
    score: number; // 0..100
    items: TrustScoreChecklistItem[];
    catalogCount: number | null; // null if not yet loaded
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
  penalties: {
    openReportsCount: number;
    confirmedReportsCount: number;
    dismissedReportsCount: number;
    rawPenaltyPoints: number;
    appliedPenaltyPoints: number; // capped at 45
  };
  pillars: TrustScorePillar[];
}

export const TRUST_PILLAR_WEIGHTS = {
  completeness: 40,
  responseTime: 25,
  reviews: 35,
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

function classifyBand(score: number): TrustScoreBand {
  if (score >= 80) return 'excellent';
  if (score >= 60) return 'good';
  if (score >= 40) return 'attention';
  return 'priority';
}

export function aggregateReviewsByEntity(
  reviews: VerifiedReviewDoc[]
): Record<string, { count: number; avgRating: number }> {
  const buckets: Record<string, { count: number; sum: number }> = {};
  for (const r of reviews) {
    if (!r.entityId || typeof r.rating !== 'number' || !Number.isFinite(r.rating)) continue;
    const b = buckets[r.entityId] || { count: 0, sum: 0 };
    b.count += 1;
    b.sum += Math.max(0, Math.min(5, r.rating));
    buckets[r.entityId] = b;
  }
  const result: Record<string, { count: number; avgRating: number }> = {};
  for (const [entityId, b] of Object.entries(buckets)) {
    result[entityId] = {
      count: b.count,
      avgRating: b.sum / b.count,
    };
  }
  return result;
}

export function computeEntityTrustScore(params: {
  entity: EntityProfileDoc;
  catalogCount: number | null; // null if count unavailable/not loaded
  reviewStats?: { count: number; avgRating: number } | null;
  reports: ModerationReportDoc[];
}): TrustScoreBreakdown {
  const { entity, catalogCount, reviewStats, reports } = params;

  // 1. Profile Completeness (always computable from real Firestore fields)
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

  // 2. Real Response Time (strictly from real chat/booking history)
  const responseCount = Math.max(0, Number(entity.responseCount) || 0);
  const avgMinutesRaw = entity.avgResponseMinutes;
  const hasResponseData =
    responseCount > 0 &&
    typeof avgMinutesRaw === 'number' &&
    Number.isFinite(avgMinutesRaw) &&
    avgMinutesRaw >= 0;
  const responseScore = hasResponseData ? scoreResponseMinutes(avgMinutesRaw) : null;

  // 3. Real Verified Reviews (strictly from /reviews collection)
  const reviewsCount = reviewStats?.count ?? 0;
  const avgRating = reviewStats && reviewsCount > 0 ? reviewStats.avgRating : null;
  const hasReviewsData = reviewsCount > 0 && avgRating !== null;
  const rawRatingScore = hasReviewsData ? Math.max(0, Math.min(100, (avgRating / 5) * 100)) : null;
  // Volume confidence factor: 1 review = 0.76, 3 = 0.88, 5+ = 1.00
  const confidenceFactor = hasReviewsData ? Math.min(1, 0.7 + reviewsCount * 0.06) : null;
  const reviewsScore =
    rawRatingScore !== null && confidenceFactor !== null
      ? Math.round(rawRatingScore * confidenceFactor)
      : null;

  // Dynamic proportional weight redistribution when pillars have no real data yet
  const rawPillars: {
    key: 'completeness' | 'responseTime' | 'reviews';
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

  // 4. Transparent Moderation Penalty (strictly from /moderationReports)
  const entityReports = reports.filter((r) => r.targetEntityId === entity.id);
  const openReportsCount = entityReports.filter(
    (r) => r.status === 'open' || r.status === 'under_review'
  ).length;
  const confirmedReportsCount = entityReports.filter((r) => r.status === 'resolved').length;
  const dismissedReportsCount = entityReports.filter((r) => r.status === 'dismissed').length;

  const rawPenaltyPoints =
    openReportsCount * OPEN_REPORT_PENALTY + confirmedReportsCount * CONFIRMED_REPORT_PENALTY;
  const appliedPenaltyPoints = Math.min(MAX_MODERATION_PENALTY, rawPenaltyPoints);

  const totalScore = Math.round(Math.max(0, Math.min(100, baseWeightedScore - appliedPenaltyPoints)));

  return {
    totalScore,
    band: classifyBand(totalScore),
    baseWeightedScore: Math.round(baseWeightedScore * 10) / 10,
    dataPillarsCount: rawPillars.filter((p) => p.hasData).length,
    completeness: {
      score: completenessScore,
      items: checklist,
      catalogCount,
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
    penalties: {
      openReportsCount,
      confirmedReportsCount,
      dismissedReportsCount,
      rawPenaltyPoints,
      appliedPenaltyPoints,
    },
    pillars,
  };
}
