import { EntityProfileDoc, Language } from '../types';

export type EntityLifecycleStatus =
  | 'DRAFT'
  | 'PENDING_DATA'
  | 'PENDING_VERIFICATION'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'EXPIRED_DOCUMENTS';

export const ENTITY_LIFECYCLE_STATES: readonly EntityLifecycleStatus[] = [
  'DRAFT',
  'PENDING_DATA',
  'PENDING_VERIFICATION',
  'VERIFIED',
  'REJECTED',
  'SUSPENDED',
  'EXPIRED_DOCUMENTS',
] as const;

export type EntityStatusActor = 'admin' | 'entity';

export function hasValidDoorPhotoUrl(url?: string | null): boolean {
  const trimmed = String(url || '').trim();
  return trimmed.length >= 5 && /^(https?:\/\/|\/)/i.test(trimmed);
}

function isBadgeExpiredByDate(badgeActiveUntil?: string | null, nowMs = Date.now()): boolean {
  const raw = String(badgeActiveUntil || '').trim();
  if (!raw) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, month, day, 23, 59, 59, 999);
  if (dt.getFullYear() !== year || dt.getMonth() !== month || dt.getDate() !== day) {
    return false;
  }
  return dt.getTime() < nowMs;
}

/**
 * Mapeia os 3 campos legados (isActive, badgeStatus, verificationStage) + GPS/foto
 * para o novo estado oficial consolidado sem remover nenhum campo existente.
 */
export function deriveEntityLifecycleStatus(
  entity: Partial<EntityProfileDoc>,
  nowMs = Date.now()
): EntityLifecycleStatus {
  if (entity.isActive === false) {
    return 'SUSPENDED';
  }
  if (entity.verificationStage === 'rejected') {
    return 'REJECTED';
  }
  const alvaraExpired =
    entity.alvaraNotApplicable !== true && isBadgeExpiredByDate(entity.alvaraExpiresAt, nowMs);

  if (
    entity.badgeStatus === 'expired' ||
    alvaraExpired ||
    (entity.badgeStatus === 'active' && isBadgeExpiredByDate(entity.badgeActiveUntil, nowMs))
  ) {
    return 'EXPIRED_DOCUMENTS';
  }

  const hasDoorPhoto = hasValidDoorPhotoUrl(entity.entrancePhotoUrl);
  const hasGps = entity.hasValidGps === true;
  const gpsConfirmed = entity.gpsConfirmedByAdmin === true;

  if (
    entity.badgeStatus === 'active' &&
    entity.verificationStage === 'approved' &&
    hasGps &&
    gpsConfirmed &&
    hasDoorPhoto
  ) {
    return 'VERIFIED';
  }

  if (hasGps && hasDoorPhoto) {
    return 'PENDING_VERIFICATION';
  }

  if (!entity.name && !entity.primaryProvinceId) {
    return 'DRAFT';
  }

  return 'PENDING_DATA';
}

export function resolveEntityLifecycleStatus(
  entity: Partial<EntityProfileDoc>,
  nowMs = Date.now()
): EntityLifecycleStatus {
  if (entity.entityStatus && ENTITY_LIFECYCLE_STATES.includes(entity.entityStatus)) {
    return entity.entityStatus;
  }
  return deriveEntityLifecycleStatus(entity, nowMs);
}

