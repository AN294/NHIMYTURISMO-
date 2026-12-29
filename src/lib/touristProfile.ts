import { ANGOLA_PROVINCES } from '../data/angolaData';
import {
  Language,
  ReviewNightsOption,
  TouristNationalitySlug,
  TouristProfileDoc,
  TouristTravelCompanion,
  TouristTravelerTypeSlug,
} from '../types';

export interface NationalityOption {
  slug: TouristNationalitySlug;
  pt: string;
  en: string;
  fr: string;
}

export const TOURIST_NATIONALITY_OPTIONS: NationalityOption[] = [
  { slug: 'angola', pt: 'Angola', en: 'Angola', fr: 'Angola' },
  { slug: 'portugal', pt: 'Portugal', en: 'Portugal', fr: 'Portugal' },
  { slug: 'brasil', pt: 'Brasil', en: 'Brazil', fr: 'Brésil' },
  { slug: 'franca', pt: 'França', en: 'France', fr: 'France' },
  { slug: 'estados_unidos', pt: 'Estados Unidos', en: 'United States', fr: 'États-Unis' },
  { slug: 'cabo_verde', pt: 'Cabo Verde', en: 'Cape Verde', fr: 'Cap-Vert' },
  { slug: 'mocambique', pt: 'Moçambique', en: 'Mozambique', fr: 'Mozambique' },
  { slug: 'espanha', pt: 'Espanha', en: 'Spain', fr: 'Espagne' },
  { slug: 'alemanha', pt: 'Alemanha', en: 'Germany', fr: 'Allemagne' },
  { slug: 'italia', pt: 'Itália', en: 'Italy', fr: 'Italie' },
  { slug: 'outro', pt: 'Outro país', en: 'Other country', fr: 'Autre pays' },
];

export const VALID_NATIONALITY_SLUGS: TouristNationalitySlug[] = TOURIST_NATIONALITY_OPTIONS.map(
  (o) => o.slug
);

export const VALID_PROVINCE_IDS: string[] = ANGOLA_PROVINCES.map((p) => p.id);

export const TRAVELER_TYPE_OPTIONS: {
  slug: TouristTravelerTypeSlug;
  pt: string;
  en: string;
  fr: string;
}[] = [
  { slug: 'natureza', pt: 'Natureza', en: 'Nature', fr: 'Nature' },
  { slug: 'praia', pt: 'Praia', en: 'Beach', fr: 'Plage' },
  { slug: 'cultura', pt: 'Cultura', en: 'Culture', fr: 'Culture' },
  { slug: 'aventura', pt: 'Aventura', en: 'Adventure', fr: 'Aventure' },
  { slug: 'gastronomia', pt: 'Gastronomia', en: 'Gastronomy', fr: 'Gastronomie' },
  { slug: 'saude', pt: 'Saúde', en: 'Health', fr: 'Santé' },
];

export const VALID_TRAVELER_TYPE_SLUGS: TouristTravelerTypeSlug[] = TRAVELER_TYPE_OPTIONS.map(
  (o) => o.slug
);

export const TRAVEL_COMPANION_OPTIONS: {
  slug: TouristTravelCompanion;
  pt: string;
  en: string;
  fr: string;
}[] = [
  { slug: 'sozinho', pt: 'Sozinho', en: 'Solo', fr: 'Seul' },
  { slug: 'familia', pt: 'Família', en: 'Family', fr: 'Famille' },
  { slug: 'grupo', pt: 'Grupo', en: 'Group', fr: 'Groupe' },
  { slug: 'casal', pt: 'Casal', en: 'Couple', fr: 'En couple' },
];

export const VALID_TRAVEL_COMPANIONS: TouristTravelCompanion[] = TRAVEL_COMPANION_OPTIONS.map(
  (o) => o.slug
);

export const REVIEW_NIGHTS_OPTIONS: {
  value: ReviewNightsOption;
  pt: string;
  en: string;
  fr: string;
}[] = [
  { value: '1', pt: '1 noite', en: '1 night', fr: '1 nuit' },
  { value: '2', pt: '2 noites', en: '2 nights', fr: '2 nuits' },
  { value: '3_plus', pt: '3 ou mais noites', en: '3 or more nights', fr: '3 nuits ou plus' },
];

export function isValidNationalitySlug(value: unknown): value is TouristNationalitySlug {
  return typeof value === 'string' && (VALID_NATIONALITY_SLUGS as string[]).includes(value);
}

