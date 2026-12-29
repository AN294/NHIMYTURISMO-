import { EntityProfileDoc, ModerationReportDoc } from '../types';
import {
  AlvarasExpiryTier,
  evaluateAlvaraExpiry,
  evaluateEntityComplianceCompleteness,
} from './entityCompliance';
import { evaluateEntityMonthlyClosingStatus } from './monthlyClosing';
import { parseFirestoreTimestampMs } from './trustScore';

export type AdminAlertKind =
  | 'badge_expiring'
  | 'document_expiring'
  | 'missing_compliance_data'
  | 'monthly_closing_overdue'
  | 'stale_gps'
  | 'stale_report'
  | 'missing_door_photo';
export type AdminAlertSeverity = 'critical' | 'warning';

export interface AdminAutoAlert {
  id: string;
  kind: AdminAlertKind;
  severity: AdminAlertSeverity;
  targetType: 'entity' | 'report';
  targetId: string;
  title: string;
  provinceId?: string;
  ageDays?: number;
  daysUntilExpiry?: number;
  expiryTier?: AlvarasExpiryTier;
  missingComplianceFields?: ('nif' | 'alvaraNumber' | 'alvaraExpiresAt' | 'alvaraDocument' | 'staffCount' | 'capacityValue')[];
  missingConsecutiveMonths?: number;
  closingPeriodKey?: string;
  referenceDateLabel?: string;
}

export const BADGE_EXPIRING_WINDOW_DAYS = 30;
export const STALE_GPS_DAYS = 7;
export const STALE_REPORT_HOURS = 48;

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

