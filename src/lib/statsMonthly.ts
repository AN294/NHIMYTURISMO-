import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  EntityMonthlyClosingDoc,
  EntityProfileDoc,
  SearchLogDoc,
  SharedBookingDoc,
  StatsMonthlyCategoryBucket,
  StatsMonthlyDoc,
  StatsMonthlyNationalityBucketMap,
  StatsMonthlyProvinceBucket,
  TouristProfileDoc,
  VerifiedReviewDoc,
} from '../types';
import { getCurrentPeriodKey, getEffectiveClosingValues, isValidPeriodKey } from './monthlyClosing';
import { parseFirestoreTimestampMs } from './trustScore';
import { VALID_NATIONALITY_SLUGS } from './touristProfile';

export const MIN_NATIONALITY_GROUP_SIZE = 3;

const VALID_NAT_SET = new Set<string>(VALID_NATIONALITY_SLUGS);

function addDistinctToNestedMap(
  outer: Map<string, Map<string, Set<string>>>,
  outerKey: string,
  natKey: string,
  uid: string
) {
  let inner = outer.get(outerKey);
  if (!inner) {
    inner = new Map<string, Set<string>>();
    outer.set(outerKey, inner);
  }
  let set = inner.get(natKey);
  if (!set) {
    set = new Set<string>();
    inner.set(natKey, set);
  }
  set.add(uid);
}

/**
 * Mascara grupos pequenos ANTES de gravar no Firestore (secção 10.4):
 * - Qualquer nacionalidade com 1 ou 2 turistas distintos vai para smallSample.
 * - Perfis antigos sem nationality (not_informed) com < 3 também vão para smallSample.
 * - Nenhuma contagem identificável (1 ou 2) é persistida em groups ou notInformed.
 */
export function buildMaskedNationalityBucket(
  setsByKey: Map<string, Set<string>>,
  minThreshold = MIN_NATIONALITY_GROUP_SIZE
): StatsMonthlyNationalityBucketMap {
  const safeThreshold = Math.max(MIN_NATIONALITY_GROUP_SIZE, Math.floor(minThreshold));
  const groups: Record<string, number> = {};
  let smallSample = 0;
  let notInformed = 0;
  let totalDistinct = 0;

  for (const [key, uidSet] of setsByKey.entries()) {
    const count = uidSet.size;
    if (count <= 0) continue;
    totalDistinct += count;
    if (key === 'not_informed') {
      if (count >= safeThreshold) {
        notInformed = count;
      } else {
        smallSample += count;
      }
    } else if (count >= safeThreshold) {
      groups[key] = count;
    } else {
      smallSample += count;
    }
  }

  return {
    groups,
    smallSample,
    notInformed,
    totalDistinct,
  };
}

const emptyProvBucket = (): StatsMonthlyProvinceBucket => ({
  searches: 0,
  completedBookings: 0,
  verifiedReviews: 0,
  declaredRevenueAoa: 0,
});

const emptyCatBucket = (): StatsMonthlyCategoryBucket => ({
  searches: 0,
  completedBookings: 0,
  verifiedReviews: 0,
  declaredRevenueAoa: 0,
});

function resolveBookingPeriodKey(b: Partial<SharedBookingDoc>): string | null {
  const ref = b.checkOutDate || b.checkInDate || '';
  if (typeof ref === 'string' && /^\d{4}-\d{2}/.test(ref.trim())) {
    const pk = ref.trim().slice(0, 7);
    if (isValidPeriodKey(pk)) return pk;
  }
  if (typeof b.createdAtMs === 'number' && Number.isFinite(b.createdAtMs) && b.createdAtMs > 0) {
    return getCurrentPeriodKey(b.createdAtMs);
  }
  return null;
}

export interface StatsMonthlyPreview {
  periodKey: string;
  proposed: StatsMonthlyDoc;
  previous: StatsMonthlyDoc | null;
}

/**
 * Calcula (SEM gravar) o snapshot idempotente de /statsMonthly/{YYYY-MM} para Admin L1/L2.
 * Garante: ZERO reservas pendentes/confirmadas/canceladas (apenas status == 'completed').
 * Separa claramente totais sugeridos pelo sistema vs. declarados pela entidade.
 * Aplica limiar mínimo de privacidade (>= 3 turistas distintos) em byNationality antes de gravar.
 */
