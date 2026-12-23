import React, { useState } from 'react';
import { VerifiedEntity } from '../../types';
import {
  MapPin,
  ShieldCheck,
  ExternalLink,
  X,
  Car,
  Footprints,
  Navigation,
  AlertTriangle,
  HardDrive,
} from 'lucide-react';
import { useGps } from '../../contexts/GpsContext';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import {
  formatDistanceLabel,
  formatEtaLabel,
  isValidAngolaCoordinates,
} from '../../lib/geocoding';
import { NhimyGoogleMap, type ComputedRouteResult } from '../gps/NhimyGoogleMap';
import { GpsPermissionBar } from '../gps/GpsPermissionBar';
import { OfflinePacksManager } from '../gps/OfflinePacksManager';
import { useTranslation } from '../../i18n';

interface GpsModalProps {
  isOpen: boolean;
  onClose: () => void;
  entity?: VerifiedEntity | null;
}

export const GpsModal: React.FC<GpsModalProps> = ({ isOpen, onClose, entity }) => {
  const { t } = useTranslation();
  const {
    touristLocation,
    isOnline,
    forceLowBandwidthMode,
    publicMapEntities,
    getDistanceFromTourist,
  } = useGps();

  const [travelMode, setTravelMode] = useState<'DRIVING' | 'WALKING'>('DRIVING');
  const [computedRoute, setComputedRoute] = useState<ComputedRouteResult | null>(null);
  const [showOfflinePacks, setShowOfflinePacks] = useState(false);

  if (!isOpen) return null;

  const hasValidTarget = Boolean(
    entity && isValidAngolaCoordinates(entity.latitude, entity.longitude)
  );

  const matchedProvince = entity
    ? ANGOLA_PROVINCES.find(
        (p) =>
          p.id === entity.province.toLowerCase() ||
          p.name.toLowerCase() === entity.province.toLowerCase()
      )
    : undefined;
  const focusProvinceId =
    matchedProvince?.id || touristLocation?.provinceId || 'benguela';

  const baselineDist =
    hasValidTarget && entity
      ? getDistanceFromTourist(entity.latitude, entity.longitude, travelMode)
      : null;

  const displayDistanceKm = computedRoute?.distanceKm ?? baselineDist?.km ?? null;
  const displayEtaMinutes = computedRoute?.durationMinutes ?? baselineDist?.etaMinutes ?? null;

  const mapCenter =
    hasValidTarget && entity
      ? { lat: entity.latitude, lng: entity.longitude }
      : touristLocation
        ? { lat: touristLocation.latitude, lng: touristLocation.longitude }
        : {
            lat: matchedProvince?.centerCoordinates.latitude ?? -8.8383,
            lng: matchedProvince?.centerCoordinates.longitude ?? 13.2344,
          };

  const markers =
    hasValidTarget && entity
      ? [
          {
            id: entity.id,
            name: entity.name,
            category: entity.category,
            municipality: entity.municipality,
            referencePoint: entity.referencePoint,
            latitude: entity.latitude,
            longitude: entity.longitude,
            verifiedBadge: entity.verifiedBadge,
          },
        ]
      : publicMapEntities
          .filter((m) => m.isFirestoreBacked)
          .map((m) => ({
            id: m.id,
            name: m.name,
            category: m.category,
            municipality: m.municipality,
            referencePoint: m.referencePoint,
            latitude: m.latitude,
            longitude: m.longitude,
            verifiedBadge: m.verifiedBadge,
          }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-3xl w-full p-5 sm:p-7 shadow-2xl border border-slate-100 relative my-6 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label={t.common.close}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4 pr-10">
          <div className="w-11 h-11 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center shrink-0">
            <Navigation className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#0B2545]">
              {entity ? `${t.gps.gpsRouteDirectionsPrefix} ${entity.name}` : t.gps.mapsRoutesTitle}
            </h3>
            <p className="text-xs text-slate-500">
              {entity
                ? `${entity.municipality || ''} · ${entity.referencePoint || t.gps.verifiedCoordsBadge}`
                : t.gps.liveLocationActive}
            </p>
          </div>
        </div>

        {/* Location Permission & Manual Fallback Bar */}
        <div className="mb-4">
          <GpsPermissionBar defaultProvinceId={focusProvinceId} />
        </div>

        {/* Target Invalid GPS Gate */}
        {entity && !hasValidTarget ? (
          <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-3 mb-5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block text-sm mb-1">{t.gps.pendingLocationBadge}</strong>
              <p>{t.gps.pendingLocationEntityNotice}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 mb-5">
            {/* Travel Mode + Live Route Telemetry */}
            {hasValidTarget && entity && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTravelMode('DRIVING')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      travelMode === 'DRIVING'
                        ? 'bg-[#0B2545] text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Car className="w-3.5 h-3.5 text-[#EA580C]" />
                    {t.gps.byCar}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTravelMode('WALKING')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      travelMode === 'WALKING'
                        ? 'bg-[#0B2545] text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Footprints className="w-3.5 h-3.5 text-[#EA580C]" />
                    {t.gps.onFoot}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {displayDistanceKm !== null && displayEtaMinutes !== null ? (
                    <>
                      <span className="font-extrabold text-[#0B2545] tabular-nums">
                        {formatDistanceLabel(displayDistanceKm)} ·{' '}
                        {formatEtaLabel(displayEtaMinutes)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          computedRoute?.source === 'google_routes'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {computedRoute?.source === 'google_routes'
                          ? t.gps.googleMapsRouteLabel
                          : t.gps.offlineHaversineLabel}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-500">
                      {t.gps.enableGpsHint}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Interactive Google Map / Automatic Offline Vector Fallback */}
            <NhimyGoogleMap
              center={mapCenter}
              zoom={hasValidTarget ? 13 : 6}
              heightStyle="300px"
              markers={markers}
              selectedMarkerId={entity?.id}
              touristLocation={
                touristLocation
                  ? {
                      latitude: touristLocation.latitude,
                      longitude: touristLocation.longitude,
                      label: touristLocation.label,
                      source: touristLocation.source,
                    }
                  : null
              }
              routeOrigin={
                hasValidTarget && touristLocation
                  ? { lat: touristLocation.latitude, lng: touristLocation.longitude }
                  : null
              }
              routeDestination={
                hasValidTarget && entity
                  ? { lat: entity.latitude, lng: entity.longitude }
                  : null
              }
              travelMode={travelMode}
              onRouteComputed={setComputedRoute}
              provinceName={matchedProvince?.name}
            />

            {/* Step-by-step route instructions preview when available */}
            {computedRoute?.steps && computedRoute.steps.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <span className="text-[11px] font-bold text-[#0B2545] uppercase tracking-wide block">
                  {t.gps.stepByStepTitle}
                </span>
                <ol className="space-y-1 text-xs text-slate-700 list-decimal list-inside">
                  {computedRoute.steps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {/* Door coordinates box when viewing specific entity */}
            {hasValidTarget && entity && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    {t.gps.exactCoordsTitle}
                  </span>
                  <span className="font-mono text-slate-700">
                    {entity.latitude.toFixed(5)}°, {entity.longitude.toFixed(5)}°
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-orange-50/60 border border-orange-200/70 text-slate-800 truncate">
                  <MapPin className="w-3.5 h-3.5 text-[#EA580C] inline mr-1" />
                  {entity.referencePoint}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Offline Packs Quick Drawer */}
        <div className="mb-5">
          <button
            type="button"
            onClick={() => setShowOfflinePacks((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2545] hover:text-[#EA580C] transition cursor-pointer"
          >
            <HardDrive className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>
              {showOfflinePacks
                ? `${t.common.close}: ${t.offlinePacks.title}`
                : t.gps.saveOfflinePackBtn}
            </span>
          </button>
          {showOfflinePacks && (
            <div className="mt-3">
              <OfflinePacksManager focusProvinceId={focusProvinceId} />
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="flex flex-wrap gap-3">
          {hasValidTarget && entity && isOnline && !forceLowBandwidthMode && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${entity.latitude},${entity.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[180px] py-3 px-4 bg-orange-50 hover:bg-orange-100 text-[#EA580C] text-xs font-bold rounded-xl transition-colors text-center flex items-center justify-center gap-1.5"
            >
              <span>{t.gps.openInGoogleMapsBtn}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <button
            onClick={onClose}
            className="flex-1 min-w-[140px] py-3 bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            {t.common.close}
          </button>
        </div>
      </div>
    </div>
  );
};
