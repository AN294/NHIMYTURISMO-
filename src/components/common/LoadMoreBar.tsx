import type { FC } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { Language } from '../../types';

interface LoadMoreBarProps {
  loadedCount: number;
  totalCount?: number | null;
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
  itemLabel?: string;
  errorMessage?: string | null;
}

const COPY: Record<
  Language,
  {
    defaultItemLabel: string;
    showingOf: (loaded: number, total: number, label: string) => string;
    loaded: (count: number, label: string) => string;
    moreAvailable: string;
    endOfList: string;
    loading: string;
    loadMore: string;
  }
> = {
  pt: {
    defaultItemLabel: 'registos',
    showingOf: (loaded, total, label) => `A mostrar ${loaded} de ${total} ${label}`,
    loaded: (count, label) => `${count} ${label} carregados`,
    moreAvailable: ' · existem mais registos no servidor',
    endOfList: ' · fim da lista',
    loading: 'A carregar...',
    loadMore: 'Carregar mais',
  },
  en: {
    defaultItemLabel: 'records',
    showingOf: (loaded, total, label) => `Showing ${loaded} of ${total} ${label}`,
    loaded: (count, label) => `${count} ${label} loaded`,
    moreAvailable: ' · more records available on server',
    endOfList: ' · end of list',
    loading: 'Loading...',
    loadMore: 'Load more',
  },
  fr: {
    defaultItemLabel: 'enregistrements',
    showingOf: (loaded, total, label) => `Affichage de ${loaded} sur ${total} ${label}`,
    loaded: (count, label) => `${count} ${label} chargés`,
    moreAvailable: ' · autres enregistrements disponibles sur le serveur',
    endOfList: ' · fin de la liste',
    loading: 'Chargement...',
    loadMore: 'Charger plus',
  },
};

export const LoadMoreBar: FC<LoadMoreBarProps> = ({
  loadedCount,
  totalCount,
  hasMore,
  loading,
  onLoadMore,
  itemLabel,
  errorMessage,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];

  if (loadedCount === 0 && !hasMore && !loading) return null;

  const resolvedLabel = itemLabel ?? c.defaultItemLabel;
  const showTotal = typeof totalCount === 'number' && totalCount >= loadedCount;

  return (
    <div
      className="pt-3 mt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs min-h-[40px]"
      aria-live="polite"
    >
      <span className="text-slate-600 font-medium tabular-nums">
        {showTotal
          ? c.showingOf(loadedCount, totalCount, resolvedLabel)
          : c.loaded(loadedCount, resolvedLabel)}
        {hasMore ? c.moreAvailable : c.endOfList}
      </span>

      <div className="flex items-center gap-2">
        {errorMessage && (
          <span role="alert" className="text-[11px] font-semibold text-rose-700">
            {errorMessage}
          </span>
        )}
        {hasMore && (
          <button
            type="button"
            disabled={loading}
            aria-busy={loading}
            onClick={onLoadMore}
            className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B2545] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-1"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{loading ? c.loading : c.loadMore}</span>
          </button>
        )}
      </div>
    </div>
  );
};
