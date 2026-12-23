import type { TransportServiceType } from '../types';

export const TRANSPORT_SERVICE_TYPES: readonly TransportServiceType[] = [
  'transporte_experiencia',
  'combustivel',
] as const;

export const STANDARD_FUEL_TYPES = [
  'gasolina',
  'gasoleo',
  'gpl',
  'eletrico',
] as const;

export type StandardFuelType = (typeof STANDARD_FUEL_TYPES)[number];

export function isValidTransportServiceType(val: unknown): val is TransportServiceType {
  return val === 'transporte_experiencia' || val === 'combustivel';
}

export function normalizeTransportServiceType(val: unknown): TransportServiceType {
  return val === 'combustivel' ? 'combustivel' : 'transporte_experiencia';
}

export function sanitizeFuelTypes(list: unknown, maxItems = 12): string[] {
  if (!Array.isArray(list)) return [];
  const cleaned = list
    .map((item) => (typeof item === 'string' ? item.trim().slice(0, 60) : ''))
    .filter(Boolean);
  return Array.from(new Set(cleaned)).slice(0, maxItems);
}

export function parseFuelCommaList(raw: string, maxItems = 12): string[] {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((item) => item.trim().slice(0, 60))
        .filter(Boolean)
    )
  ).slice(0, maxItems);
}

export function buildInitialTransportEntityFields(
  serviceType?: TransportServiceType
): {
  transportServiceType: TransportServiceType;
  fuelTypesAvailable: string[];
  fuelOpen24h: boolean;
} {
  const normalized = normalizeTransportServiceType(serviceType);
  return {
    transportServiceType: normalized,
    fuelTypesAvailable: normalized === 'combustivel' ? ['gasolina', 'gasoleo'] : [],
    fuelOpen24h: false,
  };
}

export interface TransportFieldsCarrier {
  category?: string;
  transportServiceType?: unknown;
  fuelTypesAvailable?: unknown;
  fuelOpen24h?: unknown;
}

export function extractTransportSyncFields(
  source: TransportFieldsCarrier
): Record<string, unknown> {
  if (source.category !== 'transportes_experiencias') return {};
  const serviceType = normalizeTransportServiceType(source.transportServiceType);
  return {
    transportServiceType: serviceType,
    fuelTypesAvailable:
      serviceType === 'combustivel' ? sanitizeFuelTypes(source.fuelTypesAvailable, 12) : [],
    fuelOpen24h: serviceType === 'combustivel' ? Boolean(source.fuelOpen24h) : false,
  };
}

export interface TransportFuelLabelSet {
  typeTransportExp: string;
  typeFuelStation: string;
  fuelGasolina: string;
  fuelGasoleo: string;
  fuelGpl: string;
  fuelEletrico: string;
}

export function getTransportServiceTypeLabel(
  serviceType: TransportServiceType | undefined,
  labels: Pick<TransportFuelLabelSet, 'typeTransportExp' | 'typeFuelStation'>
): string {
  return serviceType === 'combustivel' ? labels.typeFuelStation : labels.typeTransportExp;
}

export function getFuelTypeLabel(
  fuelSlug: string,
  labels: Pick<
    TransportFuelLabelSet,
    'fuelGasolina' | 'fuelGasoleo' | 'fuelGpl' | 'fuelEletrico'
  >
): string {
  const normalized = fuelSlug.trim().toLowerCase();
  if (normalized === 'gasolina') return labels.fuelGasolina;
  if (normalized === 'gasoleo' || normalized === 'gasóleo' || normalized === 'diesel') {
    return labels.fuelGasoleo;
  }
  if (
    normalized === 'gpl' ||
    normalized === 'gas auto' ||
    normalized === 'gás auto' ||
    normalized === 'gpl auto'
  ) {
    return labels.fuelGpl;
  }
  if (
    normalized === 'eletrico' ||
    normalized === 'elétrico' ||
    normalized === 'ev' ||
    normalized === 'carregamento eletrico'
  ) {
    return labels.fuelEletrico;
  }
  return fuelSlug;
}
