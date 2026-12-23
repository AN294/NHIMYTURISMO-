import { doc, increment, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { BookingStatus, EntityBookingDoc, SharedBookingDoc } from '../types';

export type BookingStatusTransitionWarning =
  | 'ALREADY_IN_STATUS'
  | 'COMPLETED_LOCKED'
  | 'LEFT_COMPLETED_STATE'
  | 'INVALID_TOURIST_ID'
  | 'TOURIST_DOC_NOT_FOUND'
  | 'VISIT_ALREADY_COUNTED'
  | 'LEGACY_BOOKING_NO_TOURIST_ID';

export interface BookingStatusTransitionResult {
  updated: boolean;
  previousStatus: BookingStatus | null;
  nextStatus: BookingStatus;
  visitIncremented: boolean;
  warning?: BookingStatusTransitionWarning;
}

const VALID_DOC_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function isValidFirestoreDocId(value: unknown): value is string {
  return typeof value === 'string' && VALID_DOC_ID_REGEX.test(value.trim());
}

export async function updateBookingStatusTransactionally(params: {
  bookingId: string;
  entityId: string;
  nextStatus: BookingStatus;
  actorRole?: 'entity' | 'admin';
}): Promise<BookingStatusTransitionResult> {
  const bookingId = params.bookingId.trim();
  const entityId = params.entityId.trim();
  const nextStatus = params.nextStatus;
  const actorRole = params.actorRole || 'entity';

  if (!isValidFirestoreDocId(bookingId)) {
    throw new Error('BOOKING_INVALID_ID');
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('BOOKING_OFFLINE_NETWORK');
  }

  const sharedRef = doc(db, 'bookings', bookingId);
  const legacyRef = doc(db, 'entities', entityId, 'bookings', bookingId);

  let sharedDocExisted = false;
  let capturedPrevStatus: BookingStatus | null = null;
  let attemptedTouristIncrement = false;

  try {
    return await runTransaction(db, async (tx) => {
      sharedDocExisted = false;
      capturedPrevStatus = null;
      attemptedTouristIncrement = false;

      const sharedSnap = await tx.get(sharedRef);

      if (sharedSnap.exists()) {
        sharedDocExisted = true;
        const data = sharedSnap.data() as SharedBookingDoc & {
          visitCounted?: boolean;
          userId?: string;
        };
        const prevStatus = data.status;
        capturedPrevStatus = prevStatus;

        // Idempotent guard: never re-process or duplicate visit count
        if (prevStatus === nextStatus) {
          return {
            updated: false,
            previousStatus: prevStatus,
            nextStatus,
            visitIncremented: false,
            warning: 'ALREADY_IN_STATUS',
          };
        }

        // Transitioning out of 'completed'
        if (prevStatus === 'completed' && nextStatus !== 'completed') {
          if (actorRole === 'entity') {
            console.warn(
              `[NHIMY Booking] Blocked transition out of completed for entity on ${bookingId}`
            );
            return {
              updated: false,
              previousStatus: prevStatus,
              nextStatus,
              visitIncremented: false,
              warning: 'COMPLETED_LOCKED',
            };
          }

          tx.update(sharedRef, {
            status: nextStatus,
            usedForTrip: false,
            visitCounted: Boolean(data.visitCounted),
            updatedAt: serverTimestamp(),
          });
          return {
            updated: true,
            previousStatus: prevStatus,
            nextStatus,
            visitIncremented: false,
            warning: 'LEFT_COMPLETED_STATE',
          };
        }

        // Transitioning INTO 'completed': atomic + idempotent increment of tourist visitsCount
        if (nextStatus === 'completed') {
          const rawTouristId = (data.touristUid || data.userId || '').trim();
          const hasValidTourist = isValidFirestoreDocId(rawTouristId);
          const alreadyCounted = data.visitCounted === true;

          if (!alreadyCounted && hasValidTourist) {
            attemptedTouristIncrement = true;
            tx.update(sharedRef, {
              status: 'completed',
              usedForTrip: true,
              visitCounted: true,
              updatedAt: serverTimestamp(),
            });
            tx.update(doc(db, 'tourists', rawTouristId), {
              visitsCount: increment(1),
              lastVisitBookingId: bookingId,
              updatedAt: serverTimestamp(),
            });
            return {
              updated: true,
              previousStatus: prevStatus,
              nextStatus: 'completed',
              visitIncremented: true,
            };
          }

          const warning: BookingStatusTransitionWarning = alreadyCounted
            ? 'VISIT_ALREADY_COUNTED'
            : 'INVALID_TOURIST_ID';
          if (!hasValidTourist) {
            console.warn(
              `[NHIMY Booking] Completed booking ${bookingId} has missing/invalid touristUid; skipping visitsCount increment.`
            );
          }

          tx.update(sharedRef, {
            status: 'completed',
            usedForTrip: true,
            visitCounted: alreadyCounted,
            updatedAt: serverTimestamp(),
          });
          return {
            updated: true,
            previousStatus: prevStatus,
            nextStatus: 'completed',
            visitIncremented: false,
            warning,
          };
        }

        // Normal status updates (pending -> confirmed/cancelled, confirmed -> cancelled)
        tx.update(sharedRef, {
          status: nextStatus,
          usedForTrip: false,
          updatedAt: serverTimestamp(),
        });
        return {
          updated: true,
          previousStatus: prevStatus,
          nextStatus,
          visitIncremented: false,
        };
      }

      // Legacy entity subcollection fallback
      const legacySnap = await tx.get(legacyRef);
      if (!legacySnap.exists()) {
        throw new Error('BOOKING_NOT_FOUND');
      }

      const legacyData = legacySnap.data() as EntityBookingDoc;
      capturedPrevStatus = legacyData.status;

      if (legacyData.status === nextStatus) {
        return {
          updated: false,
          previousStatus: legacyData.status,
          nextStatus,
          visitIncremented: false,
          warning: 'ALREADY_IN_STATUS',
        };
      }

      if (legacyData.status === 'completed' && nextStatus !== 'completed') {
        return {
          updated: false,
          previousStatus: 'completed',
          nextStatus,
          visitIncremented: false,
          warning: 'COMPLETED_LOCKED',
        };
      }

      tx.update(legacyRef, {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      if (nextStatus === 'completed') {
        console.warn(
          `[NHIMY Booking] Legacy booking ${bookingId} completed without tourist profile sync.`
        );
      }

      return {
        updated: true,
        previousStatus: legacyData.status,
        nextStatus,
        visitIncremented: false,
        warning: nextStatus === 'completed' ? 'LEGACY_BOOKING_NO_TOURIST_ID' : undefined,
      };
    });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    // If booking existed and we attempted to increment a non-existent tourist doc, complete the booking safely and report non-silently
    if (
      sharedDocExisted &&
      attemptedTouristIncrement &&
      nextStatus === 'completed' &&
      code === 'not-found'
    ) {
      console.warn(
        `[NHIMY Booking] Tourist profile document not found for booking ${bookingId}; completing booking without incrementing visitsCount.`
      );
      try {
        return await runTransaction(db, async (tx) => {
          const snap = await tx.get(sharedRef);
          if (!snap.exists()) {
            throw new Error('BOOKING_NOT_FOUND');
          }
          const data = snap.data() as SharedBookingDoc & { visitCounted?: boolean };
          if (data.status === 'completed') {
            return {
              updated: false,
              previousStatus: 'completed',
              nextStatus: 'completed',
              visitIncremented: false,
              warning: 'ALREADY_IN_STATUS',
            };
          }
          tx.update(sharedRef, {
            status: 'completed',
            usedForTrip: true,
            visitCounted: false,
            updatedAt: serverTimestamp(),
          });
          return {
            updated: true,
            previousStatus: data.status ?? capturedPrevStatus,
            nextStatus: 'completed',
            visitIncremented: false,
            warning: 'TOURIST_DOC_NOT_FOUND',
          };
        });
      } catch (fallbackErr) {
        handleFirestoreError(fallbackErr, OperationType.UPDATE, `bookings/${bookingId}`);
      }
    }

    if (
      err instanceof Error &&
      (err.message === 'BOOKING_NOT_FOUND' ||
        err.message === 'BOOKING_INVALID_ID' ||
        err.message === 'BOOKING_OFFLINE_NETWORK')
    ) {
      throw err;
    }

    if (code === 'unavailable' || code === 'deadline-exceeded') {
      throw new Error('BOOKING_NETWORK_TIMEOUT');
    }

    handleFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}