export async function computeStatsMonthlyPreview(params: {
  periodKey: string;
  entities: EntityProfileDoc[];
  actorUid: string;
  actorName: string;
}): Promise<StatsMonthlyPreview> {
  const { periodKey, entities, actorUid, actorName } = params;
  if (!isValidPeriodKey(periodKey)) {
    throw new Error('INVALID_PERIOD_KEY');
  }

  const entityMap = new Map<string, EntityProfileDoc>();
  for (const ent of entities) {
    entityMap.set(ent.id, ent);
  }

  const truncatedSources: string[] = [];
  const SEARCH_LIMIT = 1500;
  const TOURISTS_LIMIT = 1000;
  const BOOKINGS_LIMIT = 1500;
  const REVIEWS_LIMIT = 1000;
  const CLOSINGS_LIMIT = 500;

  const [prevSnap, searchSnap, touristsSnap, bookingsSnap, reviewsSnap, closingsSnap] =
    await Promise.all([
      getDoc(doc(db, 'statsMonthly', periodKey)).catch(() => null),
      getDocs(query(collection(db, 'searchLogs'), where('periodKey', '==', periodKey), limit(SEARCH_LIMIT))),
      getDocs(query(collection(db, 'tourists'), limit(TOURISTS_LIMIT))),
      getDocs(query(collection(db, 'bookings'), where('status', '==', 'completed'), limit(BOOKINGS_LIMIT))),
      getDocs(query(collection(db, 'reviews'), limit(REVIEWS_LIMIT))),
      getDocs(query(collectionGroup(db, 'monthlyClosings'), where('periodKey', '==', periodKey), limit(CLOSINGS_LIMIT))),
    ]);

  if (searchSnap.docs.length >= SEARCH_LIMIT) truncatedSources.push('searchLogs');
  if (touristsSnap.docs.length >= TOURISTS_LIMIT) truncatedSources.push('tourists');
  if (bookingsSnap.docs.length >= BOOKINGS_LIMIT) truncatedSources.push('bookings');
  if (reviewsSnap.docs.length >= REVIEWS_LIMIT) truncatedSources.push('reviews');
  if (closingsSnap.docs.length >= CLOSINGS_LIMIT) truncatedSources.push('monthlyClosings');

  const byProvince: Record<string, StatsMonthlyProvinceBucket> = {};
  const byCategory: Record<string, StatsMonthlyCategoryBucket> = {};
  const touristsByProvince = new Map<string, Set<string>>();
  const touristsByCategory = new Map<string, Set<string>>();
  const searchCatsByProvince = new Map<string, Record<string, number>>();
  const ratingAggByCategory = new Map<string, { count: number; sum: number }>();

  // Privacy-masked nationality trackers (distinct touristUid sets)
  const touristNatMap = new Map<string, string>();
  const newTouristsNatSets = new Map<string, Set<string>>();
  const provNatSets = new Map<string, Map<string, Set<string>>>();
  const catNatSets = new Map<string, Map<string, Set<string>>>();

  const touchProv = (provId: string) => {
    const key = provId && provId.trim() ? provId.trim() : 'unknown';
    if (!byProvince[key]) byProvince[key] = emptyProvBucket();
    return byProvince[key];
  };
  const touchCat = (cat: string) => {
    const key = cat && cat.trim() ? cat.trim() : 'unknown';
    if (!byCategory[key]) byCategory[key] = emptyCatBucket();
    return byCategory[key];
  };

  // 1. Anonymous searches
  const searchesCount = searchSnap.docs.length;
  for (const d of searchSnap.docs) {
    const s = d.data() as SearchLogDoc;
    const provKey = s.provinceId ? s.provinceId.trim() : '';
    const catKey = s.categorySlug ? s.categorySlug.trim() : '';
    if (provKey) touchProv(provKey).searches += 1;
    if (catKey) touchCat(catKey).searches += 1;
    if (provKey && catKey) {
      let catCounts = searchCatsByProvince.get(provKey);
      if (!catCounts) {
        catCounts = {};
        searchCatsByProvince.set(provKey, catCounts);
      }
      catCounts[catKey] = (catCounts[catKey] || 0) + 1;
    }
  }

  // 2. Tourists: build uid->nationality lookup + count new tourists created in periodKey
  let newTouristsCount = 0;
  for (const d of touristsSnap.docs) {
    const t = d.data() as TouristProfileDoc;
    const rawNat = typeof t.nationality === 'string' ? t.nationality.trim() : '';
    const natKey = rawNat && VALID_NAT_SET.has(rawNat) ? rawNat : 'not_informed';
    touristNatMap.set(d.id, natKey);
    if (typeof t.uid === 'string' && t.uid.trim()) {
      touristNatMap.set(t.uid.trim(), natKey);
    }

    const ms = parseFirestoreTimestampMs(t.createdAt);
    if (ms !== null && getCurrentPeriodKey(ms) === periodKey) {
      newTouristsCount += 1;
      let set = newTouristsNatSets.get(natKey);
      if (!set) {
        set = new Set<string>();
        newTouristsNatSets.set(natKey, set);
      }
      set.add(d.id);
    }
  }

  // 3. Completed bookings ONLY (strictly status == 'completed')
  let completedBookingsCount = 0;
  for (const d of bookingsSnap.docs) {
    const b = d.data() as Partial<SharedBookingDoc>;
    if (b.status !== 'completed') continue;
    if (resolveBookingPeriodKey(b) !== periodKey) continue;
    completedBookingsCount += 1;
    const ent = b.entityId ? entityMap.get(b.entityId) : undefined;
    const provKey = ent?.primaryProvinceId ? ent.primaryProvinceId.trim() : '';
    const catKey = (b.category || ent?.category || '').trim();
    const tUid = typeof b.touristUid === 'string' ? b.touristUid.trim() : '';
    const natKey = tUid ? touristNatMap.get(tUid) || 'not_informed' : 'not_informed';

    if (provKey) {
      touchProv(provKey).completedBookings += 1;
      if (tUid) {
        let uidSet = touristsByProvince.get(provKey);
        if (!uidSet) {
          uidSet = new Set<string>();
          touristsByProvince.set(provKey, uidSet);
        }
        uidSet.add(tUid);
        addDistinctToNestedMap(provNatSets, provKey, natKey, tUid);
      }
    }
    if (catKey) {
      touchCat(catKey).completedBookings += 1;
      if (tUid) {
        let uidSet = touristsByCategory.get(catKey);
        if (!uidSet) {
          uidSet = new Set<string>();
          touristsByCategory.set(catKey, uidSet);
        }
        uidSet.add(tUid);
        addDistinctToNestedMap(catNatSets, catKey, natKey, tUid);
      }
    }
  }

  // 4. Verified reviews created in periodKey
  let verifiedReviewsCount = 0;
  for (const d of reviewsSnap.docs) {
    const r = d.data() as Partial<VerifiedReviewDoc>;
    const ms =
      typeof r.createdAtMs === 'number' && r.createdAtMs > 0
        ? r.createdAtMs
        : parseFirestoreTimestampMs(r.createdAt);
    if (ms !== null && getCurrentPeriodKey(ms) === periodKey) {
      verifiedReviewsCount += 1;
      const ent = r.entityId ? entityMap.get(r.entityId) : undefined;
      if (ent?.primaryProvinceId) touchProv(ent.primaryProvinceId).verifiedReviews += 1;
      if (ent?.category) {
        touchCat(ent.category).verifiedReviews += 1;
        if (typeof r.rating === 'number' && Number.isFinite(r.rating)) {
          const safeRating = Math.max(0, Math.min(5, r.rating));
          const agg = ratingAggByCategory.get(ent.category) || { count: 0, sum: 0 };
          agg.count += 1;
          agg.sum += safeRating;
          ratingAggByCategory.set(ent.category, agg);
        }
      }
    }
  }

  // 5. Monthly closings (suggested vs effective declared clearly separated)
  let monthlyClosingsSubmittedCount = 0;
  let closingSystemBookingsTotal = 0;
  let closingSystemUnitsTotal = 0;
  let closingDeclaredBookingsTotal = 0;
  let closingDeclaredUnitsTotal = 0;
  let closingDeclaredRevenueAoaTotal = 0;

  for (const d of closingsSnap.docs) {
    const c = d.data() as EntityMonthlyClosingDoc;
    monthlyClosingsSubmittedCount += 1;
    const sysBookings = Number(c.systemCompletedBookingsCount) || 0;
    const sysUnits = Number(c.systemServiceUnitsCount) || 0;
    closingSystemBookingsTotal += sysBookings;
    closingSystemUnitsTotal += sysUnits;
    const eff = getEffectiveClosingValues(c);
    closingDeclaredBookingsTotal += eff.completedBookingsCount;
    closingDeclaredUnitsTotal += eff.serviceUnitsCount;
    closingDeclaredRevenueAoaTotal += eff.revenueAoa;
    if (c.primaryProvinceId) {
      const provBucket = touchProv(c.primaryProvinceId);
      provBucket.declaredRevenueAoa += eff.revenueAoa;
      provBucket.declaredServiceUnits = (provBucket.declaredServiceUnits ?? 0) + eff.serviceUnitsCount;
      provBucket.systemServiceUnits = (provBucket.systemServiceUnits ?? 0) + sysUnits;
    }
    if (c.category) {
      const catBucket = touchCat(c.category);
      catBucket.declaredRevenueAoa += eff.revenueAoa;
      catBucket.declaredServiceUnits = (catBucket.declaredServiceUnits ?? 0) + eff.serviceUnitsCount;
      catBucket.systemServiceUnits = (catBucket.systemServiceUnits ?? 0) + sysUnits;
    }
  }

  // Finalize optional additive province fields deterministically (zero extrapolation)
  for (const [provKey, bucket] of Object.entries(byProvince)) {
    bucket.uniqueTourists = touristsByProvince.get(provKey)?.size ?? 0;
    bucket.declaredServiceUnits = bucket.declaredServiceUnits ?? 0;
    bucket.systemServiceUnits = bucket.systemServiceUnits ?? 0;
    const catCounts = searchCatsByProvince.get(provKey) || {};
    bucket.searchesByCategory = catCounts;
    let topCategory = '';
    let topCategorySearches = 0;
    for (const [catKey, count] of Object.entries(catCounts)) {
      if (
        count > topCategorySearches ||
        (count === topCategorySearches && count > 0 && catKey < topCategory)
      ) {
        topCategory = catKey;
        topCategorySearches = count;
      }
    }
    bucket.topCategory = topCategory;
    bucket.topCategorySearches = topCategorySearches;
  }

  // Accumulate CURRENT response average across active entities per category (NOT monthly historical)
  const responseByCat = new Map<string, { sum: number; count: number }>();
  for (const ent of entities) {
    if (ent.isActive === false || !ent.category) continue;
    const respCount = Number(ent.responseCount) || 0;
    const avgMin = ent.avgResponseMinutes;
    if (respCount > 0 && typeof avgMin === 'number' && Number.isFinite(avgMin) && avgMin >= 0) {
      const acc = responseByCat.get(ent.category) || { sum: 0, count: 0 };
      acc.sum += avgMin;
      acc.count += 1;
      responseByCat.set(ent.category, acc);
      touchCat(ent.category);
    }
  }

  for (const [catKey, bucket] of Object.entries(byCategory)) {
    const rAgg = ratingAggByCategory.get(catKey);
    bucket.ratingCount = rAgg ? rAgg.count : 0;
    bucket.ratingSum = rAgg ? Math.round(rAgg.sum * 100) / 100 : 0;
    bucket.averageRating =
      rAgg && rAgg.count > 0 ? Math.round((rAgg.sum / rAgg.count) * 100) / 100 : null;
    bucket.uniqueTourists = touristsByCategory.get(catKey)?.size ?? 0;
    bucket.declaredServiceUnits = bucket.declaredServiceUnits ?? 0;
    bucket.systemServiceUnits = bucket.systemServiceUnits ?? 0;
    const respAcc = responseByCat.get(catKey);
    bucket.currentResponseEntitiesCount = respAcc ? respAcc.count : 0;
    bucket.currentAvgResponseMinutes =
      respAcc && respAcc.count > 0 ? Math.round((respAcc.sum / respAcc.count) * 10) / 10 : null;
  }

  const byNationalityByProvince: Record<string, StatsMonthlyNationalityBucketMap> = {};
  for (const [provKey, natSets] of provNatSets.entries()) {
    byNationalityByProvince[provKey] = buildMaskedNationalityBucket(natSets);
  }
  const byNationalityByCategory: Record<string, StatsMonthlyNationalityBucketMap> = {};
  for (const [catKey, natSets] of catNatSets.entries()) {
    byNationalityByCategory[catKey] = buildMaskedNationalityBucket(natSets);
  }

  const proposed: StatsMonthlyDoc = {
    periodKey,
    searchesCount,
    newTouristsCount,
    completedBookingsCount,
    verifiedReviewsCount,
    monthlyClosingsSubmittedCount,
    closingSystemBookingsTotal,
    closingSystemUnitsTotal,
    closingDeclaredBookingsTotal,
    closingDeclaredUnitsTotal,
    closingDeclaredRevenueAoaTotal,
    byProvince,
    byCategory,
    byNationality: {
      minGroupThreshold: MIN_NATIONALITY_GROUP_SIZE,
      newTourists: buildMaskedNationalityBucket(newTouristsNatSets),
      byProvince: byNationalityByProvince,
      byCategory: byNationalityByCategory,
    },
    truncatedSources,
    generatedByUid: actorUid,
    generatedByName: actorName.slice(0, 120) || 'Admin',
    generatedAtMs: Date.now(),
  };

  return {
    periodKey,
    proposed,
    previous: prevSnap && prevSnap.exists() ? (prevSnap.data() as StatsMonthlyDoc) : null,
  };
}

/**
 * Grava de forma idempotente (substituição exata do documento YYYY-MM, nunca increment)
 */
export async function saveStatsMonthlySnapshot(snapshot: StatsMonthlyDoc): Promise<void> {
  const path = `statsMonthly/${snapshot.periodKey}`;
  try {
    await setDoc(doc(db, 'statsMonthly', snapshot.periodKey), {
      ...snapshot,
      generatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}
