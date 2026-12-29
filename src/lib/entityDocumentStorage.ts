import {
  deleteObject,
  getBlob,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { storage } from './firebase';

export const MAX_COMPLIANCE_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_COMPLIANCE_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function sanitizeSegment(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
}

function sanitizeFileName(raw: string): string {
  const cleaned = String(raw || 'alvara.pdf')
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 100);
  return cleaned.length >= 3 ? cleaned : 'alvara_doc.pdf';
}

export function validateComplianceDocumentFile(file: File): void {
  if (!file || file.size <= 0) {
    throw new Error('MEDIA_UPLOAD_EMPTY_FILE');
  }
  if (!ALLOWED_COMPLIANCE_MIME_TYPES.has(file.type)) {
    throw new Error('COMPLIANCE_DOC_INVALID_TYPE');
  }
  if (file.size > MAX_COMPLIANCE_DOC_BYTES) {
    throw new Error('COMPLIANCE_DOC_TOO_LARGE');
  }
}

export interface UploadedComplianceDoc {
  storagePath: string;
  fileName: string;
  mimeType: string;
  uploadedAtMs: number;
}

/**
 * Envia o documento de alvará/SIGTUR para o caminho privado
 * `/entities/{entityId}/compliance/{ownerUid}/{fileName}`.
 *
 * IMPORTANTE: NUNCA chama `getDownloadURL()` — apenas devolve `storagePath`
 * para que nenhuma URL pública permanente seja gravada no Firestore.
 */
export async function uploadEntityComplianceDocument(params: {
  entityId: string;
  ownerUid: string;
  file: File;
  onProgress?: (percent: number) => void;
}): Promise<UploadedComplianceDoc> {
  const { entityId, ownerUid, file, onProgress } = params;
  validateComplianceDocumentFile(file);

  const safeEntityId = sanitizeSegment(entityId);
  const safeOwnerUid = sanitizeSegment(ownerUid);
  const safeName = sanitizeFileName(file.name);
  const nonce = Math.random().toString(36).slice(2, 8);
  const storagePath = `entities/${safeEntityId}/compliance/${safeOwnerUid}/${Date.now()}_${nonce}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  await new Promise<void>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
      customMetadata: {
        entityId: safeEntityId,
        ownerUid: safeOwnerUid,
        documentKind: 'alvara',
      },
    });

    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (error) => {
        const code = String((error as { code?: unknown })?.code || '');
        if (code === 'storage/unauthorized' || code === 'storage/unauthenticated') {
          reject(new Error('COMPLIANCE_DOC_UNAUTHORIZED'));
          return;
        }
        if (code === 'storage/bucket-not-found' || code === 'storage/project-not-found') {
          reject(new Error('MEDIA_UPLOAD_BUCKET_UNAVAILABLE'));
          return;
        }
        reject(new Error('MEDIA_UPLOAD_FAILED'));
      },
      () => resolve()
    );
  });

  return {
    storagePath,
    fileName: file.name.slice(0, 140),
    mimeType: file.type,
    uploadedAtMs: Date.now(),
  };
}

/**
 * Lê um documento restrito de alvará usando autenticação Firebase SDK (`getBlob`),
 * garantindo que `storage.rules` seja avaliado em cada acesso.
 * Retorna uma ObjectURL temporária em memória (deve ser revogada com `URL.revokeObjectURL`).
 */
export async function fetchRestrictedComplianceDocumentBlobUrl(
  storagePath: string
): Promise<{ objectUrl: string; mimeType: string }> {
  const cleanPath = String(storagePath || '').trim();
  if (!cleanPath || !cleanPath.startsWith('entities/') || !cleanPath.includes('/compliance/')) {
    throw new Error('COMPLIANCE_DOC_INVALID_PATH');
  }
  try {
    const blob = await getBlob(ref(storage, cleanPath));
    const objectUrl = URL.createObjectURL(blob);
    return {
      objectUrl,
      mimeType: blob.type || 'application/octet-stream',
    };
  } catch (error) {
    const code = String((error as { code?: unknown })?.code || '');
    if (code === 'storage/unauthorized' || code === 'storage/unauthenticated') {
      throw new Error('COMPLIANCE_DOC_UNAUTHORIZED');
    }
    throw new Error('COMPLIANCE_DOC_READ_FAILED');
  }
}

export async function deleteEntityComplianceDocument(storagePath: string): Promise<void> {
  const cleanPath = String(storagePath || '').trim();
  if (!cleanPath || !cleanPath.startsWith('entities/') || !cleanPath.includes('/compliance/')) {
    return;
  }
  try {
    await deleteObject(ref(storage, cleanPath));
  } catch (error) {
    const code = String((error as { code?: unknown })?.code || '');
    if (code === 'storage/object-not-found') return;
    throw error;
  }
}
