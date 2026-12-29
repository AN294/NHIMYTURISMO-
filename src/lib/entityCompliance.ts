import { CategorySlug, EntityProfileDoc, HealthSubcategory, Language, TransportServiceType } from '../types';

export type AlvarasExpiryTier = 'd30' | 'd15' | 'd7' | 'expired';

export type EntityCapacityUnit =
  | 'quartos'
  | 'unidades'
  | 'mesas'
  | 'pessoas_grupo'
  | 'lugares'
  | 'postos'
  | 'leitos'
  | 'vagas'
  | 'cadeiras'
  | 'macas';

export const DOCUMENT_EXPIRING_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Padrão fiscal angolano (AGT):
 * - Pessoa jurídica / Empresa: 10 dígitos numéricos (ex: 5417123456)
 * - Pessoa singular / BI cidadão nacional: 9 dígitos + 2 letras + 3 dígitos (ex: 001234567LA042)
 */
export const ANGOLA_NIF_REGEX = /^(\d{10}|\d{9}[A-Z]{2}\d{3})$/;
export const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeAngolaNif(raw?: string | null): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[\s.-]+/g, '');
}

export function isValidAngolaNif(raw?: string | null): boolean {
  const normalized = normalizeAngolaNif(raw);
  return ANGOLA_NIF_REGEX.test(normalized);
}

export function parseIsoDateStartMs(raw?: string | null): number | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, month, day);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month ||
    dt.getDate() !== day
  ) {
    return null;
  }
  return dt.getTime();
}

export function isValidIsoDateOnly(raw?: string | null): boolean {
  return parseIsoDateStartMs(raw) !== null;
}

/**
 * Avalia o vencimento do alvará/SIGTUR nos 4 níveis oficiais:
 * - d30: 16 a 30 dias antes do vencimento (warning)
 * - d15: 8 a 15 dias antes do vencimento (warning)
 * - d7: 0 a 7 dias antes do vencimento (critical)
 * - expired: já expirado (< 0 dias) (critical)
 */
export function evaluateAlvaraExpiry(
  entity: Pick<EntityProfileDoc, 'alvaraExpiresAt' | 'alvaraNotApplicable'>,
  nowMs = Date.now()
): { tier: AlvarasExpiryTier; daysUntilExpiry: number; expiresAt: string } | null {
  if (entity.alvaraNotApplicable === true) return null;
  const rawDate = String(entity.alvaraExpiresAt || '').trim();
  if (!rawDate) return null;
  const expiryMs = parseIsoDateStartMs(rawDate);
  if (expiryMs === null) return null;

  const todayStart = new Date(nowMs);
  todayStart.setHours(0, 0, 0, 0);
  const daysUntilExpiry = Math.ceil((expiryMs - todayStart.getTime()) / DAY_MS);

  if (daysUntilExpiry < 0) {
    return { tier: 'expired', daysUntilExpiry, expiresAt: rawDate };
  }
  if (daysUntilExpiry <= 7) {
    return { tier: 'd7', daysUntilExpiry, expiresAt: rawDate };
  }
  if (daysUntilExpiry <= 15) {
    return { tier: 'd15', daysUntilExpiry, expiresAt: rawDate };
  }
  if (daysUntilExpiry <= DOCUMENT_EXPIRING_WINDOW_DAYS) {
    return { tier: 'd30', daysUntilExpiry, expiresAt: rawDate };
  }
  return null;
}

export function isAlvaraExpired(
  entity: Pick<EntityProfileDoc, 'alvaraExpiresAt' | 'alvaraNotApplicable'>,
  nowMs = Date.now()
): boolean {
  const status = evaluateAlvaraExpiry(entity, nowMs);
  return status?.tier === 'expired';
}

export function getCapacityUnitForEntity(
  category: CategorySlug,
  healthSubcategory?: HealthSubcategory,
  transportServiceType?: TransportServiceType
): EntityCapacityUnit {
  switch (category) {
    case 'hoteis':
      return 'quartos';
    case 'alojamentos':
      return 'unidades';
    case 'restaurantes':
      return 'mesas';
    case 'guias':
      return 'pessoas_grupo';
    case 'transportes_experiencias':
      return transportServiceType === 'combustivel' ? 'postos' : 'lugares';
    case 'saude':
      if (healthSubcategory === 'hospital_clinica') return 'leitos';
      if (healthSubcategory === 'dentista') return 'cadeiras';
      if (healthSubcategory === 'ambulancia') return 'macas';
      return 'vagas';
    default:
      return 'vagas';
  }
}

export function getCapacityLabel(
  category: CategorySlug,
  lang: Language,
  healthSubcategory?: HealthSubcategory,
  transportServiceType?: TransportServiceType
): string {
  const unit = getCapacityUnitForEntity(category, healthSubcategory, transportServiceType);
  const labels: Record<Language, Record<EntityCapacityUnit, string>> = {
    pt: {
      quartos: 'N.º total de quartos',
      unidades: 'N.º de quartos / unidades',
      mesas: 'N.º de mesas',
      pessoas_grupo: 'N.º máx. de pessoas por grupo',
      lugares: 'N.º de lugares (passageiros)',
      postos: 'N.º de postos / bombas',
      leitos: 'Capacidade (leitos / camas)',
      vagas: 'Capacidade (vagas de atendimento)',
      cadeiras: 'Capacidade (cadeiras / consultórios)',
      macas: 'Capacidade (macas / lotação)',
    },
    en: {
      quartos: 'Total rooms',
      unidades: 'Rooms / units',
      mesas: 'Number of tables',
      pessoas_grupo: 'Max guests per group',
      lugares: 'Passenger seats',
      postos: 'Fuel pumps / bays',
      leitos: 'Capacity (beds)',
      vagas: 'Service capacity (slots)',
      cadeiras: 'Dental chairs / rooms',
      macas: 'Stretchers / capacity',
    },
    fr: {
      quartos: 'Nombre total de chambres',
      unidades: 'Chambres / unités',
      mesas: 'Nombre de tables',
      pessoas_grupo: 'Pers. max par groupe',
      lugares: 'Nombre de places',
      postos: 'Nombre de pompes',
      leitos: 'Capacité (lits)',
      vagas: 'Capacité d’accueil',
      cadeiras: 'Fauteuils / cabinets',
      macas: 'Brancards / capacité',
    },
  };
  return labels[lang]?.[unit] || labels.pt[unit];
}

