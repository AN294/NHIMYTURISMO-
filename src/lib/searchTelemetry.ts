import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { ANGOLA_PROVINCES } from '../data/angolaData';
import { CategorySlug } from '../types';
import { getCurrentPeriodKey } from './monthlyClosing';

const VALID_PROVINCE_IDS = new Set(ANGOLA_PROVINCES.map((p) => p.id));
const VALID_CATEGORIES = new Set<string>([
  'hoteis',
  'alojamentos',
  'guias',
  'restaurantes',
  'transportes_experiencias',
  'saude',
]);

const SESSION_KEY_PREFIX = 'nhimy_search_log_dedup_';
const SESSION_COUNT_KEY = 'nhimy_search_log_count';
const MAX_LOGS_PER_SESSION = 30;
const DEBOUNCE_MS = 1200;

let lastLoggedAtMs = 0;
const inMemoryDedup = new Set<string>();

function readSessionCount(): number {
  try {
    return Math.max(0, Number(window.sessionStorage.getItem(SESSION_COUNT_KEY)) || 0);
  } catch {
    return inMemoryDedup.size;
  }
}

function incrementSessionCount(): void {
  try {
    window.sessionStorage.setItem(SESSION_COUNT_KEY, String(readSessionCount() + 1));
  } catch {
    // Ignore storage unavailability
  }
}

function hasLoggedInSession(dedupKey: string): boolean {
  if (inMemoryDedup.has(dedupKey)) return true;
  try {
    return window.sessionStorage.getItem(`${SESSION_KEY_PREFIX}${dedupKey}`) === '1';
  } catch {
    return false;
  }
}

function markLoggedInSession(dedupKey: string): void {
  inMemoryDedup.add(dedupKey);
  try {
    window.sessionStorage.setItem(`${SESSION_KEY_PREFIX}${dedupKey}`, '1');
  } catch {
    // Ignore storage unavailability
  }
}

/**
 * Grava uma pesquisa estritamente ANÓNIMA em /searchLogs (ZERO uid, email, nome, IP).
 * Inclui debounce + deduplicação por sessão + teto suave de 30 registos/sessão.
 * Falha silenciosamente para nunca bloquear a experiência pública de pesquisa.
 */
export async function recordAnonymousSearch(params: {
  provinceId: string;
  categorySlug: string;
}): Promise<void> {
  const cleanProvince = VALID_PROVINCE_IDS.has((params.provinceId || '').trim())
    ? params.provinceId.trim()
    : '';
  const cleanCategory = VALID_CATEGORIES.has((params.categorySlug || '').trim())
    ? (params.categorySlug.trim() as CategorySlug)
    : '';

  if (!cleanProvince && !cleanCategory) return;

  const nowMs = Date.now();
  if (nowMs - lastLoggedAtMs < DEBOUNCE_MS) return;

  const periodKey = getCurrentPeriodKey(nowMs);
  const dedupKey = `${periodKey}:${cleanProvince}:${cleanCategory}`;
  if (hasLoggedInSession(dedupKey)) return;
  if (readSessionCount() >= MAX_LOGS_PER_SESSION) return;

  lastLoggedAtMs = nowMs;
  markLoggedInSession(dedupKey);
  incrementSessionCount();

  try {
    await addDoc(collection(db, 'searchLogs'), {
      provinceId: cleanProvince,
      categorySlug: cleanCategory,
      periodKey,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Fail silently so public search UX is never disrupted
  }
}
