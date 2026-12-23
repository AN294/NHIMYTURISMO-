import type { EntityProfileDoc, HealthSubcategory } from '../types';

export const HEALTH_SUBCATEGORIES: readonly HealthSubcategory[] = [
  'hospital_clinica',
  'farmacia',
  'dentista',
  'otica',
  'ambulancia',
] as const;

export function isValidHealthSubcategory(value: unknown): value is HealthSubcategory {
  return (
    typeof value === 'string' &&
    (HEALTH_SUBCATEGORIES as readonly string[]).includes(value)
  );
}

/**
 * Regra de Ouro NHIMY: Sem foto válida, o serviço não aparece em destaque público.
 */
export function hasFeaturedPhoto(photoUrl?: string | null): boolean {
  if (!photoUrl) return false;
  const trimmed = photoUrl.trim();
  return (
    trimmed.length >= 5 &&
    (trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('/') ||
      trimmed.startsWith('data:image/'))
  );
}

function sanitizeBoundedStringList(arr: unknown, maxItems: number, maxLen = 120): string[] {
  if (!Array.isArray(arr)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of arr) {
    if (typeof raw !== 'string') continue;
    const clean = raw.trim().slice(0, maxLen);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

/**
 * Constrói defaults iniciais limpos para uma entidade da categoria Saúde (sem dados fictícios).
 */
export function buildInitialHealthEntityFields(
  subcategory: HealthSubcategory = 'hospital_clinica'
): Partial<EntityProfileDoc> {
  return {
    healthSubcategory: isValidHealthSubcategory(subcategory) ? subcategory : 'hospital_clinica',
    healthSpecialties: [],
    healthEmergency24h: false,
    healthNightDuty24h: false,
    healthDeliveryAvailable: false,
    healthOpticalServices: [],
    healthAmbulanceVehicleType: '',
    healthAmbulanceEquipment: [],
    healthCoverageZones: [],
    healthPricePerKmAoa: 0,
  };
}

/**
 * Sanitiza os campos específicos de Saúde respeitando estritamente os limites do firebase-blueprint.json.
 */
export function extractHealthSyncFields(
  source: Partial<EntityProfileDoc>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};

  if (source.healthSubcategory !== undefined && isValidHealthSubcategory(source.healthSubcategory)) {
    out.healthSubcategory = source.healthSubcategory;
  }
  if (source.healthSpecialties !== undefined) {
    out.healthSpecialties = sanitizeBoundedStringList(source.healthSpecialties, 20);
  }
  if (source.healthEmergency24h !== undefined) {
    out.healthEmergency24h = Boolean(source.healthEmergency24h);
  }
  if (source.healthNightDuty24h !== undefined) {
    out.healthNightDuty24h = Boolean(source.healthNightDuty24h);
  }
  if (source.healthDeliveryAvailable !== undefined) {
    out.healthDeliveryAvailable = Boolean(source.healthDeliveryAvailable);
  }
  if (source.healthOpticalServices !== undefined) {
    out.healthOpticalServices = sanitizeBoundedStringList(source.healthOpticalServices, 20);
  }
  if (source.healthAmbulanceVehicleType !== undefined) {
    out.healthAmbulanceVehicleType = String(source.healthAmbulanceVehicleType || '').slice(0, 120);
  }
  if (source.healthAmbulanceEquipment !== undefined) {
    out.healthAmbulanceEquipment = sanitizeBoundedStringList(source.healthAmbulanceEquipment, 20);
  }
  if (source.healthCoverageZones !== undefined) {
    out.healthCoverageZones = sanitizeBoundedStringList(source.healthCoverageZones, 21);
  }
  if (source.healthPricePerKmAoa !== undefined) {
    out.healthPricePerKmAoa = Math.max(0, Number(source.healthPricePerKmAoa) || 0);
  }

  return out;
}

export interface HealthSubcategoryLabels {
  subcatHospital: string;
  subcatPharmacy: string;
  subcatDentist: string;
  subcatOptician: string;
  subcatAmbulance: string;
}

export function getHealthSubcategoryLabel(
  subcategory: HealthSubcategory | undefined,
  labels: HealthSubcategoryLabels
): string {
  switch (subcategory) {
    case 'farmacia':
      return labels.subcatPharmacy;
    case 'dentista':
      return labels.subcatDentist;
    case 'otica':
      return labels.subcatOptician;
    case 'ambulancia':
      return labels.subcatAmbulance;
    case 'hospital_clinica':
    default:
      return labels.subcatHospital;
  }
}

