import { useMemo, useState, type FC } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  HardDrive,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { useGps } from '../../contexts/GpsContext';
import { useTranslation } from '../../i18n';
import { getLocalizedProvince } from '../../i18n/angolaTranslations';

interface OfflinePacksManagerProps {
  focusProvinceId?: string;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export const OfflinePacksManager: FC<OfflinePacksManagerProps> = ({ focusProvinceId }) => {
  const { t, language } = useTranslation();
  const {
    isOnline,
    offlinePacks,
    downloadingPackId,
    downloadProvincePack,
    removeProvincePack,
  } = useGps();

  const [searchQuery, setSearchQuery] = useState('');
  const [packError, setPackError] = useState<{
    provinceId: string;
    provinceName: string;
    message: string;
    forceNetworkSync: boolean;
  } | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const mapPackError = (err: unknown): string => {
    const code = err instanceof Error ? err.message : '';
    if (code === 'OFFLINE_NETWORK_UNAVAILABLE') return t.offlinePacks.networkErrorOffline;
    if (code === 'OFFLINE_NETWORK_TIMEOUT') return t.offlinePacks.networkErrorTimeout;
    if (code === 'OFFLINE_STORAGE_QUOTA') return t.offlinePacks.storageQuotaError;
    return t.offlinePacks.genericPackError;
  };

  const handleSaveOrUpdate = async (
    provinceId: string,
    provinceName: string,
    forceNetworkSync: boolean
  ) => {
    setPackError(null);
    setSavedToast(null);
    try {
      const saved = await downloadProvincePack(provinceId, { forceNetworkSync });
      setSavedToast(`${t.offlinePacks.savedPackFeedback} ${saved.provinceName}`);
    } catch (err) {
      setPackError({
        provinceId,
        provinceName,
        message: mapPackError(err),
        forceNetworkSync,
      });
    }
  };

  const handleRemove = async (provinceId: string, provinceName: string) => {
    setPackError(null);
    setSavedToast(null);
    try {
      await removeProvincePack(provinceId);
    } catch (err) {
      setPackError({
        provinceId,
        provinceName,
        message: mapPackError(err),
        forceNetworkSync: false,
      });
    }
  };

  const baseProvinces = useMemo(
    () =>
      focusProvinceId
        ? ANGOLA_PROVINCES.filter((p) => p.id === focusProvinceId)
        : ANGOLA_PROVINCES,
    [focusProvinceId]
  );

  const provincesToShow = useMemo(() => {
    if (focusProvinceId) return baseProvinces;
    const normalizedQuery = normalizeSearchText(searchQuery);
    if (!normalizedQuery) return baseProvinces;

    return baseProvinces.filter((prov) => {
      const locProv = getLocalizedProvince(prov, language);
      const haystack = normalizeSearchText(
        `${locProv.name} ${prov.name} ${locProv.capital} ${prov.capital} ${locProv.region}`
      );
      return haystack.includes(normalizedQuery);
    });
  }, [baseProvinces, focusProvinceId, language, searchQuery]);

  return (
    <div
      data-testid="offline-packs-manager"
      className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-[#0B2545]" />
          <h4 className="text-sm font-bold text-[#0B2545]">
            {t.offlinePacks.title}
          </h4>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
          {!focusProvinceId && (
            <span className="tabular-nums">
              {provincesToShow.length}/{baseProvinces.length} {t.offlinePacks.showingProvincesSuffix}
            </span>
          )}
          <span className="tabular-nums">
            · {offlinePacks.length} {t.offlinePacks.savedCountSuffix}
          </span>
        </div>
      </div>

      <p className="text-xs text-slate-600">{t.offlinePacks.desc}</p>

      {!focusProvinceId && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.offlinePacks.searchPlaceholder}
              aria-label={t.offlinePacks.searchPlaceholder}
              data-testid="offline-packs-search-input"
              className="w-full pl-8 pr-9 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20 focus:border-[#0B2545]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t.offlinePacks.clearSearchBtn}
                title={t.offlinePacks.clearSearchBtn}
                data-testid="offline-packs-clear-search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-bold text-[#0B2545] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.offlinePacks.clearSearchBtn}
            </button>
          )}
        </div>
      )}

      {!isOnline && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900 flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>{t.offlinePacks.networkErrorOffline}</span>
        </div>
      )}

      {packError && (
        <div
          data-testid="offline-packs-error"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] text-rose-900 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
            <span className="font-semibold">
              {packError.provinceName}: {packError.message}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={downloadingPackId !== null}
              onClick={() =>
                void handleSaveOrUpdate(
                  packError.provinceId,
                  packError.provinceName,
                  packError.forceNetworkSync
                )
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{t.offlinePacks.retryBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => setPackError(null)}
              aria-label={t.common.close}
              className="p-1 rounded-md text-rose-600 hover:bg-rose-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {savedToast && !packError && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{savedToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedToast(null)}
            aria-label={t.common.close}
            className="p-0.5 rounded text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {provincesToShow.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center space-y-2">
          <p className="text-xs font-semibold text-slate-600">
            {t.offlinePacks.noProvincesFound}
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-[11px] font-bold cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>{t.offlinePacks.clearSearchBtn}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {provincesToShow.map((prov) => {
            const locProv = getLocalizedProvince(prov, language);
            const saved = offlinePacks.find((pk) => pk.provinceId === prov.id);
            const isLoading = downloadingPackId === prov.id;

            return (
              <div
                key={prov.id}
                data-testid={`offline-pack-card-${prov.id}`}
                className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-2 min-h-[60px]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0B2545] truncate">
                    {locProv.name}
                  </p>
                  {saved ? (
                    <p className="text-[10px] text-emerald-700 font-medium flex items-center gap-1 mt-0.5 truncate">
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {saved.entities.length} {t.offlinePacks.localsSuffix} ·{' '}
                        {Math.max(1, Math.round(saved.approxBytes / 1024))} KB
                      </span>
                    </p>
                  ) : (
                    <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                      {t.offlinePacks.capitalLabel} {locProv.capital}
                    </p>
                  )}
                </div>

                {saved ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleSaveOrUpdate(prov.id, locProv.name, true)}
                      disabled={isLoading || downloadingPackId !== null}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#0B2545] text-[10px] font-semibold disabled:opacity-50 cursor-pointer"
                      title={t.offlinePacks.updateBtn}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemove(prov.id, locProv.name)}
                      disabled={isLoading || downloadingPackId !== null}
                      className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 disabled:opacity-50 cursor-pointer"
                      title={t.offlinePacks.removeBtn}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleSaveOrUpdate(prov.id, locProv.name, false)}
                    disabled={isLoading || downloadingPackId !== null}
                    data-testid={`download-pack-${prov.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B2545] hover:bg-[#133A6A] text-white px-2.5 py-1.5 text-[11px] font-bold transition shrink-0 disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="w-3 h-3 text-[#EA580C]" />
                    {isLoading ? t.offlinePacks.savingBtn : t.offlinePacks.downloadBtn}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
