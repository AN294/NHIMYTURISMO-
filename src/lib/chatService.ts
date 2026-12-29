import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { translateChatMessage } from './translation';
import {
  ChatAttachmentMimeType,
  ChatSenderRole,
  ChatTargetEntity,
  DirectConversationDoc,
  DirectMessageDoc,
  EntityProfileDoc,
  Language,
  TouristProfileDoc,
} from '../types';

import { isValidNationalitySlug } from './touristProfile';

export type RequiredProfileField =
  | 'fullName'
  | 'photoUrl'
  | 'country'
  | 'preferredLanguage'
  | 'nationality'
  | 'nationalityOther';

export const SLOW_REPLY_THRESHOLD_MS = 15 * 60 * 1000; // 15 minutes

export function getMissingTouristProfileFields(
  profile: TouristProfileDoc | null | undefined
): RequiredProfileField[] {
  const missing: RequiredProfileField[] = [];
  if (!profile) {
    return ['fullName', 'photoUrl', 'country', 'preferredLanguage', 'nationality'];
  }
  if (!profile.fullName || profile.fullName.trim().length < 2) {
    missing.push('fullName');
  }
  if (!profile.photoUrl || profile.photoUrl.trim().length < 5) {
    missing.push('photoUrl');
  }
  if (!profile.country || profile.country.trim().length < 2) {
    missing.push('country');
  }
  if (!['pt', 'en', 'fr'].includes(profile.preferredLanguage)) {
    missing.push('preferredLanguage');
  }
  if (!profile.nationality || !isValidNationalitySlug(profile.nationality)) {
    missing.push('nationality');
  } else if (
    profile.nationality === 'outro' &&
    (!profile.nationalityOther || profile.nationalityOther.trim().length < 2)
  ) {
    missing.push('nationalityOther');
  }
  return missing;
}

export function isTouristProfileComplete(profile: TouristProfileDoc | null | undefined): boolean {
  return getMissingTouristProfileFields(profile).length === 0;
}

export function makeConversationId(touristUid: string, entityId: string): string {
  const safeTourist = touristUid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  const safeEntity = entityId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 76);
  return `${safeTourist}__${safeEntity}`;
}

export function formatResponseTimeLabel(
  avgMinutes: number | null | undefined,
  responseCount: number | undefined,
  lang: Language
): string {
  if (!responseCount || responseCount <= 0 || avgMinutes === null || avgMinutes === undefined) {
    if (lang === 'en') return 'No reply history yet';
    if (lang === 'fr') return 'Pas encore d’historique';
    return 'Sem histórico de resposta';
  }
  if (avgMinutes < 1) {
    if (lang === 'en') return '< 1 min';
    if (lang === 'fr') return '< 1 min';
    return '< 1 min';
  }
  if (avgMinutes < 60) {
    const rounded = Math.round(avgMinutes);
    return `~${rounded} min`;
  }
  const hours = Math.floor(avgMinutes / 60);
  const mins = Math.round(avgMinutes % 60);
  return mins > 0 ? `~${hours}h ${mins}m` : `~${hours}h`;
}

