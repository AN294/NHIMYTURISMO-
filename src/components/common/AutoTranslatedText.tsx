import React, { useEffect, useState } from 'react';
import { Languages } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { translateChatMessage } from '../../lib/translation';
import { ChatTranslationsMap, Language } from '../../types';

// Session-level cache so each distinct entity-entered text is translated at most once
const translationCache = new Map<string, ChatTranslationsMap>();
const inflightRequests = new Map<string, Promise<ChatTranslationsMap | null>>();

// Small concurrency limiter so pages with several catalog entries never flood /api/translate
const MAX_CONCURRENT = 3;
let activeCount = 0;
const waitingQueue: Array<() => void> = [];

async function runWithQueue<T>(task: () => Promise<T>): Promise<T> {
  if (activeCount >= MAX_CONCURRENT) {
    await new Promise<void>((resolve) => waitingQueue.push(resolve));
  }
  activeCount += 1;
  try {
    return await task();
  } finally {
    activeCount -= 1;
    const next = waitingQueue.shift();
    if (next) next();
  }
}

function getCacheKey(text: string): string {
  return text.trim();
}

async function fetchOrGetTranslation(
  text: string,
  sourceHint: Language
): Promise<ChatTranslationsMap | null> {
  const key = getCacheKey(text);
  if (!key || key.length < 3) return null;

  const cached = translationCache.get(key);
  if (cached) return cached;

  const existingPromise = inflightRequests.get(key);
  if (existingPromise) return existingPromise;

  const promise = runWithQueue(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return null;
    }
    const res = await translateChatMessage(key, sourceHint);
    if (res.ok) {
      translationCache.set(key, res.translations);
      return res.translations;
    }
    return null;
  }).finally(() => {
    inflightRequests.delete(key);
  });

  inflightRequests.set(key, promise);
  return promise;
}

interface AutoTranslatedTextProps {
  text?: string | null;
  sourceLangHint?: Language;
  className?: string;
  as?: 'span' | 'p' | 'div';
  showOriginalToggle?: boolean;
  /** Disable automatic background translation and instead show only an optional 1-click button */
  manualOnly?: boolean;
}

/**
 * Safely renders entity-entered free-text fields (dish names, service descriptions,
 * amenities, rules, reviews, notes) without breaking layouts across PT/EN/FR.
 * Uses the real cached /api/translate service when the active UI language differs
 * from the source hint and cleanly falls back to original text if offline or uncached.
 */
export const AutoTranslatedText: React.FC<AutoTranslatedTextProps> = ({
  text,
  sourceLangHint = 'pt',
  className = '',
  as: Tag = 'span',
  showOriginalToggle = false,
  manualOnly = false,
}) => {
  const { language, t } = useTranslation();
  const cleanText = (text || '').trim();
  const [translatedMap, setTranslatedMap] = useState<ChatTranslationsMap | null>(() =>
    cleanText ? translationCache.get(cleanText) || null : null
  );
  const [showOriginal, setShowOriginal] = useState(false);
  const [translating, setTranslating] = useState(false);

  useEffect(() => {
    setShowOriginal(false);
    if (!cleanText) {
      setTranslatedMap(null);
      return;
    }

    const cached = translationCache.get(cleanText);
    if (cached) {
      setTranslatedMap(cached);
      return;
    }

    if (manualOnly || language === sourceLangHint) {
      return;
    }

    let cancelled = false;
    fetchOrGetTranslation(cleanText, sourceLangHint).then((res) => {
      if (!cancelled && res) {
        setTranslatedMap(res);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [cleanText, language, sourceLangHint, manualOnly]);

  if (!cleanText) return null;

  const translatedValue = translatedMap?.[language]?.trim();
  const hasDifferentTranslation =
    Boolean(translatedValue) && translatedValue !== cleanText && !showOriginal;

  const displayedText = hasDifferentTranslation ? translatedValue! : cleanText;

  const handleManualTranslate = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (translatedMap) {
      setShowOriginal((prev) => !prev);
      return;
    }
    setTranslating(true);
    const res = await fetchOrGetTranslation(cleanText, sourceLangHint);
    setTranslating(false);
    if (res) {
      setTranslatedMap(res);
      setShowOriginal(false);
    }
  };

  return (
    <Tag className={`min-w-0 break-words ${className}`}>
      {displayedText}
      {(showOriginalToggle || (manualOnly && language !== sourceLangHint)) &&
        (hasDifferentTranslation || showOriginal || manualOnly) && (
          <button
            type="button"
            onClick={handleManualTranslate}
            disabled={translating}
            className="ml-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-semibold align-middle transition-colors cursor-pointer"
          >
            <Languages className="w-2.5 h-2.5" />
            {translating
              ? t.common.translatingShort
              : showOriginal || (!translatedMap && manualOnly)
                ? t.chat.translatedToggle
                : t.chat.originalToggle}
          </button>
        )}
    </Tag>
  );
};
