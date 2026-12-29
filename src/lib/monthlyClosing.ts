import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  CategorySlug,
  EntityMonthlyClosingDoc,
  EntityProfileDoc,
  MonthlyClosingSubmissionWindow,
  MonthlyClosingTrackingStatus,
  MonthlyClosingUnitType,
  SharedBookingDoc,
} from '../types';
import { parseFirestoreTimestampMs } from './trustScore';

/**
 * Data de corte oficial do lançamento do Fecho Mensal (Fase 2 - Ponto 2).
 * Nenhum mês anterior a 2026-12 é considerado em atraso (sem penalização retroativa).
 * Para entidades criadas depois, conta-se apenas a partir do mês de criação.
 */
export const MONTHLY_CLOSING_LAUNCH_PERIOD = '2026-12';
export const MONTHLY_CLOSING_WINDOW_END_DAY = 5;

const DAY_MS = 24 * 60 * 60 * 1000;
const PERIOD_REGEX = /^(\d{4})-(0[1-9]|1[0-2])$/;

export function isValidPeriodKey(value: unknown): value is string {
  return typeof value === 'string' && PERIOD_REGEX.test(value.trim());
}

export function formatPeriodKey(year: number, monthIndex0: number): string {
  return `${year}-${String(monthIndex0 + 1).padStart(2, '0')}`;
}

export function getPreviousPeriodKey(nowMs = Date.now()): string {
  const dt = new Date(nowMs);
  const year = dt.getMonth() === 0 ? dt.getFullYear() - 1 : dt.getFullYear();
  const monthIndex0 = dt.getMonth() === 0 ? 11 : dt.getMonth() - 1;
  return formatPeriodKey(year, monthIndex0);
}

export function getCurrentPeriodKey(nowMs = Date.now()): string {
  const dt = new Date(nowMs);
  return formatPeriodKey(dt.getFullYear(), dt.getMonth());
}

export function shiftPeriodKey(periodKey: string, deltaMonths: number): string {
  const match = PERIOD_REGEX.exec(periodKey.trim());
  if (!match) return getPreviousPeriodKey();
  const year = Number(match[1]);
  const month0 = Number(match[2]) - 1;
  const total = year * 12 + month0 + deltaMonths;
  const nextYear = Math.floor(total / 12);
  const nextMonth0 = ((total % 12) + 12) % 12;
  return formatPeriodKey(nextYear, nextMonth0);
}

export function diffMonthsBetweenPeriods(fromPeriod: string, toPeriod: string): number {
  const a = PERIOD_REGEX.exec(fromPeriod.trim());
  const b = PERIOD_REGEX.exec(toPeriod.trim());
  if (!a || !b) return 0;
  return (Number(b[1]) * 12 + Number(b[2]) - 1) - (Number(a[1]) * 12 + Number(a[2]) - 1);
}

export function getPeriodLabel(periodKey: string, lang: 'pt' | 'en' | 'fr' = 'pt'): string {
  const match = PERIOD_REGEX.exec(periodKey.trim());
  if (!match) return periodKey;
  const year = Number(match[1]);
  const month0 = Number(match[2]) - 1;
  const locale = lang === 'en' ? 'en-GB' : lang === 'fr' ? 'fr-FR' : 'pt-PT';
  const dt = new Date(Date.UTC(year, month0, 15));
  const raw = dt.toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function getSubmissionWindowForPeriod(
  periodKey: string,
  nowMs = Date.now()
): MonthlyClosingSubmissionWindow {
  const prevKey = getPreviousPeriodKey(nowMs);
  if (periodKey < prevKey) {
    return 'overdue';
  }
  const dt = new Date(nowMs);
  return dt.getDate() <= MONTHLY_CLOSING_WINDOW_END_DAY ? 'on_time' : 'overdue';
}

export function isNightBasedCategory(category: CategorySlug): boolean {
  return category === 'hoteis' || category === 'alojamentos';
}

export function getServiceUnitTypeForCategory(category: CategorySlug): MonthlyClosingUnitType {
  return isNightBasedCategory(category) ? 'nights' : 'services';
}

export function getServiceUnitLabel(
  unitType: MonthlyClosingUnitType,
  lang: 'pt' | 'en' | 'fr' = 'pt'
): string {
  if (unitType === 'nights') {
    return lang === 'en' ? 'nights' : lang === 'fr' ? 'nuits' : 'noites';
  }
  return lang === 'en' ? 'services' : lang === 'fr' ? 'prestations' : 'serviços';
}

function parseIsoDayMs(raw?: string | null): number | null {
  if (!raw) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const ms = Date.UTC(y, mo, d);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo || check.getUTCDate() !== d) {
    return null;
  }
  return ms;
}

