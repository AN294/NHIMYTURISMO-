import { EntityInviteDoc, Language } from '../types';

export const ENTITY_INVITE_DEFAULT_TTL_HOURS = 72;

const PENDING_TOKEN_STORAGE_KEY = 'nhimy_pending_entity_invite_token';

/**
 * Gera um token criptográfico aleatório (padrão 256 bits = 64 caracteres hex).
 * O token em texto simples existe apenas no URL entregue ao convidado.
 */
export function generateInviteTokenHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Calcula SHA-256 em hexadecimal (64 chars lowercase), usado como ID do convite no Firestore.
 */
export async function sha256Hex(raw: string): Promise<string> {
  const data = new TextEncoder().encode(raw);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function isValidTokenFormat(token: string): boolean {
  return /^[a-f0-9]{64}$/i.test(token.trim());
}

export function computeInviteExpiryMs(
  ttlHours = ENTITY_INVITE_DEFAULT_TTL_HOURS,
  nowMs = Date.now()
): number {
  return nowMs + Math.max(1, ttlHours) * 60 * 60 * 1000;
}

export function buildEntityInviteUrl(token: string, origin?: string): string {
  const baseOrigin =
    origin || (typeof window !== 'undefined' ? window.location.origin : 'https://nhimy.ao');
  return `${baseOrigin}/?view=entity-invite&token=${encodeURIComponent(token)}`;
}

export type EffectiveInviteStatus = 'pending' | 'used' | 'revoked' | 'expired';

export function resolveInviteEffectiveStatus(
  invite: Pick<EntityInviteDoc, 'status' | 'revoked' | 'expiresAtMs'>,
  nowMs = Date.now()
): EffectiveInviteStatus {
  if (invite.revoked || invite.status === 'revoked') return 'revoked';
  if (invite.status === 'used') return 'used';
  if (!Number.isFinite(invite.expiresAtMs) || invite.expiresAtMs <= nowMs) return 'expired';
  return 'pending';
}

export function formatInviteRemainingTime(
  expiresAtMs: number,
  lang: Language,
  nowMs = Date.now()
): string {
  const diffMs = expiresAtMs - nowMs;
  if (diffMs <= 0) {
    return lang === 'en' ? 'Expired' : lang === 'fr' ? 'Expiré' : 'Expirado';
  }
  const hours = Math.floor(diffMs / (60 * 60 * 1000));
  const mins = Math.floor((diffMs % (60 * 60 * 1000)) / (60 * 1000));
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remH = hours % 24;
    if (lang === 'en') return `${days}d ${remH}h left`;
    if (lang === 'fr') return `${days}j ${remH}h rest.`;
    return `Faltam ${days}d ${remH}h`;
  }
  if (hours >= 1) {
    if (lang === 'en') return `${hours}h ${mins}m left`;
    if (lang === 'fr') return `${hours}h ${mins}min rest.`;
    return `Faltam ${hours}h ${mins}m`;
  }
  if (lang === 'en') return `${Math.max(1, mins)}m left`;
  if (lang === 'fr') return `${Math.max(1, mins)}min rest.`;
  return `Faltam ${Math.max(1, mins)}min`;
}

export function storePendingEntityInviteToken(token: string): void {
  const clean = token.trim();
  if (!isValidTokenFormat(clean)) return;
  try {
    sessionStorage.setItem(PENDING_TOKEN_STORAGE_KEY, clean);
    localStorage.setItem(PENDING_TOKEN_STORAGE_KEY, clean);
  } catch {
    // Ignorar se o navegador bloquear armazenamento local
  }
}

export function readPendingEntityInviteToken(): string | null {
  try {
    const raw =
      sessionStorage.getItem(PENDING_TOKEN_STORAGE_KEY) ||
      localStorage.getItem(PENDING_TOKEN_STORAGE_KEY) ||
      '';
    return isValidTokenFormat(raw) ? raw.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

export function clearPendingEntityInviteToken(): void {
  try {
    sessionStorage.removeItem(PENDING_TOKEN_STORAGE_KEY);
    localStorage.removeItem(PENDING_TOKEN_STORAGE_KEY);
  } catch {
    // Ignorar se o navegador bloquear armazenamento local
  }
}