const ADMIN_ALLOWED_TRANSITIONS: Record<EntityLifecycleStatus, readonly EntityLifecycleStatus[]> = {
  DRAFT: ['DRAFT', 'PENDING_DATA', 'SUSPENDED'],
  PENDING_DATA: ['PENDING_DATA', 'PENDING_VERIFICATION', 'REJECTED', 'SUSPENDED'],
  PENDING_VERIFICATION: ['PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'PENDING_DATA', 'SUSPENDED'],
  VERIFIED: ['VERIFIED', 'PENDING_VERIFICATION', 'EXPIRED_DOCUMENTS', 'REJECTED', 'SUSPENDED'],
  REJECTED: ['REJECTED', 'PENDING_DATA', 'PENDING_VERIFICATION', 'SUSPENDED'],
  SUSPENDED: ['SUSPENDED', 'PENDING_DATA', 'PENDING_VERIFICATION', 'VERIFIED'],
  EXPIRED_DOCUMENTS: ['EXPIRED_DOCUMENTS', 'PENDING_VERIFICATION', 'VERIFIED', 'SUSPENDED'],
};

const ENTITY_ALLOWED_TRANSITIONS: Record<EntityLifecycleStatus, readonly EntityLifecycleStatus[]> = {
  DRAFT: ['DRAFT', 'PENDING_DATA'],
  PENDING_DATA: ['PENDING_DATA', 'PENDING_VERIFICATION'],
  PENDING_VERIFICATION: ['PENDING_DATA', 'PENDING_VERIFICATION'],
  VERIFIED: ['VERIFIED', 'PENDING_VERIFICATION'],
  REJECTED: ['REJECTED', 'PENDING_DATA', 'PENDING_VERIFICATION'],
  SUSPENDED: ['SUSPENDED'],
  EXPIRED_DOCUMENTS: ['EXPIRED_DOCUMENTS', 'PENDING_VERIFICATION'],
};

export function canTransitionEntityStatus(
  from: EntityLifecycleStatus,
  to: EntityLifecycleStatus,
  actor: EntityStatusActor
): boolean {
  const table = actor === 'admin' ? ADMIN_ALLOWED_TRANSITIONS : ENTITY_ALLOWED_TRANSITIONS;
  return table[from]?.includes(to) ?? false;
}

export interface EntityStatusMigrationItem {
  id: string;
  name: string;
  primaryProvinceId: string;
  currentStatus?: EntityLifecycleStatus;
  nextStatus: EntityLifecycleStatus;
  legacySummary: string;
}

export interface EntityStatusMigrationPreview {
  total: number;
  alreadyAssigned: number;
  pendingMigration: number;
  countsByState: Record<EntityLifecycleStatus, number>;
  items: EntityStatusMigrationItem[];
}

export function computeEntityStatusMigrationPreview(
  entities: EntityProfileDoc[],
  nowMs = Date.now()
): EntityStatusMigrationPreview {
  const countsByState: Record<EntityLifecycleStatus, number> = {
    DRAFT: 0,
    PENDING_DATA: 0,
    PENDING_VERIFICATION: 0,
    VERIFIED: 0,
    REJECTED: 0,
    SUSPENDED: 0,
    EXPIRED_DOCUMENTS: 0,
  };

  let alreadyAssigned = 0;
  const items: EntityStatusMigrationItem[] = [];

  for (const ent of entities) {
    if (ent.entityStatus && ENTITY_LIFECYCLE_STATES.includes(ent.entityStatus)) {
      alreadyAssigned += 1;
      continue;
    }
    const nextStatus = deriveEntityLifecycleStatus(ent, nowMs);
    countsByState[nextStatus] += 1;
    items.push({
      id: ent.id,
      name: ent.name,
      primaryProvinceId: ent.primaryProvinceId,
      currentStatus: ent.entityStatus,
      nextStatus,
      legacySummary: `ativo=${ent.isActive !== false ? 'sim' : 'não'} · selo=${ent.badgeStatus} · etapa=${ent.verificationStage || 'pending_visit'} · gps=${ent.gpsConfirmedByAdmin ? 'ok' : 'pend'} · foto=${hasValidDoorPhotoUrl(ent.entrancePhotoUrl) ? 'sim' : 'não'}`,
    });
  }

  return {
    total: entities.length,
    alreadyAssigned,
    pendingMigration: items.length,
    countsByState,
    items,
  };
}

const STATUS_LABELS: Record<Language, Record<EntityLifecycleStatus, string>> = {
  pt: {
    DRAFT: 'Rascunho',
    PENDING_DATA: 'Dados pendentes',
    PENDING_VERIFICATION: 'Em verificação',
    VERIFIED: 'Verificada',
    REJECTED: 'Rejeitada',
    SUSPENDED: 'Suspensa',
    EXPIRED_DOCUMENTS: 'Documentos expirados',
  },
  en: {
    DRAFT: 'Draft',
    PENDING_DATA: 'Pending data',
    PENDING_VERIFICATION: 'Pending verification',
    VERIFIED: 'Verified',
    REJECTED: 'Rejected',
    SUSPENDED: 'Suspended',
    EXPIRED_DOCUMENTS: 'Expired documents',
  },
  fr: {
    DRAFT: 'Brouillon',
    PENDING_DATA: 'Données en attente',
    PENDING_VERIFICATION: 'En vérification',
    VERIFIED: 'Vérifiée',
    REJECTED: 'Rejetée',
    SUSPENDED: 'Suspendue',
    EXPIRED_DOCUMENTS: 'Documents expirés',
  },
};

export function getEntityStatusLabel(status: EntityLifecycleStatus, lang: Language): string {
  return STATUS_LABELS[lang]?.[status] || STATUS_LABELS.pt[status];
}

export function getEntityStatusBadgeClasses(status: EntityLifecycleStatus): string {
  switch (status) {
    case 'VERIFIED':
      return 'bg-emerald-100 text-emerald-900 border-emerald-300';
    case 'PENDING_VERIFICATION':
      return 'bg-blue-100 text-blue-900 border-blue-300';
    case 'PENDING_DATA':
      return 'bg-amber-100 text-amber-900 border-amber-300';
    case 'EXPIRED_DOCUMENTS':
      return 'bg-orange-100 text-orange-900 border-orange-300';
    case 'REJECTED':
      return 'bg-rose-100 text-rose-900 border-rose-300';
    case 'SUSPENDED':
      return 'bg-slate-200 text-slate-800 border-slate-400';
    case 'DRAFT':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-300';
  }
}
