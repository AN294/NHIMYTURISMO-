export const PUBLIC_DIR_CACHE_KEY = 'nhimy_public_directory_cache_v1';
export const PUBLIC_DIRECTORY_EVENT = 'nhimy:refresh-public-directory';

export const PARTNERS_CACHE_KEY = 'nhimy_public_partners_cache_v1';
export const PARTNERS_REFRESH_EVENT = 'nhimy:refresh-partners';

export function invalidatePublicDirectoryCache(): void {
  try {
    localStorage.removeItem(PUBLIC_DIR_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PUBLIC_DIRECTORY_EVENT));
  }
}

export function invalidatePartnersCache(): void {
  try {
    localStorage.removeItem(PARTNERS_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PARTNERS_REFRESH_EVENT));
  }
}

export function clearEntitySubCache(entityId: string): void {
  if (!entityId) return;
  try {
    sessionStorage.removeItem(`nhimy_entity_sub_${entityId}`);
  } catch {
    // ignore storage errors
  }
}