export function formatWaitingDuration(sinceMs: number, nowMs: number = Date.now()): string {
  if (!sinceMs || sinceMs <= 0) return '';
  const diffMin = Math.max(0, Math.floor((nowMs - sinceMs) / 60000));
  if (diffMin < 1) return '< 1 min';
  if (diffMin < 60) return `${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export async function compressAvatarImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('UNSUPPORTED_IMAGE_TYPE');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('FILE_READ_FAILED'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
    el.src = dataUrl;
  });

  const maxSide = 256;
  const scale = Math.min(1, maxSide / Math.max(img.width || maxSide, img.height || maxSide));
  const width = Math.max(48, Math.round(img.width * scale));
  const height = Math.max(48, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
  ctx.drawImage(img, 0, 0, width, height);

  let compressed = canvas.toDataURL('image/jpeg', 0.78);
  if (compressed.length > 105000) {
    compressed = canvas.toDataURL('image/jpeg', 0.56);
  }
  if (compressed.length > 118000) {
    throw new Error('FILE_TOO_LARGE');
  }
  return compressed;
}

export interface ProcessedAttachment {
  name: string;
  mimeType: Exclude<ChatAttachmentMimeType, ''>;
  dataUrl: string;
}

export async function processChatAttachment(file: File): Promise<ProcessedAttachment> {
  const safeName = file.name.trim().slice(0, 150) || 'comprovativo';

  if (file.type === 'application/pdf') {
    if (file.size > 260 * 1024) {
      throw new Error('PDF_TOO_LARGE');
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('FILE_READ_FAILED'));
      reader.readAsDataURL(file);
    });
    if (dataUrl.length > 375000) {
      throw new Error('PDF_TOO_LARGE');
    }
    return {
      name: safeName,
      mimeType: 'application/pdf',
      dataUrl,
    };
  }

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('UNSUPPORTED_FILE_TYPE');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('FILE_READ_FAILED'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
    el.src = rawDataUrl;
  });

  const maxSide = 1080;
  const scale = Math.min(1, maxSide / Math.max(img.width || maxSide, img.height || maxSide));
  const width = Math.max(64, Math.round(img.width * scale));
  const height = Math.max(64, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
  ctx.drawImage(img, 0, 0, width, height);

  let compressed = canvas.toDataURL('image/jpeg', 0.78);
  if (compressed.length > 340000) {
    compressed = canvas.toDataURL('image/jpeg', 0.56);
  }
  if (compressed.length > 375000) {
    throw new Error('IMAGE_TOO_LARGE');
  }

  return {
    name: safeName,
    mimeType: 'image/jpeg',
    dataUrl: compressed,
  };
}

export async function resolveEntityOwnerUidForChat(targetEntity: ChatTargetEntity): Promise<string> {
  if (targetEntity.ownerUid && targetEntity.ownerUid.trim().length > 0) {
    return targetEntity.ownerUid.trim().slice(0, 128);
  }
  try {
    const snap = await getDoc(doc(db, 'publicEntities', targetEntity.id));
    if (snap.exists()) {
      const ownerUid = String(snap.data()?.ownerUid || '').trim();
      if (ownerUid) return ownerUid.slice(0, 128);
    }
  } catch {
    // Public fallback if entity is a sample preview or official NHIMY support desk
  }
  return 'nhimy_team_support';
}

export async function getOrCreateDirectConversation(params: {
  touristProfile: TouristProfileDoc;
  targetEntity: ChatTargetEntity;
}): Promise<DirectConversationDoc> {
  const { touristProfile, targetEntity } = params;
  if (!isTouristProfileComplete(touristProfile)) {
    throw new Error('INCOMPLETE_TOURIST_PROFILE');
  }

  const convId = makeConversationId(touristProfile.uid, targetEntity.id);
  const convRef = doc(db, 'conversations', convId);

  try {
    const snap = await getDoc(convRef);
    if (snap.exists()) {
      const existing = snap.data() as DirectConversationDoc;
      const currentVisits = Math.max(0, Number(touristProfile.visitsCount) || 0);
      if (
        existing.touristName !== touristProfile.fullName.trim() ||
        existing.touristPhotoUrl !== touristProfile.photoUrl.trim() ||
        existing.touristCountry !== touristProfile.country.trim() ||
        existing.touristLanguage !== touristProfile.preferredLanguage ||
        Number(existing.touristVisitsCount || 0) !== currentVisits
      ) {
        await updateDoc(convRef, {
          touristName: touristProfile.fullName.trim().slice(0, 120),
          touristPhotoUrl: touristProfile.photoUrl.trim().slice(0, 120000),
          touristCountry: touristProfile.country.trim().slice(0, 80),
          touristLanguage: touristProfile.preferredLanguage,
          touristVisitsCount: currentVisits,
          updatedAt: serverTimestamp(),
        });
      }
      return { ...existing, touristVisitsCount: currentVisits };
    }

    const entityOwnerUid = await resolveEntityOwnerUidForChat(targetEntity);
    const payload: DirectConversationDoc = {
      id: convId,
      touristUid: touristProfile.uid,
      entityId: targetEntity.id.slice(0, 128),
      entityOwnerUid,
      touristName: touristProfile.fullName.trim().slice(0, 120),
      touristPhotoUrl: touristProfile.photoUrl.trim().slice(0, 120000),
      touristCountry: touristProfile.country.trim().slice(0, 80),
      touristLanguage: touristProfile.preferredLanguage,
      touristVisitsCount: Math.max(0, Number(touristProfile.visitsCount) || 0),
      entityName: targetEntity.name.trim().slice(0, 140) || 'Entidade NHIMY',
      entityCategory: targetEntity.category,
      entityPhotoUrl: (targetEntity.photoUrl || '').slice(0, 600),
      entityProvinceName: (targetEntity.provinceName || 'Angola').slice(0, 80),
      lastMessagePreview: '',
      lastMessageSenderRole: 'tourist',
      lastMessageAtMs: 0,
      unreadForTourist: 0,
      unreadForEntity: 0,
      awaitingEntityReplySinceMs: 0,
    };

    await setDoc(convRef, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${convId}`);
  }
}

