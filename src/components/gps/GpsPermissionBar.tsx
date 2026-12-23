import { useState, type FC } from 'react';
import {
  LocateFixed,
  MapPin,
  Navigation,
  PowerOff,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { useGps } from '../../contexts/GpsContext';
import { useTranslation, useTranslateError } from '../../i18n';
import { getLocalizedProvince } from '../../i18n/angolaTranslations';

interface GpsPermissionBarProps {
  defaultProvinceId?: string;
}

export const GpsPermissionBar: FC<GpsPermissionBarProps> = ({ defaultProvinceId = 'benguela' }) => {
  const { t, language } = useTranslation();
  const translateError = useTranslateError();
  const {
    isOnline,
    forceLowBandwidthMode,
    setForceLowBandwidthMode,
    gpsSharingActive,
    touristLocation,
    liveGpsError,
    requestLiveGps,
    disableGpsSharing,
    setManualZone,
  } = useGps();

  const [manualOpen, setManualOpen] = useState(false);
  const [selectedProvId, setSelectedProvId] = useState(
    touristLocation?.provinceId || defaultProvinceId
  );
  const [zoneText, setZoneText] = useState('');
  const [requesting, setRequesting] = useState(false);

  const handleEnableGps = async () => {
    setRequesting(true);
    const ok = await requestLiveGps();
    setRequesting(false);
    if (!ok) {
      setManualOpen(true);
    } else {
      setManualOpen(false);
    }
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    setManualZone(selectedProvId, zoneText);
    setManualOpen(false);
  };

  const locationHeading = touristLocation
    ? touristLocation.source === 'gps'
      ? `${t.gps.youAreHereGpsPrefix}${touristLocation.accuracyMeters} m)`
      : touristLocation.label === 'MANUAL_ZONE_DEFAULT'
        ? t.gps.manualZoneLabel
        : touristLocation.label
    : t.gps.permissionPromptTitle;

  return (
    <div
      data-testid="gps-permission-bar"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              gpsSharingActive
                ? 'bg-blue-50 text-blue-600 border border-blue-200'
                : 'bg-slate-100 text-[#0B2545]'
            }`}
          >
            {gpsSharingActive ? (
              <LocateFixed className="w-5 h-5" />
            ) : (
              <MapPin className="w-5 h-5 text-[#EA580C]" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-bold text-[#0B2545]">{locationHeading}</h4>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                  isOnline && !forceLowBandwidthMode
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {isOnline && !forceLowBandwidthMode ? (
                  <>
                    <Wifi className="w-3 h-3" /> {t.gps.onlineBadge}
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3" />{' '}
                    {isOnline ? t.gps.weakModeBadge : t.gps.offlineBadge}
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              {touristLocation
                ? `${t.gps.activeCoordsPrefix} ${touristLocation.latitude.toFixed(4)}, ${touristLocation.longitude.toFixed(4)}`
                : t.gps.permissionHint}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!gpsSharingActive ? (
            <button
              type="button"
              onClick={handleEnableGps}
              disabled={requesting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 text-xs font-bold transition shadow-sm disabled:opacity-60 cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" />
              {requesting ? t.gps.locatingBtn : t.gps.yesUseGpsBtn}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void disableGpsSharing()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-semibold transition cursor-pointer"
            >
              <PowerOff className="w-3.5 h-3.5 text-rose-500" />
              {t.gps.turnOffGpsBtn}
            </button>
          )}

          <button
            type="button"
            onClick={() => setManualOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0B2545] px-3 py-2 text-xs font-semibold transition cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
            {t.gps.noChooseZoneBtn}
          </button>

          <button
            type="button"
            onClick={() => setForceLowBandwidthMode(!forceLowBandwidthMode)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition cursor-pointer ${
              forceLowBandwidthMode
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
            title={t.gps.weakModeBtnTitle}
          >
            <WifiOff className="w-3.5 h-3.5" />
            {forceLowBandwidthMode ? t.gps.weakModeActiveLabel : t.gps.lightModeLabel}
          </button>
        </div>
      </div>

      {liveGpsError && (
        <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {translateError(liveGpsError)}
        </div>
      )}

      {manualOpen && (
        <form
          onSubmit={handleSaveManual}
          className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end"
        >
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t.gps.provinceFieldLabel}
            </label>
            <select
              value={selectedProvId}
              onChange={(e) => setSelectedProvId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-[#0B2545]"
            >
              {ANGOLA_PROVINCES.map((p) => {
                const locP = getLocalizedProvince(p, language);
                return (
                  <option key={p.id} value={p.id}>
                    {locP.name} ({locP.capital})
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t.gps.zoneFieldLabel}
            </label>
            <input
              type="text"
              value={zoneText}
              onChange={(e) => setZoneText(e.target.value)}
              placeholder={t.gps.zonePlaceholder}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#0B2545] hover:bg-[#133A6A] text-white px-4 py-2 text-xs font-bold transition cursor-pointer"
          >
            {t.gps.confirmManualZoneBtn}
          </button>
        </form>
      )}
    </div>
  );
};
