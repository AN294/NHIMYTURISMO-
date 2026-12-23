import { CategorySlug, EntityProfileDoc } from '../types';
import { normalizeSearchText } from './trustScore';

export type DuplicateMatchReason =
  | 'same_name_province_category'
  | 'similar_name_province_category'
  | 'same_name_province'
  | 'same_phone'
  | 'same_email';

export interface DuplicateCandidateInput {
  excludeEntityId?: string;
  name: string;
  primaryProvinceId: string;
  category: CategorySlug;
  contactPhone?: string;
  entityEmail?: string;
}

export interface DuplicateMatchResult {
  entity: EntityProfileDoc;
  reasons: DuplicateMatchReason[];
  score: number; // higher = stronger deterministic match
}

export function normalizeEntityNameForComparison(raw?: string | null): string {
  return normalizeSearchText(raw)
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizePhoneDigits(raw?: string | null): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7) return '';
  // Compare last 9 digits so +244 923111222 matches 923111222
  return digits.length > 9 ? digits.slice(-9) : digits;
}

export function normalizeEmailForComparison(raw?: string | null): string {
  if (!raw) return '';
  return raw.trim().toLowerCase();
}

function tokenJaccardSimilarity(a: string, b: string): number {
  const stopWords = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'no', 'na', 'o', 'a', 'the', 'of', 'and', 'hotel', 'casa', 'restaurante', 'clinica', 'farmacia']);
  const tokensA = new Set(a.split(' ').filter((w) => w.length >= 2 && !stopWords.has(w)));
  const tokensB = new Set(b.split(' ').filter((w) => w.length >= 2 && !stopWords.has(w)));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let intersection = 0;
  for (const tok of tokensA) {
    if (tokensB.has(tok)) intersection += 1;
  }
  const union = tokensA.size + tokensB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

export function findDeterministicDuplicates(
  candidate: DuplicateCandidateInput,
  existingEntities: EntityProfileDoc[]
): DuplicateMatchResult[] {
  const candName = normalizeEntityNameForComparison(candidate.name);
  const candPhone = normalizePhoneDigits(candidate.contactPhone);
  const candEmail = normalizeEmailForComparison(candidate.entityEmail);
  const matches: DuplicateMatchResult[] = [];

  for (const ent of existingEntities) {
    if (candidate.excludeEntityId && ent.id === candidate.excludeEntityId) continue;

    const entName = normalizeEntityNameForComparison(ent.name);
    const entPhone = normalizePhoneDigits(ent.contactPhone);
    const entEmail = normalizeEmailForComparison(ent.entityEmail);
    const sameProvince = Boolean(
      candidate.primaryProvinceId && ent.primaryProvinceId === candidate.primaryProvinceId
    );
    const sameCategory = Boolean(candidate.category && ent.category === candidate.category);

    const reasons: DuplicateMatchReason[] = [];
    let score = 0;

    if (candName && entName && candName === entName && sameProvince && sameCategory) {
      reasons.push('same_name_province_category');
      score += 100;
    } else if (
      candName &&
      entName &&
      sameProvince &&
      sameCategory &&
      (candName.includes(entName) || entName.includes(candName)
        ? Math.min(candName.length, entName.length) >= 6
        : tokenJaccardSimilarity(candName, entName) >= 0.85)
    ) {
      reasons.push('similar_name_province_category');
      score += 75;
    } else if (candName && entName && candName === entName && sameProvince) {
      reasons.push('same_name_province');
      score += 60;
    }

    if (candPhone && entPhone && candPhone === entPhone) {
      reasons.push('same_phone');
      score += 85;
    }

    if (candEmail && entEmail && candEmail === entEmail) {
      reasons.push('same_email');
      score += 95;
    }

    if (reasons.length > 0) {
      matches.push({ entity: ent, reasons, score });
    }
  }

  return matches.sort((a, b) => b.score - a.score || a.entity.name.localeCompare(b.entity.name));
}