export function computeBookingNights(checkInDate?: string, checkOutDate?: string): number {
  const startMs = parseIsoDayMs(checkInDate);
  const endMs = parseIsoDayMs(checkOutDate);
  if (startMs === null || endMs === null) return 1;
  const diff = Math.round((endMs - startMs) / DAY_MS);
  return diff >= 1 ? Math.min(diff, 365) : 1;
}

/**
 * Determina o mês de imputação de uma reserva concluída.
 * Para alojamentos/hotéis, prioriza checkOutDate (fallback checkInDate/createdDate).
 * Para as restantes categorias, prioriza checkInDate (fallback createdDate).
 */
export function resolveCompletedBookingPeriodKey(
  booking: Pick<SharedBookingDoc, 'checkInDate' | 'checkOutDate'> & { createdAtMs?: number },
  category: CategorySlug
): string | null {
  const ref = isNightBasedCategory(category)
    ? booking.checkOutDate || booking.checkInDate || ''
    : booking.checkInDate || '';
  if (typeof ref === 'string' && ref.trim()) {
    const m = /^(\d{4}-\d{2})/.exec(ref.trim());
    if (m && isValidPeriodKey(m[1])) return m[1];
  }
  if (typeof booking.createdAtMs === 'number' && Number.isFinite(booking.createdAtMs) && booking.createdAtMs > 0) {
    return getCurrentPeriodKey(booking.createdAtMs);
  }
  return null;
}

export interface MonthlyClosingSuggestion {
  periodKey: string;
  systemCompletedBookingsCount: number;
  systemServiceUnitsCount: number;
  serviceUnitType: MonthlyClosingUnitType;
  calculatedAtMs: number;
  truncatedAtLimit: boolean;
}

/**
 * Query server-side dedicada (NÃO depende da paginação em memória da aba de reservas).
 * Conta estritamente reservas com status == 'completed' do proprietário/entidade.
 */
