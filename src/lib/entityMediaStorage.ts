import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type UploadTask,
} from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import { storage } from './firebase';

export type EntityMediaKind = 'image' | 'video';

export type EntityMediaSlot =
  | 'cover'
  | 'gallery'
  | 'video'
  | 'house_video'
  | 'dish'
  | 'catalog';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const;

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

const STALL_TIMEOUT_MS = 90_000;
const STORAGE_BUCKET = firebaseConfig.storageBucket;
const VALID_ENTITY_MEDIA_SLOTS = new Set<string>([
  'cover',
  'gallery',
  'video',
  'house_video',
  'dish',
  'catalog',
]);

export interface MediaUploadProgress {
  bytesTransferred: number;
  totalBytes: number;
  percent: number;
}

export interface MediaUploadController {
  promise: Promise<{ url: string; storagePath: string }>;
  cancel: () => void;
}

export function formatMediaBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateEntityMediaFile(
  file: File,
  kind: EntityMediaKind
): string | null {
  if (!file || file.size <= 0) {
    return 'MEDIA_UPLOAD_EMPTY_FILE';
  }
  const mime = (file.type || '').toLowerCase().trim();
  if (kind === 'image') {
    if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime)) {
      return 'MEDIA_UPLOAD_INVALID_IMAGE_TYPE';
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return 'MEDIA_UPLOAD_IMAGE_TOO_LARGE';
    }
  } else {
    if (!(ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(mime)) {
      return 'MEDIA_UPLOAD_INVALID_VIDEO_TYPE';
    }
    if (file.size > MAX_VIDEO_BYTES) {
      return 'MEDIA_UPLOAD_VIDEO_TOO_LARGE';
    }
  }
  return null;
}

function sanitizeFileSegment(rawName: string): string {
  const parts = rawName.split('.');
  const rawExt = parts.length > 1 ? parts.pop() || '' : '';
  const baseName = parts.join('.') || 'file';
  const cleanBase = baseName
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 40) || 'media';
  const cleanExt = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
  return cleanExt ? `${cleanBase}.${cleanExt}` : cleanBase;
}

function sanitizePathId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

/**
 * Extracts the Firebase Storage object path strictly if `url` belongs to this
 * project's bucket AND is scoped under `entities/{entityId}/media/...`.
 * Returns null for all external URLs or other entities' files.
 */
export function extractEntityStoragePath(
  url: string | null | undefined,
  entityId: string
): string | null {
  if (typeof url !== 'string' || !entityId) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  const safeEntityId = sanitizePathId(entityId);
  if (!safeEntityId) return null;
  const expectedPrefix = `entities/${safeEntityId}/media/`;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;

    let objectPath: string | null = null;
    if (parsed.hostname === 'firebasestorage.googleapis.com') {
      const marker = `/v0/b/${STORAGE_BUCKET}/o/`;
      if (!parsed.pathname.startsWith(marker)) return null;
      const encoded = parsed.pathname.slice(marker.length);
      objectPath = decodeURIComponent(encoded);
    } else if (
      parsed.hostname === 'storage.googleapis.com' &&
      parsed.pathname.startsWith(`/${STORAGE_BUCKET}/`)
    ) {
      objectPath = decodeURIComponent(
        parsed.pathname.slice(`/${STORAGE_BUCKET}/`.length)
      );
    }

    if (!objectPath) return null;
    if (objectPath.includes('..') || objectPath.startsWith('/')) return null;
    if (!objectPath.startsWith(expectedPrefix)) return null;
    return objectPath;
  } catch {
    return null;
  }
}

export function isEntityStorageUrl(
  url: string | null | undefined,
  entityId: string
): boolean {
  return extractEntityStoragePath(url, entityId) !== null;
}

function mapStorageUploadErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code?: unknown }).code || '');
    switch (code) {
      case 'storage/canceled':
        return 'MEDIA_UPLOAD_CANCELLED';
      case 'storage/unauthorized':
      case 'storage/unauthenticated':
        return 'MEDIA_UPLOAD_UNAUTHORIZED';
      case 'storage/quota-exceeded':
        return 'MEDIA_UPLOAD_QUOTA_EXCEEDED';
      case 'storage/retry-limit-exceeded':
        return 'MEDIA_UPLOAD_TIMEOUT';
      case 'storage/bucket-not-found':
      case 'storage/project-not-found':
        return 'MEDIA_UPLOAD_BUCKET_UNAVAILABLE';
      case 'storage/unknown':
      case 'storage/server-file-wrong-size':
        return typeof navigator !== 'undefined' && !navigator.onLine
          ? 'MEDIA_UPLOAD_OFFLINE'
          : 'MEDIA_UPLOAD_FAILED';
      default:
        break;
    }
  }
  const msg = error instanceof Error ? error.message : String(error || '');
  if (
    msg.startsWith('MEDIA_UPLOAD_')
  ) {
    return msg;
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'MEDIA_UPLOAD_OFFLINE';
  }
  if (msg.toLowerCase().includes('network') || msg.toLowerCase().includes('offline')) {
    return 'MEDIA_UPLOAD_OFFLINE';
  }
  return 'MEDIA_UPLOAD_FAILED';
}

