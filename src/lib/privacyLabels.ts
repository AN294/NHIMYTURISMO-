import { Language } from '../types';

/**
 * Chaves neutras independentes do idioma gravadas no Firestore após anonimização.
 * A tradução visual acontece sempre no momento da renderização, no idioma de quem vê (PT/EN/FR).
 */
export const ANON_VERIFIED_TOURIST_KEY = '__ANON_VERIFIED_TOURIST__';
export const ANON_DELETED_ACCOUNT_KEY = '__ANON_DELETED_ACCOUNT__';

const VERIFIED_TOURIST_LABELS: Record<Language, string> = {
  pt: 'Turista verificado',
  en: 'Verified traveler',
  fr: 'Voyageur vérifié',
};

const DELETED_ACCOUNT_LABELS: Record<Language, string> = {
  pt: 'Conta eliminada',
  en: 'Deleted account',
  fr: 'Compte supprimé',
};

export function formatAnonymizedName(rawName: string | undefined | null, language: Language): string {
  const value = (rawName || '').trim();
  if (!value) return '';
  if (value === ANON_VERIFIED_TOURIST_KEY) {
    return VERIFIED_TOURIST_LABELS[language] || VERIFIED_TOURIST_LABELS.pt;
  }
  if (value === ANON_DELETED_ACCOUNT_KEY) {
    return DELETED_ACCOUNT_LABELS[language] || DELETED_ACCOUNT_LABELS.pt;
  }
  return value;
}

export function isAnonymizedName(rawName: string | undefined | null): boolean {
  const value = (rawName || '').trim();
  return value === ANON_VERIFIED_TOURIST_KEY || value === ANON_DELETED_ACCOUNT_KEY;
}