export async function computeMonthlyClosingSuggestion(params: {
  entityId: string;
  entityOwnerUid: string;
  category: CategorySlug;
  periodKey: string;
}): Promise<MonthlyClosingSuggestion> {
  const { entityId, entityOwnerUid, category, periodKey } = params;
  const unitType = getServiceUnitTypeForCategory(category);
  const path = 'bookings';
  const QUERY_LIMIT = 500;

  try {
    const q = query(
      collection(db, path),
      where('entityOwnerUid', '==', entityOwnerUid),
      where('status', '==', 'completed'),
      limit(QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    let completedCount = 0;
    let unitsCount = 0;

    for (const d of snap.docs) {
      const b = d.data() as Partial<SharedBookingDoc>;
      if (b.entityId !== entityId) continue;
      if (b.status !== 'completed') continue;
      const bPeriod = resolveCompletedBookingPeriodKey(
        {
          checkInDate: b.checkInDate || '',
          checkOutDate: b.checkOutDate || '',
          createdAtMs: typeof b.createdAtMs === 'number' ? b.createdAtMs : undefined,
        },
        category
      );
      if (bPeriod !== periodKey) continue;
      completedCount += 1;
      unitsCount += unitType === 'nights' ? computeBookingNights(b.checkInDate, b.checkOutDate) : 1;
    }

    return {
      periodKey,
      systemCompletedBookingsCount: completedCount,
      systemServiceUnitsCount: unitsCount,
      serviceUnitType: unitType,
      calculatedAtMs: Date.now(),
      truncatedAtLimit: snap.docs.length >= QUERY_LIMIT,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    throw err;
  }
}

export interface MonthlyClosingEvaluation {
  periodKey: string;
  status: MonthlyClosingTrackingStatus;
  missingConsecutiveMonths: number;
  isWithinWindow: boolean;
  requiresAttention: boolean;
  firstRequiredPeriod: string;
}

/**
 * Avalia o estado de cumprimento do fecho mensal do mês anterior para uma entidade.
 * Respeita estritamente o corte retroativo:
 *   firstRequiredPeriod = max(MONTHLY_CLOSING_LAUNCH_PERIOD, mês de criação da entidade).
 */
export function evaluateEntityMonthlyClosingStatus(
  entity: EntityProfileDoc,
  closingForPeriod?: EntityMonthlyClosingDoc | null,
  nowMs = Date.now(),
  targetPeriodKey?: string
): MonthlyClosingEvaluation {
  const prevPeriodKey = targetPeriodKey || getPreviousPeriodKey(nowMs);
  const dt = new Date(nowMs);
  const isWithinWindow =
    prevPeriodKey === getPreviousPeriodKey(nowMs) &&
    dt.getDate() <= MONTHLY_CLOSING_WINDOW_END_DAY;

  const createdMs = parseFirestoreTimestampMs(entity.createdAt);
  const createdPeriod = createdMs !== null ? getCurrentPeriodKey(createdMs) : MONTHLY_CLOSING_LAUNCH_PERIOD;
  const firstRequiredPeriod =
    createdPeriod > MONTHLY_CLOSING_LAUNCH_PERIOD ? createdPeriod : MONTHLY_CLOSING_LAUNCH_PERIOD;

  // Entidade ainda não deve fecho para o período avaliado (antes do lançamento ou criada depois)
  if (prevPeriodKey < firstRequiredPeriod) {
    return {
      periodKey: prevPeriodKey,
      status: 'not_required_yet',
      missingConsecutiveMonths: 0,
      isWithinWindow,
      requiresAttention: false,
      firstRequiredPeriod,
    };
  }

  // Já entregue para este período (ou superior)
  if (closingForPeriod) {
    return {
      periodKey: prevPeriodKey,
      status:
        closingForPeriod.submissionWindow === 'overdue'
          ? 'confirmed_overdue'
          : 'confirmed_on_time',
      missingConsecutiveMonths: 0,
      isWithinWindow,
      requiresAttention: false,
      firstRequiredPeriod,
    };
  }

  if (
    entity.lastMonthlyClosingPeriod &&
    isValidPeriodKey(entity.lastMonthlyClosingPeriod) &&
    entity.lastMonthlyClosingPeriod >= prevPeriodKey
  ) {
    return {
      periodKey: prevPeriodKey,
      status: 'confirmed_on_time',
      missingConsecutiveMonths: 0,
      isWithinWindow,
      requiresAttention: false,
      firstRequiredPeriod,
    };
  }

  // Dentro da janela de dias 1..5 para o mês anterior recém-encerrado
  if (isWithinWindow) {
    return {
      periodKey: prevPeriodKey,
      status: 'pending',
      missingConsecutiveMonths: 0,
      isWithinWindow: true,
      requiresAttention: false,
      firstRequiredPeriod,
    };
  }

  // Em atraso: calcula quantos meses seguidos desde o último fecho (ou desde firstRequiredPeriod)
  let missing = 1;
  if (
    entity.lastMonthlyClosingPeriod &&
    isValidPeriodKey(entity.lastMonthlyClosingPeriod) &&
    entity.lastMonthlyClosingPeriod >= firstRequiredPeriod
  ) {
    missing = Math.max(1, diffMonthsBetweenPeriods(entity.lastMonthlyClosingPeriod, prevPeriodKey));
  } else {
    missing = Math.max(1, diffMonthsBetweenPeriods(firstRequiredPeriod, prevPeriodKey) + 1);
  }

  return {
    periodKey: prevPeriodKey,
    status: missing >= 2 ? 'overdue_2m_plus' : 'overdue_1m',
    missingConsecutiveMonths: missing,
    isWithinWindow: false,
    requiresAttention: true,
    firstRequiredPeriod,
  };
}

/**
 * Confirmação atómica e idempotente do fecho mensal pela entidade.
 * Impede duplicação (ID determinístico YYYY-MM + verificação dentro da transação)
 * e atualiza metadados não-financeiros + staffCount no perfil da entidade no mesmo commit.
 */
export async function submitMonthlyClosingTransactionally(params: {
  entity: EntityProfileDoc;
  submittedByUid: string;
  suggestion: MonthlyClosingSuggestion;
  declaredCompletedBookingsCount: number;
  declaredServiceUnitsCount: number;
  declaredRevenueAoa: number;
  declaredStaffCount: number;
  notes?: string;
}): Promise<EntityMonthlyClosingDoc> {
  const {
    entity,
    submittedByUid,
    suggestion,
    declaredCompletedBookingsCount,
    declaredServiceUnitsCount,
    declaredRevenueAoa,
    declaredStaffCount,
    notes,
  } = params;

  const periodKey = suggestion.periodKey.trim();
  if (!isValidPeriodKey(periodKey)) {
    throw new Error('CLOSING_INVALID_PERIOD');
  }
  const currentPeriod = getCurrentPeriodKey();
  if (periodKey >= currentPeriod) {
    throw new Error('CLOSING_PERIOD_NOT_CLOSED');
  }

  const safeBookings = Math.min(1000000, Math.max(0, Math.floor(Number(declaredCompletedBookingsCount) || 0)));
  const safeUnits = Math.min(10000000, Math.max(0, Math.floor(Number(declaredServiceUnitsCount) || 0)));
  const safeRevenue = Math.min(1000000000000, Math.max(0, Math.round(Number(declaredRevenueAoa) || 0)));
  const safeStaff = Math.min(100000, Math.max(0, Math.floor(Number(declaredStaffCount) || 0)));
  const safeNotes = (notes || '').trim().slice(0, 500);
  const nowMs = Date.now();
  const submissionWindow = getSubmissionWindowForPeriod(periodKey, nowMs);

  const closingRef = doc(db, 'entities', entity.id, 'monthlyClosings', periodKey);
  const entityRef = doc(db, 'entities', entity.id);
  const path = `entities/${entity.id}/monthlyClosings/${periodKey}`;

  try {
    return await runTransaction(db, async (tx) => {
      const existingClosing = await tx.get(closingRef);
      if (existingClosing.exists()) {
        throw new Error('CLOSING_ALREADY_SUBMITTED');
      }
      const entitySnap = await tx.get(entityRef);
      const existingLastPeriod = entitySnap.exists()
        ? (entitySnap.data()?.lastMonthlyClosingPeriod as string | undefined)
        : undefined;

      const payload: EntityMonthlyClosingDoc = {
        periodKey,
        entityId: entity.id,
        entityName: entity.name.trim().slice(0, 120),
        entityOwnerUid: entity.ownerUid,
        category: entity.category,
        primaryProvinceId: entity.primaryProvinceId,
        systemCompletedBookingsCount: suggestion.systemCompletedBookingsCount,
        systemServiceUnitsCount: suggestion.systemServiceUnitsCount,
        serviceUnitType: suggestion.serviceUnitType,
        systemCalculatedAtMs: suggestion.calculatedAtMs,
        declaredCompletedBookingsCount: safeBookings,
        declaredServiceUnitsCount: safeUnits,
        declaredRevenueAoa: safeRevenue,
        declaredStaffCount: safeStaff,
        ...(safeNotes ? { notes: safeNotes } : {}),
        submissionWindow,
        submittedByUid,
        submittedAtMs: nowMs,
        source: 'entity_self_declared',
      };

      tx.set(closingRef, {
        ...payload,
        submittedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      });

      const nextLastPeriod =
        !existingLastPeriod || periodKey >= existingLastPeriod ? periodKey : existingLastPeriod;

      tx.update(entityRef, {
        lastMonthlyClosingPeriod: nextLastPeriod,
        lastMonthlyClosingSubmittedAtMs: nowMs,
        staffCount: safeStaff,
        complianceUpdatedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });

      return payload;
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'CLOSING_ALREADY_SUBMITTED') {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

export function getEffectiveClosingValues(closing: EntityMonthlyClosingDoc) {
  const isCorrected = closing.adminCorrected === true;
  return {
    completedBookingsCount: isCorrected && typeof closing.correctedCompletedBookingsCount === 'number'
      ? closing.correctedCompletedBookingsCount
      : closing.declaredCompletedBookingsCount,
    serviceUnitsCount: isCorrected && typeof closing.correctedServiceUnitsCount === 'number'
      ? closing.correctedServiceUnitsCount
      : closing.declaredServiceUnitsCount,
    revenueAoa: isCorrected && typeof closing.correctedRevenueAoa === 'number'
      ? closing.correctedRevenueAoa
      : closing.declaredRevenueAoa,
    staffCount: isCorrected && typeof closing.correctedStaffCount === 'number'
      ? closing.correctedStaffCount
      : closing.declaredStaffCount,
    isCorrected,
  };
}