export function getNationalityLabel(
  slug: TouristNationalitySlug | '' | undefined,
  lang: Language,
  nationalityOther?: string
): string {
  if (!slug) return '—';
  if (slug === 'outro') {
    const custom = (nationalityOther || '').trim();
    if (custom) return custom;
  }
  const found = TOURIST_NATIONALITY_OPTIONS.find((o) => o.slug === slug);
  return found ? found[lang] : slug;
}

/**
 * Resolve o campo legado `country` a partir da nacionalidade estruturada
 * (garante retrocompatibilidade sem eliminar `country`).
 */
export function resolveLegacyCountryFromNationality(
  nationality: TouristNationalitySlug,
  nationalityOther?: string
): string {
  if (nationality === 'outro') {
    return (nationalityOther || '').trim().slice(0, 80) || 'Outro';
  }
  const found = TOURIST_NATIONALITY_OPTIONS.find((o) => o.slug === nationality);
  return (found ? found.pt : 'Angola').slice(0, 80);
}

/**
 * Sugere uma nacionalidade pré-selecionada APENAS na UI a partir do campo legado `country`
 * de turistas antigos (não grava automaticamente no Firestore).
 */
export function inferNationalitySuggestionFromCountry(
  legacyCountry: string | undefined
): { nationality: TouristNationalitySlug | ''; nationalityOther: string } {
  const raw = (legacyCountry || '').trim();
  if (!raw) return { nationality: '', nationalityOther: '' };

  const norm = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const matchMap: Record<string, TouristNationalitySlug> = {
    angola: 'angola',
    portugal: 'portugal',
    brasil: 'brasil',
    brazil: 'brasil',
    bresil: 'brasil',
    franca: 'franca',
    france: 'franca',
    'estados unidos': 'estados_unidos',
    'united states': 'estados_unidos',
    'etats-unis': 'estados_unidos',
    usa: 'estados_unidos',
    eua: 'estados_unidos',
    'cabo verde': 'cabo_verde',
    'cape verde': 'cabo_verde',
    'cap-vert': 'cabo_verde',
    mocambique: 'mocambique',
    mozambique: 'mocambique',
    espanha: 'espanha',
    spain: 'espanha',
    espagne: 'espanha',
    alemanha: 'alemanha',
    germany: 'alemanha',
    allemagne: 'alemanha',
    italia: 'italia',
    italy: 'italia',
    italie: 'italia',
  };

  if (matchMap[norm]) {
    return { nationality: matchMap[norm], nationalityOther: '' };
  }

  return { nationality: 'outro', nationalityOther: raw.slice(0, 80) };
}

export function getOriginDisplayLabel(
  profile: Partial<TouristProfileDoc> | null | undefined,
  lang: Language
): string {
  if (!profile) return '—';
  if (profile.nationality === 'angola') {
    if (profile.originProvince) {
      const prov = ANGOLA_PROVINCES.find((p) => p.id === profile.originProvince);
      return prov ? prov.name : profile.originProvince;
    }
    return 'Angola';
  }
  if (profile.originCountry && profile.originCountry.trim()) {
    return profile.originCountry.trim();
  }
  if (profile.nationality) {
    return getNationalityLabel(profile.nationality, lang, profile.nationalityOther);
  }
  return profile.country || '—';
}

export function getTravelerTypeLabel(slug: TouristTravelerTypeSlug, lang: Language): string {
  const found = TRAVELER_TYPE_OPTIONS.find((o) => o.slug === slug);
  return found ? found[lang] : slug;
}

export function getTravelCompanionLabel(
  slug: TouristTravelCompanion | '' | undefined,
  lang: Language
): string {
  if (!slug) return '—';
  const found = TRAVEL_COMPANION_OPTIONS.find((o) => o.slug === slug);
  return found ? found[lang] : slug;
}

export function getNightsStayedLabel(
  value: ReviewNightsOption | undefined,
  lang: Language
): string {
  if (!value) return '—';
  const found = REVIEW_NIGHTS_OPTIONS.find((o) => o.value === value);
  return found ? found[lang] : value;
}

export function sanitizeTravelerTypes(raw: unknown): TouristTravelerTypeSlug[] {
  if (!Array.isArray(raw)) return [];
  const allowed = new Set<string>(VALID_TRAVELER_TYPE_SLUGS);
  const out: TouristTravelerTypeSlug[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && allowed.has(item) && !out.includes(item as TouristTravelerTypeSlug)) {
      out.push(item as TouristTravelerTypeSlug);
    }
  }
  return out.slice(0, 6);
}
