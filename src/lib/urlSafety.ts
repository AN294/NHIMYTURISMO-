/**
 * Strict URL & data-URL validators to neutralize unsafe link/attachment schemes.
 */

const SAFE_ATTACHMENT_DATA_URL_REGEX =
  /^data:(image\/(jpeg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/i;

export function sanitizeExternalHttpUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeAttachmentDataUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!SAFE_ATTACHMENT_DATA_URL_REGEX.test(trimmed)) {
    return null;
  }
  return trimmed;
}
