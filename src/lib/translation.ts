import { ChatTranslationsMap, Language } from '../types';

export type TranslateMessageResult =
  | {
      ok: true;
      detectedLang: Language;
      translations: ChatTranslationsMap;
    }
  | {
      ok: false;
      error: string;
      missingKey?: boolean;
      quotaExceeded?: boolean;
    };

const clientTranslateCache = new Map<string, { detectedLang: Language; translations: ChatTranslationsMap }>();
const clientInFlight = new Map<string, Promise<TranslateMessageResult>>();

export async function translateChatMessage(
  text: string,
  sourceLang: Language
): Promise<TranslateMessageResult> {
  const cleanText = text.trim();
  if (!cleanText) {
    return { ok: false, error: 'Mensagem vazia.' };
  }

  const cacheKey = `${sourceLang}:${cleanText}`;
  const cached = clientTranslateCache.get(cacheKey);
  if (cached) {
    return { ok: true, ...cached };
  }

  const existing = clientInFlight.get(cacheKey);
  if (existing) {
    return existing;
  }

  const reqPromise = (async (): Promise<TranslateMessageResult> => {
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          sourceLang,
        }),
      });

      const body = (await res.json().catch(() => ({}))) as {
        detectedLang?: string;
        translations?: Partial<ChatTranslationsMap>;
        error?: string;
        missingKey?: boolean;
        quotaExceeded?: boolean;
      };

      if (!res.ok || !body.translations) {
        return {
          ok: false,
          error: body.error || `Erro HTTP ${res.status} ao traduzir.`,
          missingKey: Boolean(body.missingKey),
          quotaExceeded: Boolean(body.quotaExceeded),
        };
      }

      const detectedLang: Language =
        body.detectedLang === 'en' || body.detectedLang === 'fr' ? body.detectedLang : 'pt';

      const resultPayload = {
        detectedLang,
        translations: {
          pt: String(body.translations.pt || cleanText).trim(),
          en: String(body.translations.en || cleanText).trim(),
          fr: String(body.translations.fr || cleanText).trim(),
        },
      };

      if (clientTranslateCache.size >= 400) {
        const oldestKey = clientTranslateCache.keys().next().value;
        if (oldestKey) clientTranslateCache.delete(oldestKey);
      }
      clientTranslateCache.set(cacheKey, resultPayload);

      return {
        ok: true,
        ...resultPayload,
      };
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : 'Sem ligação ao serviço de tradução automática.',
      };
    } finally {
      clientInFlight.delete(cacheKey);
    }
  })();

  clientInFlight.set(cacheKey, reqPromise);
  return reqPromise;
}