export function isAlvaraRequiredByDefault(
  category: CategorySlug,
  transportServiceType?: TransportServiceType
): boolean {
  // Obrigatório por padrão; para guias e postos de combustível o Admin pode marcar "Não aplicável" com justificação.
  if (category === 'guias') return true;
  if (category === 'transportes_experiencias' && transportServiceType === 'combustivel') return true;
  return true;
}

export interface MissingComplianceResult {
  isComplete: boolean;
  missingFields: ('nif' | 'alvaraNumber' | 'alvaraExpiresAt' | 'alvaraDocument' | 'staffCount' | 'capacityValue')[];
}

/**
 * Identifica pendências documentais de entidades existentes ou novas,
 * respeitando a dispensa explícita de alvará aprovada pelo Admin.
 */
export function evaluateEntityComplianceCompleteness(
  entity: Partial<EntityProfileDoc>
): MissingComplianceResult {
  const missingFields: MissingComplianceResult['missingFields'] = [];

  if (!isValidAngolaNif(entity.nif)) {
    missingFields.push('nif');
  }

  const exempt = entity.alvaraNotApplicable === true;
  if (!exempt) {
    if (!String(entity.alvaraNumber || '').trim()) {
      missingFields.push('alvaraNumber');
    }
    if (!isValidIsoDateOnly(entity.alvaraExpiresAt)) {
      missingFields.push('alvaraExpiresAt');
    }
    if (!String(entity.alvaraStoragePath || '').trim()) {
      missingFields.push('alvaraDocument');
    }
  }

  if (typeof entity.staffCount !== 'number' || !Number.isFinite(entity.staffCount) || entity.staffCount < 0) {
    missingFields.push('staffCount');
  }

  if (
    typeof entity.capacityValue !== 'number' ||
    !Number.isFinite(entity.capacityValue) ||
    entity.capacityValue < 0
  ) {
    missingFields.push('capacityValue');
  }

  return {
    isComplete: missingFields.length === 0,
    missingFields,
  };
}

export function getMissingComplianceFieldLabel(
  field: MissingComplianceResult['missingFields'][number],
  lang: Language
): string {
  const map: Record<Language, Record<MissingComplianceResult['missingFields'][number], string>> = {
    pt: {
      nif: 'NIF',
      alvaraNumber: 'N.º Alvará/SIGTUR',
      alvaraExpiresAt: 'Validade do alvará',
      alvaraDocument: 'Documento do alvará',
      staffCount: 'N.º funcionários',
      capacityValue: 'Capacidade',
    },
    en: {
      nif: 'Tax ID (NIF)',
      alvaraNumber: 'License/SIGTUR No.',
      alvaraExpiresAt: 'License expiry date',
      alvaraDocument: 'License document',
      staffCount: 'Staff count',
      capacityValue: 'Capacity',
    },
    fr: {
      nif: 'NIF',
      alvaraNumber: 'N° Licence/SIGTUR',
      alvaraExpiresAt: 'Expiration licence',
      alvaraDocument: 'Document licence',
      staffCount: 'Effectif',
      capacityValue: 'Capacité',
    },
  };
  return map[lang]?.[field] || map.pt[field];
}

export interface ExpiredDocumentCandidate {
  id: string;
  name: string;
  primaryProvinceId: string;
  alvaraNumber: string;
  alvaraExpiresAt: string;
  daysOverdue: number;
  currentBadgeStatus: string;
  currentEntityStatus: string;
}

/**
 * Calcula a prévia exata das entidades com alvará expirado que ainda não estão
 * em EXPIRED_DOCUMENTS (ou ainda mantêm badgeStatus === 'active').
 * Nunca efetua escrita — usado exclusivamente para prévia antes da confirmação manual do Admin.
 */
export function computeExpiredDocumentsReconciliationPreview(
  entities: EntityProfileDoc[],
  nowMs = Date.now()
): ExpiredDocumentCandidate[] {
  const out: ExpiredDocumentCandidate[] = [];
  for (const ent of entities) {
    const exp = evaluateAlvaraExpiry(ent, nowMs);
    if (!exp || exp.tier !== 'expired') continue;
    const needsStatusUpdate = ent.entityStatus !== 'EXPIRED_DOCUMENTS';
    const needsBadgeUpdate = ent.badgeStatus === 'active';
    if (!needsStatusUpdate && !needsBadgeUpdate) continue;

    out.push({
      id: ent.id,
      name: ent.name,
      primaryProvinceId: ent.primaryProvinceId,
      alvaraNumber: ent.alvaraNumber || '—',
      alvaraExpiresAt: exp.expiresAt,
      daysOverdue: Math.abs(exp.daysUntilExpiry),
      currentBadgeStatus: ent.badgeStatus,
      currentEntityStatus: ent.entityStatus || 'PENDING_DATA',
    });
  }
  return out.sort((a, b) => b.daysOverdue - a.daysOverdue);
}