export async function sendDirectMessage(params: {
  conversation: DirectConversationDoc;
  senderRole: ChatSenderRole;
  senderUid: string;
  text: string;
  senderLang: Language;
  attachment?: ProcessedAttachment | null;
}): Promise<DirectMessageDoc> {
  const { conversation, senderRole, senderUid, text, senderLang, attachment } = params;
  const cleanText = text.trim().slice(0, 2000);
  if (!cleanText && !attachment?.dataUrl) {
    throw new Error('EMPTY_MESSAGE');
  }

  let originalLang: Language = senderLang;
  let translationStatus: DirectMessageDoc['translationStatus'] = 'none';
  let translationError = '';
  let translations = { pt: '', en: '', fr: '' };

  if (cleanText) {
    const trRes = await translateChatMessage(cleanText, senderLang);
    if (trRes.ok) {
      originalLang = trRes.detectedLang;
      translations = trRes.translations;
      translationStatus = 'translated';
    } else {
      translationStatus = 'error';
      translationError = trRes.error.slice(0, 300);
      translations = {
        pt: senderLang === 'pt' ? cleanText : '',
        en: senderLang === 'en' ? cleanText : '',
        fr: senderLang === 'fr' ? cleanText : '',
      };
    }
  }

  const nowMs = Date.now();
  const msgId = `msg_${nowMs}_${Math.random().toString(36).slice(2, 7)}`;
  const msgRef = doc(db, 'conversations', conversation.id, 'messages', msgId);
  const convRef = doc(db, 'conversations', conversation.id);

  const msgDoc: DirectMessageDoc = {
    id: msgId,
    conversationId: conversation.id,
    senderRole,
    senderUid,
    originalText: cleanText,
    originalLang,
    translations,
    translationStatus,
    translationError,
    attachmentName: attachment ? attachment.name.slice(0, 160) : '',
    attachmentMimeType: attachment ? attachment.mimeType : '',
    attachmentDataUrl: attachment ? attachment.dataUrl : '',
    seenByRecipient: false,
    seenAtMs: 0,
    createdAtMs: nowMs,
  };

  try {
    await setDoc(msgRef, {
      ...msgDoc,
      createdAt: serverTimestamp(),
    });

    const preview =
      cleanText.slice(0, 120) || (attachment ? `📎 ${attachment.name}`.slice(0, 120) : '');

    if (senderRole === 'tourist') {
      await updateDoc(convRef, {
        lastMessagePreview: preview,
        lastMessageSenderRole: 'tourist',
        lastMessageAtMs: nowMs,
        unreadForEntity: (conversation.unreadForEntity || 0) + 1,
        unreadForTourist: 0,
        awaitingEntityReplySinceMs:
          conversation.awaitingEntityReplySinceMs > 0
            ? conversation.awaitingEntityReplySinceMs
            : nowMs,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(convRef, {
        lastMessagePreview: preview,
        lastMessageSenderRole: 'entity',
        lastMessageAtMs: nowMs,
        unreadForTourist: (conversation.unreadForTourist || 0) + 1,
        unreadForEntity: 0,
        awaitingEntityReplySinceMs: 0,
        updatedAt: serverTimestamp(),
      });

      // Compute & persist REAL entity average response time when entity replies to pending tourist message
      if (
        conversation.awaitingEntityReplySinceMs > 0 &&
        conversation.entityOwnerUid === senderUid
      ) {
        const deltaMs = Math.max(1000, nowMs - conversation.awaitingEntityReplySinceMs);
        await recordRealEntityResponseDelta(conversation.entityId, deltaMs);
      }
    }

    return msgDoc;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `conversations/${conversation.id}/messages/${msgId}`
    );
  }
}

async function recordRealEntityResponseDelta(entityId: string, deltaMs: number): Promise<void> {
  try {
    const entRef = doc(db, 'entities', entityId);
    const entSnap = await getDoc(entRef);
    if (!entSnap.exists()) return;

    const data = entSnap.data() as EntityProfileDoc;
    const prevCount = Math.max(0, Number(data.responseCount) || 0);
    const prevTotalMs = Math.max(0, Number(data.totalResponseMs) || 0);

    const responseCount = prevCount + 1;
    const totalResponseMs = prevTotalMs + deltaMs;
    const avgResponseMinutes = Number((totalResponseMs / responseCount / 60000).toFixed(1));

    await updateDoc(entRef, {
      responseCount,
      totalResponseMs,
      avgResponseMinutes,
      updatedAt: serverTimestamp(),
    });

    const pubRef = doc(db, 'publicEntities', entityId);
    const pubSnap = await getDoc(pubRef);
    if (pubSnap.exists()) {
      await updateDoc(pubRef, {
        responseCount,
        totalResponseMs,
        avgResponseMinutes,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking metrics update: never break message delivery if public projection is not created yet
  }
}

export async function retryMessageTranslation(
  conversationId: string,
  message: DirectMessageDoc,
  hintLang: Language
): Promise<void> {
  if (!message.originalText.trim()) return;
  const res = await translateChatMessage(message.originalText, hintLang);
  const msgRef = doc(db, 'conversations', conversationId, 'messages', message.id);

  if (res.ok) {
    await updateDoc(msgRef, {
      translations: res.translations,
      translationStatus: 'translated',
      translationError: '',
    });
  } else {
    await updateDoc(msgRef, {
      translationStatus: 'error',
      translationError: res.error.slice(0, 300),
    });
  }
}

export async function markConversationSeen(
  conversation: DirectConversationDoc,
  messages: DirectMessageDoc[],
  viewerRole: ChatSenderRole
): Promise<void> {
  const unseen = messages.filter(
    (m) => m.senderRole !== viewerRole && !m.seenByRecipient
  );
  const needsUnreadReset =
    viewerRole === 'tourist'
      ? (conversation.unreadForTourist || 0) > 0
      : (conversation.unreadForEntity || 0) > 0;

  if (unseen.length === 0 && !needsUnreadReset) return;

  const nowMs = Date.now();
  const batch = writeBatch(db);

  for (const m of unseen.slice(0, 40)) {
    batch.update(doc(db, 'conversations', conversation.id, 'messages', m.id), {
      seenByRecipient: true,
      seenAtMs: nowMs,
    });
  }

  if (needsUnreadReset) {
    batch.update(doc(db, 'conversations', conversation.id), {
      ...(viewerRole === 'tourist' ? { unreadForTourist: 0 } : { unreadForEntity: 0 }),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch {
    // Ignore transient concurrent read-receipt race
  }
}