function parseIsoDateStartMs(raw?: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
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

export function computeAdminAutoAlerts(
  entities: EntityProfileDoc[],
  reports: ModerationReportDoc[],
  nowMs = Date.now()
): AdminAutoAlert[] {
  const alerts: AdminAutoAlert[] = [];
  const todayStart = new Date(nowMs);
  todayStart.setHours(0, 0, 0, 0);
  const todayStartMs = todayStart.getTime();

  for (const ent of entities) {
    // 1. Quality badges expiring within the next 30 days (or overdue while still marked active)
    if (ent.badgeStatus === 'active' && ent.badgeActiveUntil) {
      const expiryMs = parseIsoDateStartMs(ent.badgeActiveUntil);
      if (expiryMs !== null) {
        const daysUntilExpiry = Math.ceil((expiryMs - todayStartMs) / DAY_MS);
        if (daysUntilExpiry <= BADGE_EXPIRING_WINDOW_DAYS) {
          alerts.push({
            id: `badge_${ent.id}`,
            kind: 'badge_expiring',
            severity: daysUntilExpiry <= 7 ? 'critical' : 'warning',
            targetType: 'entity',
            targetId: ent.id,
            title: ent.name,
            provinceId: ent.primaryProvinceId,
            daysUntilExpiry,
            referenceDateLabel: ent.badgeActiveUntil,
          });
        }
      }
    }

    // 1b. Alvará / SIGTUR expiry alerts (4 levels: d30, d15, d7, expired) — respects Admin exemption
    const alvaraExpiry = evaluateAlvaraExpiry(ent, nowMs);
    if (alvaraExpiry) {
      alerts.push({
        id: `doc_${ent.id}`,
        kind: 'document_expiring',
        severity: alvaraExpiry.tier === 'expired' || alvaraExpiry.tier === 'd7' ? 'critical' : 'warning',
        targetType: 'entity',
        targetId: ent.id,
        title: ent.name,
        provinceId: ent.primaryProvinceId,
        daysUntilExpiry: alvaraExpiry.daysUntilExpiry,
        expiryTier: alvaraExpiry.tier,
        referenceDateLabel: alvaraExpiry.expiresAt,
      });
    }

    // 1c. Existing/new entities missing fiscal, license, staff, or capacity fields (non-blocking pendency)
    if (ent.verificationStage !== 'rejected') {
      const compliance = evaluateEntityComplianceCompleteness(ent);
      if (!compliance.isComplete) {
        const createdMs =
          parseFirestoreTimestampMs(ent.createdAt) ??
          parseFirestoreTimestampMs(ent.updatedAt);
        const ageDays =
          createdMs !== null ? Math.max(0, Math.floor((nowMs - createdMs) / DAY_MS)) : 0;
        alerts.push({
          id: `comp_${ent.id}`,
          kind: 'missing_compliance_data',
          severity: 'warning',
          targetType: 'entity',
          targetId: ent.id,
          title: ent.name,
          provinceId: ent.primaryProvinceId,
          ageDays,
          missingComplianceFields: compliance.missingFields,
        });
      }
    }

    // 2. GPS verification pending for more than 7 days (strictly from real timestamps)
    const isPendingGps =
      !ent.hasValidGps ||
      !ent.gpsConfirmedByAdmin ||
      ent.verificationStage === 'pending_visit' ||
      ent.verificationStage === 'docs_checked';
    const notRejected = ent.verificationStage !== 'rejected';
    if (isPendingGps && notRejected) {
      const createdMs =
        parseFirestoreTimestampMs(ent.createdAt) ??
        parseFirestoreTimestampMs(ent.updatedAt);
      if (createdMs !== null && nowMs - createdMs >= STALE_GPS_DAYS * DAY_MS) {
        const ageDays = Math.floor((nowMs - createdMs) / DAY_MS);
        alerts.push({
          id: `gps_${ent.id}`,
          kind: 'stale_gps',
          severity: ageDays >= 14 ? 'critical' : 'warning',
          targetType: 'entity',
          targetId: ent.id,
          title: ent.name,
          provinceId: ent.primaryProvinceId,
          ageDays,
        });
      }
    }

    // 2b. Existing active entities missing a real door photo (listed as pending without unpublishing)
    if (ent.isActive !== false && ent.verificationStage !== 'rejected') {
      const doorPhoto = String(ent.entrancePhotoUrl || '').trim();
      const validDoorPhoto =
        doorPhoto.length >= 5 && /^(https?:\/\/|\/)/i.test(doorPhoto);
      if (!validDoorPhoto) {
        const createdMs =
          parseFirestoreTimestampMs(ent.createdAt) ??
          parseFirestoreTimestampMs(ent.updatedAt);
        const ageDays =
          createdMs !== null ? Math.max(0, Math.floor((nowMs - createdMs) / DAY_MS)) : 0;
        alerts.push({
          id: `photo_${ent.id}`,
          kind: 'missing_door_photo',
          severity: 'critical',
          targetType: 'entity',
          targetId: ent.id,
          title: ent.name,
          provinceId: ent.primaryProvinceId,
          ageDays,
        });
      }
    }

    // 2c. Monthly closing overdue (manual Admin alert only — NEVER auto-suspends or auto-removes highlight)
    // Respects retroactive cutoff: max(MONTHLY_CLOSING_LAUNCH_PERIOD, entity createdAt month).
    if (
      ent.isActive !== false &&
      ent.verificationStage !== 'rejected' &&
      ent.entityStatus !== 'DRAFT'
    ) {
      const closingEval = evaluateEntityMonthlyClosingStatus(ent, null, nowMs);
      if (closingEval.requiresAttention) {
        alerts.push({
          id: `mc_${ent.id}_${closingEval.periodKey}`,
          kind: 'monthly_closing_overdue',
          severity: closingEval.missingConsecutiveMonths >= 2 ? 'critical' : 'warning',
          targetType: 'entity',
          targetId: ent.id,
          title: ent.name,
          provinceId: ent.primaryProvinceId,
          missingConsecutiveMonths: closingEval.missingConsecutiveMonths,
          closingPeriodKey: closingEval.periodKey,
          referenceDateLabel: closingEval.periodKey,
        });
      }
    }
  }

  // 3. Moderation reports open or under review for more than 48 hours (strictly from real timestamps)
  for (const rep of reports) {
    if (rep.status === 'open' || rep.status === 'under_review') {
      const createdMs =
        parseFirestoreTimestampMs(rep.createdAt) ??
        parseFirestoreTimestampMs(rep.updatedAt);
      if (createdMs !== null && nowMs - createdMs >= STALE_REPORT_HOURS * HOUR_MS) {
        const hoursOld = Math.floor((nowMs - createdMs) / HOUR_MS);
        const ageDays = Math.floor(hoursOld / 24);
        alerts.push({
          id: `rep_${rep.id}`,
          kind: 'stale_report',
          severity: hoursOld >= 96 ? 'critical' : 'warning',
          targetType: 'report',
          targetId: rep.id,
          title: rep.targetEntityName || rep.id,
          ageDays: Math.max(2, ageDays),
          referenceDateLabel: `${hoursOld}h`,
        });
      }
    }
  }

  // Sort: critical first, then by urgency
  return alerts.sort((a, b) => {
    if (a.severity !== b.severity) {
      return a.severity === 'critical' ? -1 : 1;
    }
    if (
      (a.kind === 'badge_expiring' || a.kind === 'document_expiring') &&
      (b.kind === 'badge_expiring' || b.kind === 'document_expiring')
    ) {
      return (a.daysUntilExpiry ?? 0) - (b.daysUntilExpiry ?? 0);
    }
    return (b.ageDays ?? 0) - (a.ageDays ?? 0);
  });
}
