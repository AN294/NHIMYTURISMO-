import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from 'react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { ANGOLA_PROVINCES, SAMPLE_PROVINCE_ENTITIES_PREVIEW, SAMPLE_VERIFIED_PREVIEW } from '../data/angolaData';
import { useTouristAuth } from './TouristAuthContext';
import { db } from '../lib/firebase';
import {
  calculateDistanceKm,
  estimateTravelMinutes,
  isValidAngolaCoordinates,
} from '../lib/geocoding';
import {
  deleteOfflineProvincePack,
  listOfflineProvincePacks,
  saveOfflineProvincePack,
  type OfflineEntityPin,
  type OfflineProvincePack,
} from '../lib/offlineMapStorage';
import {
  CategorySlug,
  EntityReviewStats,
  HealthSubcategory,
  PaymentMethodSlug,
  PublicEntityDoc,
  TransportServiceType,
  VerifiedReviewDoc,
  WeeklyMenuDayEntry,
} from '../types';

export type GpsPermissionState = 'prompt' | 'granted' | 'denied' | 'manual';

export interface TouristLocationState {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  source: 'gps' | 'manual';
  label: string;
  provinceId: string;
  updatedAt: number;
}

export interface MapReadyEntity {
  id: string;
  name: string;
  category: CategorySlug;
  primaryProvinceId: string;
  otherProvinces: string[];
  municipality: string;
  referencePoint: string;
  latitude: number;
  longitude: number;
  hasValidGps: boolean;
  gpsConfirmedByAdmin: boolean;
  entrancePhotoUrl: string;
  verifiedBadge: boolean;
  basePriceAoa: number;
  isActive: boolean;
  isFirestoreBacked?: boolean;
  ownerUid?: string;
  paymentMethods?: PaymentMethodSlug[];
  paymentInstructions?: string;
  avgResponseMinutes?: number | null;
  responseCount?: number;
  descriptionPt?: string;
  descriptionEn?: string;
  descriptionFr?: string;
  galleryPhotos?: string[];
  promoVideoUrl?: string;
  openingHours?: string;
  contactPhone?: string;
  dailyDishName?: string;
  dailyDishPhotoUrl?: string;
  dailyDishPriceAoa?: number;
  dailyDishAvailableUntil?: string;
  weeklyMenu?: WeeklyMenuDayEntry[];
  houseFullOrRoomsMode?: 'full_house' | 'rooms' | 'both';
  houseVideoUrl?: string;
  houseAmenities?: string[];
  houseCheckIn?: string;
  houseCheckOut?: string;
  houseSmokingAllowed?: boolean;
  housePetsAllowed?: boolean;
  guideAge?: number;
  guideLanguages?: string[];
  guideZones?: string[];
  hotelExtraServices?: string[];
  healthSubcategory?: HealthSubcategory;
  healthSpecialties?: string[];
  healthEmergency24h?: boolean;
  healthNightDuty24h?: boolean;
  healthDeliveryAvailable?: boolean;
  healthOpticalServices?: string[];
  healthAmbulanceVehicleType?: string;
  healthAmbulanceEquipment?: string[];
  healthCoverageZones?: string[];
  healthPricePerKmAoa?: number;
  transportServiceType?: TransportServiceType;
  fuelTypesAvailable?: string[];
  fuelOpen24h?: boolean;
}

