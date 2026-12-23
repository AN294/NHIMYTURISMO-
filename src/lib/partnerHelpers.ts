import { Language, PartnerDoc, PartnerGroupDoc } from '../types';

export const DEFAULT_PARTNER_GROUPS: Array<{
  id: string;
  namePt: string;
  nameEn: string;
  nameFr: string;
  sortOrder: number;
}> = [
  {
    id: 'grp_institucional',
    namePt: 'Institucional',
    nameEn: 'Institutional',
    nameFr: 'Institutionnel',
    sortOrder: 0,
  },
  {
    id: 'grp_nacional',
    namePt: 'Nacional',
    nameEn: 'National',
    nameFr: 'National',
    sortOrder: 1,
  },
  {
    id: 'grp_internacional',
    namePt: 'Internacional',
    nameEn: 'International',
    nameFr: 'International',
    sortOrder: 2,
  },
  {
    id: 'grp_outros_ramos',
    namePt: 'Outros Ramos',
    nameEn: 'Other Sectors',
    nameFr: 'Autres Secteurs',
    sortOrder: 3,
  },
];

export function hasValidPartnerLogo(logoUrl?: string | null): boolean {
  if (!logoUrl) return false;
  const trimmed = logoUrl.trim();
  if (trimmed.length < 5 || trimmed.length > 150000) return false;
  return /^(https?:\/\/|data:image\/(png|jpeg|jpg|webp);base64,|\/).+/.test(trimmed);
}

export function normalizePartnerWebsiteUrl(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.slice(0, 400);
  }
  return `https://${trimmed}`.slice(0, 400);
}

export function isValidPartnerWebsiteUrl(raw?: string | null): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return true;
  return /^https?:\/\/.+\..+/i.test(trimmed) || /^https?:\/\/localhost/i.test(trimmed);
}

export function getLocalizedGroupName(
  group: Pick<PartnerGroupDoc, 'namePt' | 'nameEn' | 'nameFr'>,
  language: Language
): string {
  if (language === 'en') return group.nameEn?.trim() || group.namePt?.trim() || group.nameFr || '';
  if (language === 'fr') return group.nameFr?.trim() || group.namePt?.trim() || group.nameEn || '';
  return group.namePt?.trim() || group.nameEn?.trim() || group.nameFr || '';
}

export function getLocalizedPartnerDescription(
  partner: Pick<PartnerDoc, 'descriptionPt' | 'descriptionEn' | 'descriptionFr'>,
  language: Language
): string {
  if (language === 'en') {
    return partner.descriptionEn?.trim() || partner.descriptionPt?.trim() || partner.descriptionFr || '';
  }
  if (language === 'fr') {
    return partner.descriptionFr?.trim() || partner.descriptionPt?.trim() || partner.descriptionEn || '';
  }
  return partner.descriptionPt?.trim() || partner.descriptionEn?.trim() || partner.descriptionFr || '';
}

export async function compressPartnerLogoImage(file: File): Promise<string> {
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

  const maxSide = 360;
  const scale = Math.min(1, maxSide / Math.max(img.width || maxSide, img.height || maxSide));
  const width = Math.max(48, Math.round(img.width * scale));
  const height = Math.max(48, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  // Prefer WebP to preserve logo transparency cleanly at compact byte size
  let compressed = canvas.toDataURL('image/webp', 0.86);
  if (!compressed.startsWith('data:image/webp')) {
    compressed = canvas.toDataURL('image/png');
  }
  if (compressed.length > 140000) {
    compressed = canvas.toDataURL('image/webp', 0.65);
  }
  if (!compressed.startsWith('data:image/webp') || compressed.length > 140000) {
    // Final JPEG fallback if PNG is still oversized
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = width;
    fallbackCanvas.height = height;
    const fCtx = fallbackCanvas.getContext('2d');
    if (!fCtx) throw new Error('CANVAS_UNAVAILABLE');
    fCtx.fillStyle = '#ffffff';
    fCtx.fillRect(0, 0, width, height);
    fCtx.drawImage(img, 0, 0, width, height);
    compressed = fallbackCanvas.toDataURL('image/jpeg', 0.78);
    if (compressed.length > 140000) {
      compressed = fallbackCanvas.toDataURL('image/jpeg', 0.56);
    }
  }

  if (compressed.length > 145000) {
    throw new Error('FILE_TOO_LARGE');
  }

  return compressed;
}