export function startEntityMediaUpload(params: {
  file: File;
  kind: EntityMediaKind;
  entityId: string;
  ownerUid: string;
  slot: EntityMediaSlot;
  onProgress?: (progress: MediaUploadProgress) => void;
}): MediaUploadController {
  const { file, kind, entityId, ownerUid, slot, onProgress } = params;

  let activeTask: UploadTask | null = null;
  let stallTimer: ReturnType<typeof setTimeout> | null = null;
  let cancelledByUser = false;
  let timedOut = false;

  const clearTimer = () => {
    if (stallTimer !== null) {
      clearTimeout(stallTimer);
      stallTimer = null;
    }
  };

  const resetTimer = () => {
    clearTimer();
    stallTimer = setTimeout(() => {
      timedOut = true;
      activeTask?.cancel();
    }, STALL_TIMEOUT_MS);
  };

  const promise = new Promise<{ url: string; storagePath: string }>((resolve, reject) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      reject(new Error('MEDIA_UPLOAD_OFFLINE'));
      return;
    }

    const validationError = validateEntityMediaFile(file, kind);
    if (validationError) {
      reject(new Error(validationError));
      return;
    }

    const safeEntityId = sanitizePathId(entityId);
    const safeOwnerUid = sanitizePathId(ownerUid);
    if (!safeEntityId || !safeOwnerUid || !VALID_ENTITY_MEDIA_SLOTS.has(slot)) {
      reject(new Error('MEDIA_UPLOAD_UNAUTHORIZED'));
      return;
    }

    const safeName = sanitizeFileSegment(file.name);
    const nonce = Math.random().toString(36).slice(2, 8);
    const storagePath = `entities/${safeEntityId}/media/${safeOwnerUid}/${slot}/${Date.now()}_${nonce}_${safeName}`;
    const storageRef = ref(storage, storagePath);

    activeTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
      cacheControl: 'public, max-age=31536000, immutable',
      customMetadata: {
        entityId: safeEntityId,
        ownerUid: safeOwnerUid,
        slot,
        kind,
      },
    });

    let lastBytes = -1;
    resetTimer();

    activeTask.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.bytesTransferred > lastBytes) {
          lastBytes = snapshot.bytesTransferred;
          resetTimer();
        }
        const total = snapshot.totalBytes || file.size || 1;
        const percent = Math.min(100, Math.round((snapshot.bytesTransferred / total) * 100));
        onProgress?.({
          bytesTransferred: snapshot.bytesTransferred,
          totalBytes: total,
          percent,
        });
      },
      (error) => {
        clearTimer();
        if (timedOut) {
          reject(new Error('MEDIA_UPLOAD_TIMEOUT'));
          return;
        }
        if (cancelledByUser) {
          reject(new Error('MEDIA_UPLOAD_CANCELLED'));
          return;
        }
        reject(new Error(mapStorageUploadErrorCode(error)));
      },
      async () => {
        clearTimer();
        try {
          const url = await getDownloadURL(activeTask!.snapshot.ref);
          resolve({ url, storagePath });
        } catch (error) {
          reject(new Error(mapStorageUploadErrorCode(error)));
        }
      }
    );
  });

  return {
    promise,
    cancel: () => {
      cancelledByUser = true;
      clearTimer();
      activeTask?.cancel();
    },
  };
}

/**
 * Safely deletes a file from Firebase Storage ONLY when its URL belongs to
 * this entity's own Storage prefix (`entities/{entityId}/media/...`).
 * External URLs are never deleted and immediately return 'skipped_external'.
 */
export async function deleteEntityStorageFileIfOwned(
  url: string | null | undefined,
  entityId: string
): Promise<'deleted' | 'skipped_external' | 'not_found' | 'error'> {
  const objectPath = extractEntityStoragePath(url, entityId);
  if (!objectPath) {
    return 'skipped_external';
  }
  try {
    await deleteObject(ref(storage, objectPath));
    return 'deleted';
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error) {
      if (String((error as { code?: unknown }).code) === 'storage/object-not-found') {
        return 'not_found';
      }
    }
    return 'error';
  }
}