interface GpsContextValue {
  mapsApiKey: string;
  mapsKeyLoading: boolean;
  mapsQuotaExceeded: boolean;
  isOnline: boolean;
  forceLowBandwidthMode: boolean;
  setForceLowBandwidthMode: (val: boolean) => void;
  permissionState: GpsPermissionState;
  gpsSharingActive: boolean;
  touristLocation: TouristLocationState | null;
  liveGpsError: string | null;
  publicMapEntities: MapReadyEntity[];
  publicDirectoryLoaded: boolean;
  activeEntityCountsByProvince: Record<string, number>;
  verifiedEntityCountsByProvince: Record<string, number>;
  allPublicReviews: VerifiedReviewDoc[];
  reviewStatsByEntityId: Record<string, EntityReviewStats>;
  getEntityReviewStats: (entityId: string) => EntityReviewStats;
  offlinePacks: OfflineProvincePack[];
  downloadingPackId: string | null;
  requestLiveGps: () => Promise<boolean>;
  disableGpsSharing: () => Promise<void>;
  setManualZone: (
    provinceId: string,
    zoneLabel: string,
    coords?: { latitude: number; longitude: number }
  ) => void;
  downloadProvincePack: (
    provinceId: string,
    options?: { forceNetworkSync?: boolean }
  ) => Promise<OfflineProvincePack>;
  removeProvincePack: (provinceId: string) => Promise<void>;
  getDistanceFromTourist: (
    targetLat?: number,
    targetLng?: number,
    mode?: 'DRIVING' | 'WALKING'
  ) => { km: number; etaMinutes: number } | null;
  refreshPublicDirectory: (force?: boolean) => Promise<void>;
}

const GpsContext = createContext<GpsContextValue | null>(null);

const STORAGE_LOCATION_KEY = 'nhimy_tourist_location_v1';
const STORAGE_OPTIN_KEY = 'nhimy_tourist_gps_optin_v1';
const PUBLIC_DIR_CACHE_KEY = 'nhimy_public_directory_cache_v1';
const PUBLIC_DIR_TTL_MS = 2 * 60 * 1000;
const PUBLIC_DIRECTORY_EVENT = 'nhimy:refresh-public-directory';

export function invalidatePublicDirectoryCache(): void {
  try {
    localStorage.removeItem(PUBLIC_DIR_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PUBLIC_DIRECTORY_EVENT));
  }
}

