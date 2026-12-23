import { useEffect, useMemo, useRef, useState, type FC } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Clock,
  Compass,
  Fuel,
  MapPin,
  Navigation,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useGps } from '../../contexts/GpsContext';
import {
  bearingToCardinal,
  calculateDistanceKm,
  computeBearingDegrees,
  estimateTravelMinutes,
  formatDistanceLabel,
  formatEtaLabel,
  isValidAngolaCoordinates,
} from '../../lib/geocoding';
import { getFuelTypeLabel } from '../../lib/transportHelpers';
import { CategorySlug, TransportServiceType } from '../../types';
import { useTranslation } from '../../i18n';

export interface NhimyMapPin {
  id: string;
  name: string;
  category?: CategorySlug;
  referencePoint?: string;
  municipality?: string;
  latitude: number;
  longitude: number;
  verifiedBadge?: boolean;
  isServicePoint?: boolean;
  transportServiceType?: TransportServiceType;
  fuelTypesAvailable?: string[];
  fuelOpen24h?: boolean;
  heatBubble?: {
    value: number;
    max: number;
    color: string;
    label?: string;
    isSelected?: boolean;
  };
}

export interface ComputedRouteResult {
  distanceKm: number;
  durationMinutes: number;
  source: 'google_routes' | 'haversine_fallback';
  steps?: string[];
}

interface NhimyGoogleMapProps {
  center: { lat: number; lng: number };
  zoom?: number;
  heightStyle?: string;
  markers?: NhimyMapPin[];
  selectedMarkerId?: string | null;
  onSelectMarker?: (id: string) => void;
  touristLocation?: {
    latitude: number;
    longitude: number;
    label: string;
    source: 'gps' | 'manual';
  } | null;
  routeOrigin?: { lat: number; lng: number } | null;
  routeDestination?: { lat: number; lng: number } | null;
  travelMode?: 'DRIVING' | 'WALKING';
  onRouteComputed?: (info: ComputedRouteResult) => void;
  draggablePin?: {
    lat: number;
    lng: number;
    label?: string;
    onChange: (lat: number, lng: number) => void;
  } | null;
  provinceName?: string;
  highlights?: string[];
}

interface PolylineHandle {
  setMap: (map: unknown | null) => void;
  setOptions: (opts: Record<string, unknown>) => void;
}

interface LatLngBoundsHandle {
  south?: number;
  west?: number;
  north?: number;
  east?: number;
}

function RoutePolylineLayer({
  origin,
  destination,
  travelMode,
  onRouteComputed,
}: {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  travelMode: 'DRIVING' | 'WALKING';
  onRouteComputed?: (info: ComputedRouteResult) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<PolylineHandle[]>([]);

  useEffect(() => {
    if (!map || !routesLib) return;

    // Fallback baseline always ready if route cannot be computed or quota exceeded
    const straightKm = calculateDistanceKm(
      origin.lat,
      origin.lng,
      destination.lat,
      destination.lng
    );
    const estMin = estimateTravelMinutes(straightKm, travelMode);

    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    let cancelled = false;

    const RouteClass = routesLib.Route as unknown as {
      computeRoutes: (req: Record<string, unknown>) => Promise<{
        routes?: Array<{
          distanceMeters?: number;
          durationMillis?: number;
          viewport?: LatLngBoundsHandle;
          legs?: Array<{
            steps?: Array<{
              navigationInstruction?: { instructions?: string };
            }>;
          }>;
          createPolylines?: () => PolylineHandle[];
        }>;
      }>;
    };

    const sdkMode =
      routesLib.TravelMode?.[travelMode] || travelMode;

    RouteClass.computeRoutes({
      origin,
      destination,
      travelMode: sdkMode,
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
    })
      .then(({ routes }) => {
        if (cancelled) return;
        const primaryRoute = routes?.[0];
        if (!primaryRoute) {
          onRouteComputed?.({
            distanceKm: straightKm,
            durationMinutes: estMin,
            source: 'haversine_fallback',
          });
          return;
        }

        if (typeof primaryRoute.createPolylines === 'function') {
          const lines = primaryRoute.createPolylines();
          lines.forEach((line) => {
            line.setOptions({
              strokeColor: '#EA580C',
              strokeWeight: 5,
              strokeOpacity: 0.92,
            });
            line.setMap(map);
          });
          polylinesRef.current = lines;
        }

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        const distanceKm =
          typeof primaryRoute.distanceMeters === 'number'
            ? primaryRoute.distanceMeters / 1000
            : straightKm;
        const durationMinutes =
          typeof primaryRoute.durationMillis === 'number'
            ? Math.max(1, Math.round(primaryRoute.durationMillis / 60000))
            : estMin;

        const steps: string[] = [];
        for (const leg of primaryRoute.legs || []) {
          for (const step of leg.steps || []) {
            const inst = step.navigationInstruction?.instructions;
            if (inst) steps.push(inst);
          }
        }

        onRouteComputed?.({
          distanceKm,
          durationMinutes,
          source: 'google_routes',
          steps: steps.slice(0, 6),
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.toLowerCase().includes('quota')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteComputed?.({
          distanceKm: straightKm,
          durationMinutes: estMin,
          source: 'haversine_fallback',
        });
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, routesLib, origin.lat, origin.lng, destination.lat, destination.lng, travelMode]);

  return null;
}

const OfflineVectorMap: FC<NhimyGoogleMapProps & { reasonLabel: string }> = ({
  center,
  heightStyle = '320px',
  markers = [],
  selectedMarkerId,
  onSelectMarker,
  touristLocation,
  routeOrigin,
  routeDestination,
  travelMode = 'DRIVING',
  onRouteComputed,
  draggablePin,
  provinceName,
  reasonLabel,
}) => {
  const { t } = useTranslation();
  const validMarkers = useMemo(
    () => markers.filter((m) => isValidAngolaCoordinates(m.latitude, m.longitude)),
    [markers]
  );

  // Compute offline vector fallback route metrics cleanly
  useEffect(() => {
    if (routeOrigin && routeDestination) {
      const km = calculateDistanceKm(
        routeOrigin.lat,
        routeOrigin.lng,
        routeDestination.lat,
        routeDestination.lng
      );
      onRouteComputed?.({
        distanceKm: km,
        durationMinutes: estimateTravelMinutes(km, travelMode),
        source: 'haversine_fallback',
      });
    }
  }, [
    routeOrigin?.lat,
    routeOrigin?.lng,
    routeDestination?.lat,
    routeDestination?.lng,
    travelMode,
  ]);

  const bounds = useMemo(() => {
    const lats = [center.lat];
    const lngs = [center.lng];

    for (const m of validMarkers) {
      lats.push(m.latitude);
      lngs.push(m.longitude);
    }
    if (touristLocation && isValidAngolaCoordinates(touristLocation.latitude, touristLocation.longitude)) {
      lats.push(touristLocation.latitude);
      lngs.push(touristLocation.longitude);
    }
    if (routeOrigin) {
      lats.push(routeOrigin.lat);
      lngs.push(routeOrigin.lng);
    }
    if (routeDestination) {
      lats.push(routeDestination.lat);
      lngs.push(routeDestination.lng);
    }
    if (draggablePin && isValidAngolaCoordinates(draggablePin.lat, draggablePin.lng)) {
      lats.push(draggablePin.lat);
      lngs.push(draggablePin.lng);
    }

    const minLatRaw = Math.min(...lats);
    const maxLatRaw = Math.max(...lats);
    const minLngRaw = Math.min(...lngs);
    const maxLngRaw = Math.max(...lngs);

    const spanLat = Math.max(0.06, (maxLatRaw - minLatRaw) * 1.45);
    const spanLng = Math.max(0.08, (maxLngRaw - minLngRaw) * 1.45);
    const midLat = (minLatRaw + maxLatRaw) / 2;
    const midLng = (minLngRaw + maxLngRaw) / 2;

    return {
      minLat: midLat - spanLat / 2,
      maxLat: midLat + spanLat / 2,
      minLng: midLng - spanLng / 2,
      maxLng: midLng + spanLng / 2,
    };
  }, [center, validMarkers, touristLocation, routeOrigin, routeDestination, draggablePin]);

  const project = (lat: number, lng: number) => {
    const xPct = ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 84 + 8;
    const yPct = (1 - (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * 78 + 11;
    return {
      x: Math.max(4, Math.min(96, xPct)),
      y: Math.max(6, Math.min(94, yPct)),
    };
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!draggablePin) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    const normX = Math.max(0, Math.min(1, (relX - 0.08) / 0.84));
    const normY = Math.max(0, Math.min(1, (relY - 0.11) / 0.78));
    const lng = bounds.minLng + normX * (bounds.maxLng - bounds.minLng);
    const lat = bounds.maxLat - normY * (bounds.maxLat - bounds.minLat);
    draggablePin.onChange(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
  };

  const routeInfo =
    routeOrigin && routeDestination
      ? {
          km: calculateDistanceKm(
            routeOrigin.lat,
            routeOrigin.lng,
            routeDestination.lat,
            routeDestination.lng
          ),
          bearing: computeBearingDegrees(
            routeOrigin.lat,
            routeOrigin.lng,
            routeDestination.lat,
            routeDestination.lng
          ),
          p1: project(routeOrigin.lat, routeOrigin.lng),
          p2: project(routeDestination.lat, routeDestination.lng),
        }
      : null;

  const touristPt =
    touristLocation && isValidAngolaCoordinates(touristLocation.latitude, touristLocation.longitude)
      ? project(touristLocation.latitude, touristLocation.longitude)
      : null;

  const dragPt =
    draggablePin && isValidAngolaCoordinates(draggablePin.lat, draggablePin.lng)
      ? project(draggablePin.lat, draggablePin.lng)
      : null;

  return (
    <div
      data-testid="nhimy-offline-map"
      style={{ width: '100%', height: heightStyle }}
      className="relative rounded-2xl overflow-hidden border border-slate-200 bg-[#0B2545] text-white select-none"
    >
      {/* Top status bar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 bg-slate-900/85 backdrop-blur-xs border border-white/15 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-amber-300">
          <WifiOff className="w-3.5 h-3.5" />
          {reasonLabel}
        </span>
        {provinceName && (
          <span className="inline-flex items-center gap-1 bg-white/10 backdrop-blur-xs px-2.5 py-1 rounded-lg text-[11px] font-bold text-white">
            <Compass className="w-3.5 h-3.5 text-[#EA580C]" />
            {provinceName}
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        onClick={handleSvgClick}
        className={`w-full h-full ${draggablePin ? 'cursor-crosshair' : ''}`}
      >
        <defs>
          <radialGradient id="nhimyGridBg" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#163F73" />
            <stop offset="100%" stopColor="#081C35" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="100" height="100" fill="url(#nhimyGridBg)" />

        {/* Coordinate grid lines */}
        {[20, 40, 60, 80].map((v) => (
          <g key={v}>
            <line x1={v} y1="0" x2={v} y2="100" stroke="rgba(255,255,255,0.08)" strokeWidth="0.3" />
            <line x1="0" y1={v} x2="100" y2={v} stroke="rgba(255,255,255,0.08)" strokeWidth="0.3" />
          </g>
        ))}

        {/* Geodesic route vector when routing */}
        {routeInfo && (
          <g>
            <line
              x1={routeInfo.p1.x}
              y1={routeInfo.p1.y}
              x2={routeInfo.p2.x}
              y2={routeInfo.p2.y}
              stroke="#EA580C"
              strokeWidth="1.2"
              strokeDasharray="2.5 1.8"
            />
            <circle cx={routeInfo.p1.x} cy={routeInfo.p1.y} r="1.4" fill="#3B82F6" />
            <circle cx={routeInfo.p2.x} cy={routeInfo.p2.y} r="1.6" fill="#EA580C" />
          </g>
        )}

        {/* Entity pins / Heatmap bubbles */}
        {validMarkers.map((m) => {
          const pt = project(m.latitude, m.longitude);
          const isSelected = selectedMarkerId === m.id;
          if (m.heatBubble) {
            const ratio =
              m.heatBubble.max > 0 ? Math.max(0, Math.min(1, m.heatBubble.value / m.heatBubble.max)) : 0;
            const haloRadius = m.heatBubble.value > 0 ? 2.8 + ratio * 5.2 : 1.7;
            const coreRadius = m.heatBubble.value > 0 ? 1.8 + ratio * 1.4 : 1.25;
            return (
              <g
                key={m.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectMarker?.(m.id);
                }}
                className="cursor-pointer"
              >
                {m.heatBubble.value > 0 && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={haloRadius}
                    fill={m.heatBubble.color}
                    fillOpacity={0.22 + ratio * 0.25}
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected || m.heatBubble.isSelected ? coreRadius + 0.6 : coreRadius}
                  fill={m.heatBubble.value > 0 ? m.heatBubble.color : '#475569'}
                  stroke={isSelected || m.heatBubble.isSelected ? '#FFFFFF' : '#CBD5E1'}
                  strokeWidth={isSelected || m.heatBubble.isSelected ? '0.9' : '0.45'}
                />
              </g>
            );
          }
          return (
            <g
              key={m.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectMarker?.(m.id);
              }}
              className="cursor-pointer"
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isSelected ? 3.2 : 2.3}
                fill={
                  m.isServicePoint
                    ? '#0D9488'
                    : m.transportServiceType === 'combustivel'
                      ? '#0F766E'
                      : m.verifiedBadge
                        ? '#EA580C'
                        : '#F59E0B'
                }
                stroke="#FFFFFF"
                strokeWidth="0.7"
              />
            </g>
          );
        })}

        {/* Editable pin for Forma B / Admin */}
        {dragPt && (
          <g>
            <circle cx={dragPt.x} cy={dragPt.y} r="3.4" fill="rgba(234,88,12,0.3)" />
            <circle cx={dragPt.x} cy={dragPt.y} r="2.1" fill="#EA580C" stroke="#FFFFFF" strokeWidth="0.7" />
          </g>
        )}

        {/* Tourist GPS Blue Dot */}
        {touristPt && (
          <g data-testid="offline-tourist-blue-dot">
            <circle cx={touristPt.x} cy={touristPt.y} r="4.2" fill="rgba(59,130,246,0.28)" />
            <circle cx={touristPt.x} cy={touristPt.y} r="2.1" fill="#2563EB" stroke="#FFFFFF" strokeWidth="0.8" />
          </g>
        )}
      </svg>

      {/* Readable entity / heat labels overlay */}
      <div className="pointer-events-none absolute inset-0">
        {validMarkers
          .filter((m) => !m.heatBubble || m.heatBubble.value > 0 || m.heatBubble.isSelected)
          .slice(0, validMarkers.some((m) => Boolean(m.heatBubble)) ? 21 : 8)
          .map((m) => {
            const pt = project(m.latitude, m.longitude);
            return (
              <div
                key={`lbl-${m.id}`}
                style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-full pb-1.5"
              >
                <span className="inline-block whitespace-nowrap px-1.5 py-0.5 rounded-md bg-slate-900/90 text-white text-[9px] font-semibold border border-white/15 shadow tabular-nums">
                  {m.heatBubble ? `${m.name}: ${m.heatBubble.value}` : m.name}
                </span>
              </div>
            );
          })}

        {touristPt && touristLocation && (
          <div
            style={{ left: `${touristPt.x}%`, top: `${touristPt.y}%` }}
            className="absolute -translate-x-1/2 translate-y-2"
          >
            <span className="inline-block whitespace-nowrap px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold shadow border border-white/40">
              {t.gps.youAreHere}
            </span>
          </div>
        )}
      </div>

      {/* Bottom coordinate / route bar */}
      <div className="absolute bottom-2.5 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 bg-slate-900/85 backdrop-blur-xs border border-white/15 rounded-xl px-3 py-2 text-[11px]">
        {routeInfo ? (
          <div className="flex items-center gap-2 text-slate-100">
            <Navigation className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>
              {t.gps.bearingLabel}{' '}
              <strong>
                {bearingToCardinal(routeInfo.bearing)} ({Math.round(routeInfo.bearing)}°)
              </strong>{' '}
              · {t.gps.linearDistanceLabel} <strong>{formatDistanceLabel(routeInfo.km)}</strong> ·{' '}
              {t.gps.estimateLabel}{' '}
              <strong>{formatEtaLabel(estimateTravelMinutes(routeInfo.km, travelMode))}</strong>
            </span>
          </div>
        ) : draggablePin ? (
          <span className="text-amber-200">
            {t.gps.clickVectorMapHint} ({draggablePin.lat.toFixed(4)}, {draggablePin.lng.toFixed(4)})
          </span>
        ) : (
          <span className="text-slate-200">
            {t.gps.centerLabel} {center.lat.toFixed(4)}, {center.lng.toFixed(4)} ·{' '}
            {validMarkers.length} {t.gps.cachedPinsLabel}
          </span>
        )}
      </div>
    </div>
  );
};

export const NhimyGoogleMap: FC<NhimyGoogleMapProps> = (props) => {
  const {
    center,
    zoom = 12,
    heightStyle = '320px',
    markers = [],
    selectedMarkerId,
    onSelectMarker,
    touristLocation,
    routeOrigin,
    routeDestination,
    travelMode = 'DRIVING',
    onRouteComputed,
    draggablePin,
  } = props;

  const { t } = useTranslation();
  const { mapsApiKey, isOnline, mapsQuotaExceeded, forceLowBandwidthMode } = useGps();
  const [activeInfoId, setActiveInfoId] = useState<string | null>(selectedMarkerId || null);

  const validMarkers = useMemo(
    () => markers.filter((m) => isValidAngolaCoordinates(m.latitude, m.longitude)),
    [markers]
  );

  const canRenderGoogleMap = Boolean(
    mapsApiKey && isOnline && !mapsQuotaExceeded && !forceLowBandwidthMode
  );

  if (!canRenderGoogleMap) {
    const reasonLabel = !isOnline
      ? t.gps.offlineVectorTitle
      : mapsQuotaExceeded
        ? t.gps.quotaVectorTitle
        : forceLowBandwidthMode
          ? t.gps.lowBandwidthVectorTitle
          : t.gps.defaultVectorTitle;

    return <OfflineVectorMap {...props} reasonLabel={reasonLabel} />;
  }

  const activeMarker =
    validMarkers.find((m) => m.id === (selectedMarkerId || activeInfoId)) || null;

  return (
    <div
      data-testid="nhimy-google-map"
      style={{ width: '100%', height: heightStyle }}
      className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100"
    >
      <GoogleMap
        style={{ width: '100%', height: '100%' }}
        defaultCenter={center}
        defaultZoom={zoom}
        mapId="DEMO_MAP_ID"
        gestureHandling="greedy"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        onClick={(e) => {
          if (draggablePin && e.detail.latLng) {
            draggablePin.onChange(
              Number(e.detail.latLng.lat.toFixed(6)),
              Number(e.detail.latLng.lng.toFixed(6))
            );
          } else {
            setActiveInfoId(null);
          }
        }}
      >
        {/* Tourist Blue Dot ("Tu estás aqui") */}
        {touristLocation &&
          isValidAngolaCoordinates(touristLocation.latitude, touristLocation.longitude) && (
            <AdvancedMarker
              position={{
                lat: touristLocation.latitude,
                lng: touristLocation.longitude,
              }}
              title={touristLocation.label}
              zIndex={90}
            >
              <div className="relative flex flex-col items-center">
                <div className="w-6 h-6 rounded-full bg-blue-500/25 flex items-center justify-center animate-pulse">
                  <div className="w-3.5 h-3.5 rounded-full bg-blue-600 border-2 border-white shadow-md" />
                </div>
                <span className="mt-0.5 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold shadow whitespace-nowrap">
                  {t.gps.youAreHere}
                </span>
              </div>
            </AdvancedMarker>
          )}

        {/* Entity / Excursion / Heatmap Pins */}
        {validMarkers.map((pin) => {
          if (pin.heatBubble) {
            const hb = pin.heatBubble;
            const ratio = hb.max > 0 ? Math.max(0, Math.min(1, hb.value / hb.max)) : 0;
            const diameter = hb.value > 0 ? Math.round(28 + ratio * 28) : 20;
            const isSelected = selectedMarkerId === pin.id || hb.isSelected;
            return (
              <AdvancedMarker
                key={pin.id}
                position={{ lat: pin.latitude, lng: pin.longitude }}
                title={`${pin.name}: ${hb.value}`}
                zIndex={isSelected ? 80 : hb.value > 0 ? 40 + Math.round(ratio * 20) : 10}
                onClick={() => {
                  setActiveInfoId(pin.id);
                  onSelectMarker?.(pin.id);
                }}
              >
                <div
                  style={{
                    width: `${diameter}px`,
                    height: `${diameter}px`,
                    backgroundColor: hb.value > 0 ? hb.color : '#64748B',
                    opacity: hb.value > 0 ? 0.78 + ratio * 0.2 : 0.55,
                  }}
                  className={`rounded-full flex items-center justify-center text-white font-extrabold tabular-nums text-[10px] shadow-md transition-transform ${
                    isSelected ? 'ring-4 ring-white scale-110' : 'ring-2 ring-white/80'
                  }`}
                >
                  {hb.value}
                </div>
              </AdvancedMarker>
            );
          }
          return (
            <AdvancedMarker
              key={pin.id}
              position={{ lat: pin.latitude, lng: pin.longitude }}
              title={pin.name}
              onClick={() => {
                setActiveInfoId(pin.id);
                onSelectMarker?.(pin.id);
              }}
            >
              <Pin
                background={
                  pin.isServicePoint
                    ? '#0D9488'
                    : pin.transportServiceType === 'combustivel'
                      ? '#0F766E'
                      : pin.verifiedBadge
                        ? '#EA580C'
                        : '#0B2545'
                }
                borderColor="#FFFFFF"
                glyphColor="#FFFFFF"
              />
            </AdvancedMarker>
          );
        })}

        {/* Draggable Admin / Entity Forma B Pin */}
        {draggablePin && isValidAngolaCoordinates(draggablePin.lat, draggablePin.lng) && (
          <AdvancedMarker
            position={{ lat: draggablePin.lat, lng: draggablePin.lng }}
            draggable={true}
            title={draggablePin.label || t.gps.dragPinToDoor}
            zIndex={100}
            onDragEnd={(e) => {
              if (e.latLng) {
                draggablePin.onChange(
                  Number(e.latLng.lat().toFixed(6)),
                  Number(e.latLng.lng().toFixed(6))
                );
              }
            }}
          >
            <Pin background="#EA580C" borderColor="#0B2545" glyphColor="#FFFFFF" scale={1.2} />
          </AdvancedMarker>
        )}

        {/* Active Marker InfoWindow */}
        {activeMarker && (
          <InfoWindow
            position={{ lat: activeMarker.latitude, lng: activeMarker.longitude }}
            onCloseClick={() => setActiveInfoId(null)}
          >
            <div className="p-1 max-w-[230px] text-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-xs text-[#0B2545]">
                {activeMarker.transportServiceType === 'combustivel' ? (
                  <Fuel className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                ) : (
                  <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                )}
                <span>{activeMarker.name}</span>
              </div>
              {activeMarker.transportServiceType === 'combustivel' && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-800 bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded">
                    <Fuel className="w-2.5 h-2.5" />
                    {t.ext.transportFuel.typeFuelStation}
                  </span>
                  {activeMarker.fuelOpen24h && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                      <Clock className="w-2.5 h-2.5" />
                      {t.ext.transportFuel.open24hBadge}
                    </span>
                  )}
                </div>
              )}
              {activeMarker.transportServiceType === 'combustivel' &&
                Array.isArray(activeMarker.fuelTypesAvailable) &&
                activeMarker.fuelTypesAvailable.length > 0 && (
                  <p className="text-[10px] font-semibold text-slate-600">
                    {activeMarker.fuelTypesAvailable
                      .map((f) => getFuelTypeLabel(f, t.ext.transportFuel))
                      .join(' · ')}
                  </p>
                )}
              {activeMarker.heatBubble?.label && (
                <p className="text-[11px] font-bold text-slate-700">
                  {activeMarker.heatBubble.label}
                </p>
              )}
              {activeMarker.referencePoint && (
                <p className="text-[11px] text-slate-500">{activeMarker.referencePoint}</p>
              )}
              {activeMarker.verifiedBadge && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                  <ShieldCheck className="w-3 h-3" />
                  {t.gps.pinVerifiedLabel}
                </span>
              )}
            </div>
          </InfoWindow>
        )}

        {/* Live Routes API v2 Polyline */}
        {routeOrigin && routeDestination && (
          <RoutePolylineLayer
            origin={routeOrigin}
            destination={routeDestination}
            travelMode={travelMode}
            onRouteComputed={onRouteComputed}
          />
        )}
      </GoogleMap>
    </div>
  );
};