export const GpsProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const { touristProfile, updateTouristProfile } = useTouristAuth();

  const [mapsApiKey, setMapsApiKey] = useState<string>(() => {
    return (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  });
  const [mapsKeyLoading, setMapsKeyLoading] = useState<boolean>(
    !(import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim()
  );
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [forceLowBandwidthMode, setForceLowBandwidthMode] = useState(false);

  const [permissionState, setPermissionState] = useState<GpsPermissionState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LOCATION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as TouristLocationState;
        return parsed.source === 'gps' ? 'granted' : 'manual';
      }
    } catch {
      // ignore storage errors
    }
    return 'prompt';
  });

  const [gpsSharingActive, setGpsSharingActive] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_OPTIN_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [touristLocation, setTouristLocation] = useState<TouristLocationState | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LOCATION_KEY);
      if (saved) {
        return JSON.parse(saved) as TouristLocationState;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });

  const [liveGpsError, setLiveGpsError] = useState<string | null>(null);
  const [firestorePublicEntities, setFirestorePublicEntities] = useState<PublicEntityDoc[]>([]);
  const [publicDirectoryLoaded, setPublicDirectoryLoaded] = useState(false);
  const [allPublicReviews, setAllPublicReviews] = useState<VerifiedReviewDoc[]>([]);
  const [offlinePacks, setOfflinePacks] = useState<OfflineProvincePack[]>([]);
  const [downloadingPackId, setDownloadingPackId] = useState<string | null>(null);

  const watchIdRef = useRef<number | null>(null);

  // Resolve Google Maps runtime key from /api/maps-config if not provided at build time
  useEffect(() => {
    if (mapsApiKey) {
      setMapsKeyLoading(false);
      return;
    }
    let cancelled = false;
    fetch('/api/maps-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.apiKey) {
          setMapsApiKey(String(data.apiKey).trim());
        }
      })
      .catch(() => {
        // Offline or unreachable backend: graceful vector map fallback takes over
      })
      .finally(() => {
        if (!cancelled) setMapsKeyLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mapsApiKey]);

  // Network online/offline + Case A Maps quota listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onQuota = () => setMapsQuotaExceeded(true);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('gmp-quota-exceeded', onQuota);
    };
  }, []);

  // Load saved IndexedDB province map packs on boot
  useEffect(() => {
    listOfflineProvincePacks()
      .then(setOfflinePacks)
      .catch(() => setOfflinePacks([]));
  }, []);

  // Bounded one-time directory & reviews loader with TTL cache to support 1,000+ concurrent users
  const publicFetchPromiseRef = useRef<Promise<void> | null>(null);

  const refreshPublicDirectory = useCallback(async (force = false) => {
    if (!force) {
      try {
        const raw = localStorage.getItem(PUBLIC_DIR_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            ts: number;
            entities?: PublicEntityDoc[];
            reviews?: VerifiedReviewDoc[];
          };
          if (parsed && Date.now() - parsed.ts < PUBLIC_DIR_TTL_MS) {
            if (Array.isArray(parsed.entities)) setFirestorePublicEntities(parsed.entities);
            if (Array.isArray(parsed.reviews)) setAllPublicReviews(parsed.reviews);
            setPublicDirectoryLoaded(true);
            return;
          }
        }
      } catch {
        // ignore cache parse errors
      }
    }

    if (publicFetchPromiseRef.current) {
      return publicFetchPromiseRef.current;
    }

    const run = (async () => {
      try {
        const [entSnap, revSnap] = await Promise.all([
          getDocs(query(collection(db, 'publicEntities'), limit(300))),
          getDocs(query(collection(db, 'reviews'), limit(250))),
        ]);

        const entitiesList = entSnap.docs.map((d) => ({
          ...(d.data() as Omit<PublicEntityDoc, 'id'>),
          id: d.id,
        }));
        const reviewsList = revSnap.docs
          .map((d) => ({
            ...(d.data() as Omit<VerifiedReviewDoc, 'id'>),
            id: d.id,
          }))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

        setFirestorePublicEntities(entitiesList);
        setAllPublicReviews(reviewsList);

        try {
          localStorage.setItem(
            PUBLIC_DIR_CACHE_KEY,
            JSON.stringify({
              ts: Date.now(),
              entities: entitiesList,
              reviews: reviewsList,
            })
          );
        } catch {
          // ignore quota storage errors
        }
      } catch {
        // Preserve offline/cached fallback when offline
      } finally {
        setPublicDirectoryLoaded(true);
        publicFetchPromiseRef.current = null;
      }
    })();

    publicFetchPromiseRef.current = run;
    return run;
  }, []);

  useEffect(() => {
    void refreshPublicDirectory(false);

    const handleInvalidate = () => {
      void refreshPublicDirectory(true);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void refreshPublicDirectory(false);
      }
    };

    window.addEventListener(PUBLIC_DIRECTORY_EVENT, handleInvalidate);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(PUBLIC_DIRECTORY_EVENT, handleInvalidate);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshPublicDirectory]);

  const reviewStatsByEntityId = useMemo<Record<string, EntityReviewStats>>(() => {
    const buckets: Record<
      string,
      {
        count: number;
        sumRating: number;
        sumClean: number;
        sumService: number;
        sumLocation: number;
        sumValue: number;
      }
    > = {};

    for (const r of allPublicReviews) {
      if (!r.entityId) continue;
      if (!buckets[r.entityId]) {
        buckets[r.entityId] = {
          count: 0,
          sumRating: 0,
          sumClean: 0,
          sumService: 0,
          sumLocation: 0,
          sumValue: 0,
        };
      }
      const b = buckets[r.entityId];
      const cr = r.criteriaRatings || {
        cleanliness: r.rating,
        service: r.rating,
        location: r.rating,
        value: r.rating,
      };
      b.count += 1;
      b.sumRating += Number(r.rating) || 0;
      b.sumClean += Number(cr.cleanliness) || 0;
      b.sumService += Number(cr.service) || 0;
      b.sumLocation += Number(cr.location) || 0;
      b.sumValue += Number(cr.value) || 0;
    }

    const result: Record<string, EntityReviewStats> = {};
    for (const [eid, b] of Object.entries(buckets)) {
      const round1 = (v: number) => Math.round((v / b.count) * 10) / 10;
      result[eid] = {
        count: b.count,
        averageRating: round1(b.sumRating),
        criteriaAverages: {
          cleanliness: round1(b.sumClean),
          service: round1(b.sumService),
          location: round1(b.sumLocation),
          value: round1(b.sumValue),
        },
      };
    }
    return result;
  }, [allPublicReviews]);

  const getEntityReviewStats = useCallback(
    (entityId: string): EntityReviewStats => {
      return (
        reviewStatsByEntityId[entityId] || {
          count: 0,
          averageRating: 0,
          criteriaAverages: {
            cleanliness: 0,
            service: 0,
            location: 0,
            value: 0,
          },
        }
      );
    },
    [reviewStatsByEntityId]
  );

  // Combine sample highlights + province test entities + live Firestore verified publicEntities
  const publicMapEntities = useMemo<MapReadyEntity[]>(() => {
    const byId: Record<string, MapReadyEntity> = {};

    for (const sample of SAMPLE_VERIFIED_PREVIEW) {
      if (sample.hasGps && isValidAngolaCoordinates(sample.latitude, sample.longitude)) {
        const provMatch = ANGOLA_PROVINCES.find(
          (p) => p.name.toLowerCase() === sample.province.toLowerCase() || p.id === sample.province.toLowerCase()
        );
        byId[sample.id] = {
          id: sample.id,
          name: sample.name,
          category: sample.category,
          primaryProvinceId: provMatch?.id || 'benguela',
          otherProvinces: [],
          municipality: sample.municipality,
          referencePoint: sample.referencePoint,
          latitude: sample.latitude,
          longitude: sample.longitude,
          hasValidGps: true,
          gpsConfirmedByAdmin: true,
          entrancePhotoUrl: sample.entrancePhotoUrl,
          verifiedBadge: sample.verifiedBadge,
          basePriceAoa: sample.priceEstimateAoa,
          isActive: true,
        };
      }
    }

    for (const [provId, list] of Object.entries(SAMPLE_PROVINCE_ENTITIES_PREVIEW)) {
      for (const item of list) {
        if (item.hasGps && isValidAngolaCoordinates(item.latitude, item.longitude)) {
          byId[item.id] = {
            id: item.id,
            name: item.name,
            category: item.category,
            primaryProvinceId: provId,
            otherProvinces: [],
            municipality: item.municipality,
            referencePoint: item.referencePoint,
            latitude: item.latitude,
            longitude: item.longitude,
            hasValidGps: true,
            gpsConfirmedByAdmin: true,
            entrancePhotoUrl: item.entrancePhotoUrl,
            verifiedBadge: item.verifiedBadge,
            openingHours: 'openingHours' in item ? item.openingHours : undefined,
            transportServiceType:
              item.category === 'transportes_experiencias'
                ? item.transportServiceType
                : undefined,
            fuelTypesAvailable:
              item.category === 'transportes_experiencias'
                ? item.fuelTypesAvailable
                : undefined,
            fuelOpen24h:
              item.category === 'transportes_experiencias' ? item.fuelOpen24h : undefined,
            basePriceAoa:
              'priceAoa' in item
                ? item.priceAoa
                : 'pricePerDayAoa' in item
                  ? item.pricePerDayAoa
                  : 'dailyRateAoa' in item
                    ? item.dailyRateAoa
                    : 'dishOfDayPriceAoa' in item
                      ? item.dishOfDayPriceAoa
                      : 0,
            isActive: true,
          };
        }
      }
    }

    // Live Firestore publicEntities override or add, and strictly enforce GPS + active gate
    for (const live of firestorePublicEntities) {
      if (
        live.isActive &&
        live.hasValidGps &&
        isValidAngolaCoordinates(live.latitude, live.longitude)
      ) {
        byId[live.id] = {
          id: live.id,
          name: live.name,
          category: live.category,
          primaryProvinceId: live.primaryProvinceId,
          otherProvinces: live.otherProvinces || [],
          municipality: live.municipality || '',
          referencePoint: live.referencePoint || '',
          latitude: live.latitude,
          longitude: live.longitude,
          hasValidGps: true,
          gpsConfirmedByAdmin: live.gpsConfirmedByAdmin,
          entrancePhotoUrl: live.entrancePhotoUrl || '',
          verifiedBadge: live.badgeStatus === 'active',
          basePriceAoa: live.basePriceAoa || 0,
          isActive: live.isActive,
          isFirestoreBacked: true,
          ownerUid: live.ownerUid,
          paymentMethods: Array.isArray(live.paymentMethods) ? live.paymentMethods : [],
          paymentInstructions: live.paymentInstructions || '',
          avgResponseMinutes: live.avgResponseMinutes ?? null,
          responseCount: live.responseCount ?? 0,
          descriptionPt: live.descriptionPt,
          descriptionEn: live.descriptionEn,
          descriptionFr: live.descriptionFr,
          galleryPhotos: live.galleryPhotos,
          promoVideoUrl: live.promoVideoUrl,
          openingHours: live.openingHours,
          contactPhone: live.contactPhone || '',
          dailyDishName: live.dailyDishName,
          dailyDishPhotoUrl: live.dailyDishPhotoUrl,
          dailyDishPriceAoa: live.dailyDishPriceAoa,
          dailyDishAvailableUntil: live.dailyDishAvailableUntil,
          weeklyMenu: live.weeklyMenu,
          houseFullOrRoomsMode: live.houseFullOrRoomsMode,
          houseVideoUrl: live.houseVideoUrl,
          houseAmenities: live.houseAmenities,
          houseCheckIn: live.houseCheckIn,
          houseCheckOut: live.houseCheckOut,
          houseSmokingAllowed: live.houseSmokingAllowed,
          housePetsAllowed: live.housePetsAllowed,
          guideAge: live.guideAge,
          guideLanguages: live.guideLanguages,
          guideZones: live.guideZones,
          hotelExtraServices: live.hotelExtraServices,
          healthSubcategory: live.healthSubcategory,
          healthSpecialties: live.healthSpecialties,
          healthEmergency24h: live.healthEmergency24h,
          healthNightDuty24h: live.healthNightDuty24h,
          healthDeliveryAvailable: live.healthDeliveryAvailable,
          healthOpticalServices: live.healthOpticalServices,
          healthAmbulanceVehicleType: live.healthAmbulanceVehicleType,
          healthAmbulanceEquipment: live.healthAmbulanceEquipment,
          healthCoverageZones: live.healthCoverageZones,
          healthPricePerKmAoa: live.healthPricePerKmAoa,
          transportServiceType: live.transportServiceType,
          fuelTypesAvailable: live.fuelTypesAvailable,
          fuelOpen24h: live.fuelOpen24h,
        };
      } else {
        delete byId[live.id];
      }
    }

    // Also include offline downloaded entities if Firestore didn't return anything while offline
    if (firestorePublicEntities.length === 0) {
      for (const pack of offlinePacks) {
        for (const pin of pack.entities) {
          if (!byId[pin.id] && isValidAngolaCoordinates(pin.latitude, pin.longitude)) {
            byId[pin.id] = {
              id: pin.id,
              name: pin.name,
              category: pin.category,
              primaryProvinceId: pack.provinceId,
              otherProvinces: [],
              municipality: pin.municipality,
              referencePoint: pin.referencePoint,
              latitude: pin.latitude,
              longitude: pin.longitude,
              hasValidGps: true,
              gpsConfirmedByAdmin: true,
              entrancePhotoUrl: pin.entrancePhotoUrl,
              verifiedBadge: pin.verifiedBadge,
              basePriceAoa: pin.basePriceAoa,
              isActive: true,
            };
          }
        }
      }
    }

    return Object.values(byId);
  }, [firestorePublicEntities, offlinePacks]);

  const { activeEntityCountsByProvince, verifiedEntityCountsByProvince } = useMemo(() => {
    const active: Record<string, number> = {};
    const verified: Record<string, number> = {};
    for (const prov of ANGOLA_PROVINCES) {
      active[prov.id] = 0;
      verified[prov.id] = 0;
    }

    for (const ent of firestorePublicEntities) {
      if (!ent.isActive) continue;
      const rawProv = (ent.primaryProvinceId || '').trim().toLowerCase();
      if (!rawProv) continue;
      const match = ANGOLA_PROVINCES.find(
        (p) => p.id.toLowerCase() === rawProv || p.name.toLowerCase() === rawProv
      );
      if (!match) continue;
      active[match.id] = (active[match.id] || 0) + 1;
      if (ent.badgeStatus === 'active') {
        verified[match.id] = (verified[match.id] || 0) + 1;
      }
    }

    return {
      activeEntityCountsByProvince: active,
      verifiedEntityCountsByProvince: verified,
    };
  }, [firestorePublicEntities]);

  const stopWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const persistLocation = useCallback((loc: TouristLocationState | null, optIn: boolean) => {
    try {
      localStorage.setItem(STORAGE_OPTIN_KEY, String(optIn));
      if (loc) {
        localStorage.setItem(STORAGE_LOCATION_KEY, JSON.stringify(loc));
      } else {
        localStorage.removeItem(STORAGE_LOCATION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const findNearestProvinceId = useCallback((lat: number, lng: number): string => {
    let bestId = 'luanda';
    let bestDist = Infinity;
    for (const p of ANGOLA_PROVINCES) {
      const d = calculateDistanceKm(
        lat,
        lng,
        p.centerCoordinates.latitude,
        p.centerCoordinates.longitude
      );
      if (d < bestDist) {
        bestDist = d;
        bestId = p.id;
      }
    }
    return bestId;
  }, []);

  const startWatch = useCallback((): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setLiveGpsError('GPS_UNSUPPORTED');
        setPermissionState('denied');
        resolve(false);
        return;
      }

      stopWatch();
      setLiveGpsError(null);

      let settled = false;

      const onSuccess = (pos: GeolocationPosition) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy || 25);
        const provId = findNearestProvinceId(lat, lng);
        const nextLoc: TouristLocationState = {
          latitude: lat,
          longitude: lng,
          accuracyMeters: acc,
          source: 'gps',
          label: `GPS ±${acc} m`,
          provinceId: provId,
          updatedAt: Date.now(),
        };
        setTouristLocation(nextLoc);
        setPermissionState('granted');
        setGpsSharingActive(true);
        setLiveGpsError(null);
        persistLocation(nextLoc, true);
        if (!settled) {
          settled = true;
          resolve(true);
        }
      };

      const onError = (err: GeolocationPositionError) => {
        const denied = err.code === err.PERMISSION_DENIED;
        setPermissionState(denied ? 'denied' : 'manual');
        setGpsSharingActive(false);
        setLiveGpsError(denied ? 'GPS_DENIED' : 'GPS_UNAVAILABLE');
        if (!settled) {
          settled = true;
          resolve(false);
        }
      };

      navigator.geolocation.getCurrentPosition(onSuccess, onError, {
        enableHighAccuracy: true,
        timeout: 9000,
        maximumAge: 15000,
      });

      watchIdRef.current = navigator.geolocation.watchPosition(onSuccess, () => {}, {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 15000,
      });
    });
  }, [findNearestProvinceId, persistLocation, stopWatch]);

  // Sync with logged-in tourist's saved preference on load
  useEffect(() => {
    if (touristProfile?.gpsSharingEnabled && !gpsSharingActive) {
      void startWatch();
    }
    return () => {
      // Do not clear unless unmounting provider
    };
  }, [touristProfile?.gpsSharingEnabled, gpsSharingActive, startWatch]);

  useEffect(() => {
    return () => stopWatch();
  }, [stopWatch]);

  const requestLiveGps = useCallback(async (): Promise<boolean> => {
    const ok = await startWatch();
    if (ok && touristProfile && !touristProfile.gpsSharingEnabled) {
      updateTouristProfile({ gpsSharingEnabled: true }).catch(() => {});
    }
    return ok;
  }, [startWatch, touristProfile, updateTouristProfile]);

  const disableGpsSharing = useCallback(async () => {
    stopWatch();
    setGpsSharingActive(false);
    setLiveGpsError(null);
    if (touristLocation?.source === 'gps') {
      const prov = ANGOLA_PROVINCES.find((p) => p.id === touristLocation.provinceId);
      const manualLoc: TouristLocationState = {
        latitude: prov?.centerCoordinates.latitude ?? touristLocation.latitude,
        longitude: prov?.centerCoordinates.longitude ?? touristLocation.longitude,
        accuracyMeters: 0,
        source: 'manual',
        label: prov ? `${prov.capital}, ${prov.name}` : 'MANUAL_ZONE_DEFAULT',
        provinceId: prov?.id || touristLocation.provinceId,
        updatedAt: Date.now(),
      };
      setTouristLocation(manualLoc);
      setPermissionState('manual');
      persistLocation(manualLoc, false);
    } else {
      persistLocation(touristLocation, false);
    }
    if (touristProfile && touristProfile.gpsSharingEnabled) {
      await updateTouristProfile({ gpsSharingEnabled: false }).catch(() => {});
    }
  }, [persistLocation, stopWatch, touristLocation, touristProfile, updateTouristProfile]);

  const setManualZone = useCallback(
    (
      provinceId: string,
      zoneLabel: string,
      coords?: { latitude: number; longitude: number }
    ) => {
      stopWatch();
      const prov = ANGOLA_PROVINCES.find((p) => p.id === provinceId) || ANGOLA_PROVINCES[0];
      const lat = coords?.latitude ?? prov.centerCoordinates.latitude;
      const lng = coords?.longitude ?? prov.centerCoordinates.longitude;
      const cleanLabel = zoneLabel.trim() || `${prov.capital}, ${prov.name}`;
      const loc: TouristLocationState = {
        latitude: lat,
        longitude: lng,
        accuracyMeters: 0,
        source: 'manual',
        label: cleanLabel,
        provinceId: prov.id,
        updatedAt: Date.now(),
      };
      setTouristLocation(loc);
      setGpsSharingActive(false);
      setPermissionState('manual');
      setLiveGpsError(null);
      persistLocation(loc, false);
      if (touristProfile && touristProfile.gpsSharingEnabled) {
        updateTouristProfile({ gpsSharingEnabled: false }).catch(() => {});
      }
    },
    [persistLocation, stopWatch, touristProfile, updateTouristProfile]
  );

  const downloadProvincePack = useCallback(
    async (
      provinceId: string,
      options?: { forceNetworkSync?: boolean }
    ): Promise<OfflineProvincePack> => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new Error('OFFLINE_NETWORK_UNAVAILABLE');
      }

      setDownloadingPackId(provinceId);
      try {
        let sourceEntities = publicMapEntities;

        // When directory is empty or user requests an update, perform a bounded network fetch so weak/stalled connections report cleanly
        if (options?.forceNetworkSync || firestorePublicEntities.length === 0) {
          const timeoutPromise = new Promise<never>((_, reject) => {
            window.setTimeout(() => reject(new Error('OFFLINE_NETWORK_TIMEOUT')), 8000);
          });
          let liveList: PublicEntityDoc[] = firestorePublicEntities;
          try {
            const snap = await Promise.race([
              getDocs(query(collection(db, 'publicEntities'), limit(300))),
              timeoutPromise,
            ]);
            liveList = snap.docs.map((d) => ({
              ...(d.data() as Omit<PublicEntityDoc, 'id'>),
              id: d.id,
            }));
            setFirestorePublicEntities(liveList);
          } catch (err) {
            if (err instanceof Error && err.message === 'OFFLINE_NETWORK_TIMEOUT') {
              throw err;
            }
            const code = (err as { code?: string })?.code;
            if (code === 'unavailable' || code === 'deadline-exceeded') {
              throw new Error('OFFLINE_NETWORK_UNAVAILABLE');
            }
            throw new Error('OFFLINE_NETWORK_UNAVAILABLE');
          }

          // Merge live pins immediately so newly fetched entities are saved without waiting for re-render
          const mergedById: Record<string, MapReadyEntity> = {};
          for (const existing of sourceEntities) {
            mergedById[existing.id] = existing;
          }
          for (const live of liveList) {
            if (
              live.isActive &&
              live.hasValidGps &&
              isValidAngolaCoordinates(live.latitude, live.longitude)
            ) {
              mergedById[live.id] = {
                id: live.id,
                name: live.name,
                category: live.category,
                primaryProvinceId: live.primaryProvinceId,
                otherProvinces: live.otherProvinces || [],
                municipality: live.municipality || '',
                referencePoint: live.referencePoint || '',
                latitude: live.latitude,
                longitude: live.longitude,
                hasValidGps: true,
                gpsConfirmedByAdmin: live.gpsConfirmedByAdmin,
                entrancePhotoUrl: live.entrancePhotoUrl || '',
                verifiedBadge: live.badgeStatus === 'active',
                basePriceAoa: live.basePriceAoa || 0,
                isActive: live.isActive,
                isFirestoreBacked: true,
              };
            } else {
              delete mergedById[live.id];
            }
          }
          sourceEntities = Object.values(mergedById);
        }

        const pins: OfflineEntityPin[] = sourceEntities
          .filter(
            (e) =>
              (e.primaryProvinceId === provinceId || e.otherProvinces.includes(provinceId)) &&
              e.hasValidGps &&
              isValidAngolaCoordinates(e.latitude, e.longitude)
          )
          .map((e) => ({
            id: e.id,
            name: e.name,
            category: e.category,
            municipality: e.municipality,
            referencePoint: e.referencePoint,
            latitude: e.latitude,
            longitude: e.longitude,
            verifiedBadge: e.verifiedBadge,
            basePriceAoa: e.basePriceAoa,
            entrancePhotoUrl: e.entrancePhotoUrl,
          }));

        const saved = await saveOfflineProvincePack(provinceId, pins);
        const updated = await listOfflineProvincePacks();
        setOfflinePacks(updated);
        return saved;
      } finally {
        setDownloadingPackId(null);
      }
    },
    [firestorePublicEntities, publicMapEntities]
  );

  const removeProvincePack = useCallback(async (provinceId: string) => {
    await deleteOfflineProvincePack(provinceId);
    const updated = await listOfflineProvincePacks();
    setOfflinePacks(updated);
  }, []);

  const getDistanceFromTourist = useCallback(
    (
      targetLat?: number,
      targetLng?: number,
      mode: 'DRIVING' | 'WALKING' = 'DRIVING'
    ): { km: number; etaMinutes: number } | null => {
      if (!touristLocation || !isValidAngolaCoordinates(targetLat, targetLng)) return null;
      const km = calculateDistanceKm(
        touristLocation.latitude,
        touristLocation.longitude,
        targetLat!,
        targetLng!
      );
      return {
        km,
        etaMinutes: estimateTravelMinutes(km, mode),
      };
    },
    [touristLocation]
  );

  const value: GpsContextValue = {
    mapsApiKey,
    mapsKeyLoading,
    mapsQuotaExceeded,
    isOnline,
    forceLowBandwidthMode,
    setForceLowBandwidthMode,
    permissionState,
    gpsSharingActive,
    touristLocation,
    liveGpsError,
    publicMapEntities,
    publicDirectoryLoaded,
    activeEntityCountsByProvince,
    verifiedEntityCountsByProvince,
    allPublicReviews,
    reviewStatsByEntityId,
    getEntityReviewStats,
    offlinePacks,
    downloadingPackId,
    requestLiveGps,
    disableGpsSharing,
    setManualZone,
    downloadProvincePack,
    removeProvincePack,
    getDistanceFromTourist,
    refreshPublicDirectory,
  };

  return <GpsContext.Provider value={value}>{children}</GpsContext.Provider>;
};

export function useGps() {
  const ctx = useContext(GpsContext);
  if (!ctx) throw new Error('useGps must be used inside GpsProvider');
  return ctx;
}
