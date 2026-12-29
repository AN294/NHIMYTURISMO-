import React, { useEffect, useState } from 'react';
import { useTranslation } from '../../i18n';
import { getLocalizedProvince, getLocalizedRegion, getLocalizedSampleProvinceEntity } from '../../i18n/angolaTranslations';
import { useGps, type MapReadyEntity } from '../../contexts/GpsContext';
import { ANGOLA_PROVINCES, SAMPLE_PROVINCE_ENTITIES_PREVIEW } from '../../data/angolaData';
import { BookingTargetPayload, CategorySlug, ChatTargetEntity, ProvinceEntity, HotelEntity, HouseEntity, GuideEntity, RestaurantEntity, TransportEntity, HealthEntity, HealthSubcategory } from '../../types';
import { isValidHealthSubcategory } from '../../lib/healthHelpers';
import {
  getFuelTypeLabel,
  normalizeTransportServiceType,
} from '../../lib/transportHelpers';
import {
  calculateDistanceKm,
  formatDistanceLabel,
  formatEtaLabel,
  isValidAngolaCoordinates,
} from '../../lib/geocoding';
import { NhimyGoogleMap, type NhimyMapPin } from '../../components/gps/NhimyGoogleMap';
import { GpsPermissionBar } from '../../components/gps/GpsPermissionBar';
import { OfflinePacksManager } from '../../components/gps/OfflinePacksManager';
import { AutoTranslatedText } from '../../components/common/AutoTranslatedText';
import { formatAnonymizedName } from '../../lib/privacyLabels';
import { 
  MapPin, 
  ArrowLeft, 
  Compass, 
  ShieldCheck, 
  Calendar, 
  Clock, 
  Users, 
  Languages, 
  Sun, 
  Sunset, 
  Moon, 
  Eye, 
  Navigation,
  MessageSquare,
  ShieldAlert,
  Hotel,
  Home,
  Utensils,
  Car,
  Fuel,
  HeartPulse,
  CheckCircle2,
  Star
} from 'lucide-react';

interface ProvincePageViewProps {
  provinceId: string;
  initialCategory?: string;
  initialDate?: string;
  onDateFilterChange?: (date: string) => void;
  onBackToHome: () => void;
  onSelectProvince: (provinceId: string) => void;
  onRequestGuide: () => void;
  onOpenGps: (details?: { title: string; lat: number; lng: number; ref: string }) => void;
  onOpenChat: (target: ChatTargetEntity | string) => void;
  onOpenBooking: (targetOrName: string | BookingTargetPayload, category?: CategorySlug) => void;
  onOpenEntity?: (entityId: string) => void;
}

export const ProvincePageView: React.FC<ProvincePageViewProps> = ({
  provinceId,
  initialCategory = 'all',
  initialDate = '',
  onDateFilterChange,
  onBackToHome,
  onSelectProvince,
  onRequestGuide,
  onOpenGps,
  onOpenChat,
  onOpenBooking,
  onOpenEntity,
}) => {
  const { t, language } = useTranslation();
  const {
    touristLocation,
    publicMapEntities,
    allPublicReviews,
    getEntityReviewStats,
    getDistanceFromTourist,
    requestLiveGps,
  } = useGps();

  // Find the selected province data, default to Namibe if not found
  const rawProvince = ANGOLA_PROVINCES.find((p) => p.id === provinceId) || ANGOLA_PROVINCES.find((p) => p.id === 'namibe') || ANGOLA_PROVINCES[0];
  const province = getLocalizedProvince(rawProvince, language);

  // Filter toolbar states
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'all');
  const [selectedHealthSubcategory, setSelectedHealthSubcategory] = useState<string>('all');
  const [selectedTransportServiceType, setSelectedTransportServiceType] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>(initialDate || '');
  const [nearMeActive, setNearMeActive] = useState<boolean>(false);

  useEffect(() => {
    setSelectedCategory(initialCategory || 'all');
    setSelectedHealthSubcategory('all');
    setSelectedTransportServiceType('all');
  }, [initialCategory]);

  useEffect(() => {
    setDateFilter(initialDate || '');
  }, [initialDate]);

  // Toggle to preview the 6 categories cards
  const [previewEntitiesMode, setPreviewEntitiesMode] = useState<boolean>(false);

  const numberLocale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';

  // Exchange rate estimate: ~950 Kz per USD, ~1020 Kz per EUR for transparent tourist conversion
  const formatCurrencies = (aoa: number) => {
    const usd = Math.round(aoa / 950);
    const eur = Math.round(aoa / 1020);
    return `${aoa.toLocaleString(numberLocale)} Kz (~$${usd} / ~€${eur})`;
  };

  // Fallback image if province has no specific photo
  const heroImage = province.imageUrl || '/images/namibe_angola_desert_coast_1794501542090.jpg';

  const provinceMatchSet = new Set([
    rawProvince.id.toLowerCase(),
    rawProvince.name.toLowerCase(),
    province.name.toLowerCase(),
  ]);
  const matchesProvince = (value?: string) =>
    Boolean(value && provinceMatchSet.has(value.trim().toLowerCase()));

  const liveProvinceRecords = publicMapEntities.filter(
    (e) =>
      e.isFirestoreBacked &&
      e.isActive &&
      (matchesProvince(e.primaryProvinceId) || e.otherProvinces.some(matchesProvince))
  );

  const liveMetaById: Record<string, MapReadyEntity> = {};
  liveProvinceRecords.forEach((e) => {
    liveMetaById[e.id] = e;
  });

  // Get live entities for this province
  const realDatabaseEntities: ProvinceEntity[] = liveProvinceRecords.map((ent) => {
    const isPrimary = matchesProvince(ent.primaryProvinceId);
    const stats = getEntityReviewStats(ent.id);
    const base = {
      id: ent.id,
      name: ent.name,
      category: ent.category,
      provinceId: ent.primaryProvinceId,
      isPrimaryProvince: isPrimary,
      municipality: ent.municipality || rawProvince.capital,
      referencePoint: ent.referencePoint || '',
      entrancePhotoUrl: ent.entrancePhotoUrl || heroImage,
      verifiedBadge: ent.verifiedBadge,
      rating: stats.averageRating,
      reviewsCount: stats.count,
      hasGps: ent.hasValidGps,
      latitude: ent.latitude,
      longitude: ent.longitude,
    };

    if (ent.category === 'alojamentos') {
      return {
        ...base,
        category: 'alojamentos',
        pricePerDayAoa: ent.basePriceAoa || 0,
        guestCapacity: 4,
        houseType:
          ent.houseFullOrRoomsMode === 'rooms'
            ? t.categoryModule.houseModeRooms
            : ent.houseFullOrRoomsMode === 'both'
              ? t.categoryModule.houseModeBoth
              : t.categoryModule.houseModeFull,
      } as HouseEntity;
    }

    if (ent.category === 'guias') {
      return {
        ...base,
        category: 'guias',
        guideName: ent.name,
        age: ent.guideAge || 30,
        languages: ent.guideLanguages?.length ? ent.guideLanguages : ['PT'],
        coverageZones: ent.guideZones?.length ? ent.guideZones : [province.name],
        specialty: ent.referencePoint || t.categories.guias,
        dailyRateAoa: ent.basePriceAoa || 0,
      } as GuideEntity;
    }

    if (ent.category === 'restaurantes') {
      return {
        ...base,
        category: 'restaurantes',
        dishOfDayName: ent.dailyDishName || ent.name,
        dishOfDayPhotoUrl: ent.dailyDishPhotoUrl || ent.entrancePhotoUrl || heroImage,
        dishOfDayPriceAoa: ent.dailyDishPriceAoa || ent.basePriceAoa || 0,
        cuisineType: t.categories.restaurantes,
        openingHours: ent.openingHours || '08:00 - 22:00',
      } as RestaurantEntity;
    }

    if (ent.category === 'transportes_experiencias') {
      const transportServiceType = normalizeTransportServiceType(ent.transportServiceType);
      const isFuel = transportServiceType === 'combustivel';
      return {
        ...base,
        category: 'transportes_experiencias',
        transportServiceType,
        fuelTypesAvailable: ent.fuelTypesAvailable || [],
        fuelOpen24h: Boolean(ent.fuelOpen24h),
        openingHours: ent.openingHours || '',
        experienceTitle: ent.name,
        driverOrLeaderName: ent.name,
        vehicleOrActivityType: isFuel
          ? t.ext.transportFuel.typeFuelStation
          : ent.referencePoint || t.categories.transportes,
        priceAoa: ent.basePriceAoa || 0,
        duration: isFuel
          ? ent.fuelOpen24h
            ? '24h'
            : ent.openingHours || '06:00 - 22:00'
          : t.categoryModule.defaultDuration,
        capacity: isFuel ? '' : '4',
      } as TransportEntity;
    }

    if (ent.category === 'saude') {
      const healthSubcategory: HealthSubcategory = isValidHealthSubcategory(ent.healthSubcategory)
        ? ent.healthSubcategory
        : 'hospital_clinica';
      return {
        ...base,
        category: 'saude',
        healthSubcategory,
        openingHours: ent.openingHours || '08:00 - 20:00',
        specialties: ent.healthSpecialties || [],
        emergency24h: Boolean(ent.healthEmergency24h),
        nightDuty24h: Boolean(ent.healthNightDuty24h),
        deliveryAvailable: Boolean(ent.healthDeliveryAvailable),
        opticalServices: ent.healthOpticalServices || [],
        ambulanceVehicleType: ent.healthAmbulanceVehicleType || '',
        ambulanceEquipment: ent.healthAmbulanceEquipment || [],
        coverageZones: ent.healthCoverageZones || [],
        pricePerCallAoa: ent.basePriceAoa || 0,
        pricePerKmAoa: ent.healthPricePerKmAoa || 0,
      } as HealthEntity;
    }

    return {
      ...base,
      category: 'hoteis',
      priceAoa: ent.basePriceAoa || 0,
      amenities: ent.hotelExtraServices?.length ? ent.hotelExtraServices : [],
      checkInTime: '14:00',
      checkOutTime: '12:00',
    } as HotelEntity;
  });

  const provinceReviews = allPublicReviews.filter((rev) =>
    liveProvinceRecords.some((ent) => ent.id === rev.entityId)
  );

  const previewEntities = SAMPLE_PROVINCE_ENTITIES_PREVIEW[province.id] || SAMPLE_PROVINCE_ENTITIES_PREVIEW['namibe'] || [];
  
  const allEntities = previewEntitiesMode ? previewEntities : realDatabaseEntities;

  // Apply filters
  const filteredEntities = allEntities.filter((item) => {
    if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
    if (
      selectedCategory === 'saude' &&
      selectedHealthSubcategory !== 'all' &&
      item.category === 'saude' &&
      (item as HealthEntity).healthSubcategory !== selectedHealthSubcategory
    ) {
      return false;
    }
    if (
      selectedCategory === 'transportes_experiencias' &&
      selectedTransportServiceType !== 'all' &&
      item.category === 'transportes_experiencias' &&
      normalizeTransportServiceType((item as TransportEntity).transportServiceType) !==
        selectedTransportServiceType
    ) {
      return false;
    }
    
    // Price filter
    let price = 0;
    if (item.category === 'hoteis') price = (item as HotelEntity).priceAoa;
    else if (item.category === 'alojamentos') price = (item as HouseEntity).pricePerDayAoa;
    else if (item.category === 'guias') price = (item as GuideEntity).dailyRateAoa;
    else if (item.category === 'restaurantes') price = (item as RestaurantEntity).dishOfDayPriceAoa;
    else if (item.category === 'transportes_experiencias') price = (item as TransportEntity).priceAoa;
    else if (item.category === 'saude') price = (item as HealthEntity).pricePerCallAoa || 0;

    if (priceRange === 'upTo50k' && price > 50000) return false;
    if (priceRange === 'upTo100k' && price > 100000) return false;
    if (priceRange === 'above100k' && price <= 100000) return false;

    return true;
  });

  const sortedFiltered = nearMeActive && touristLocation
    ? [...filteredEntities].sort((a, b) => {
        const dA = isValidAngolaCoordinates(a.latitude, a.longitude)
          ? calculateDistanceKm(touristLocation.latitude, touristLocation.longitude, a.latitude, a.longitude)
          : Number.MAX_SAFE_INTEGER;
        const dB = isValidAngolaCoordinates(b.latitude, b.longitude)
          ? calculateDistanceKm(touristLocation.latitude, touristLocation.longitude, b.latitude, b.longitude)
          : Number.MAX_SAFE_INTEGER;
        return dA - dB;
      })
    : filteredEntities;

  // Partition by primary vs secondary province
  const primaryEntities = sortedFiltered.filter((e) => e.isPrimaryProvince);
  const secondaryEntities = sortedFiltered.filter((e) => !e.isPrimaryProvince);

  // Build valid GPS pins ONLY for this province (pending GPS entities are strictly excluded)
  const provinceMapMarkers: NhimyMapPin[] = (
    previewEntitiesMode
      ? sortedFiltered
          .filter((e) => isValidAngolaCoordinates(e.latitude, e.longitude))
          .map((e) => ({
            id: e.id,
            name: e.name,
            category: e.category,
            municipality: e.municipality,
            referencePoint: e.referencePoint,
            latitude: e.latitude,
            longitude: e.longitude,
            verifiedBadge: e.verifiedBadge,
            transportServiceType:
              e.category === 'transportes_experiencias'
                ? normalizeTransportServiceType((e as TransportEntity).transportServiceType)
                : undefined,
            fuelTypesAvailable:
              e.category === 'transportes_experiencias'
                ? (e as TransportEntity).fuelTypesAvailable
                : undefined,
            fuelOpen24h:
              e.category === 'transportes_experiencias'
                ? (e as TransportEntity).fuelOpen24h
                : undefined,
          }))
      : publicMapEntities
          .filter(
            (e) =>
              e.isFirestoreBacked &&
              (matchesProvince(e.primaryProvinceId) || e.otherProvinces.some(matchesProvince)) &&
              e.hasValidGps &&
              isValidAngolaCoordinates(e.latitude, e.longitude) &&
              (selectedCategory === 'all' || e.category === selectedCategory) &&
              (selectedCategory !== 'saude' ||
                selectedHealthSubcategory === 'all' ||
                e.healthSubcategory === selectedHealthSubcategory) &&
              (selectedCategory !== 'transportes_experiencias' ||
                selectedTransportServiceType === 'all' ||
                normalizeTransportServiceType(e.transportServiceType) ===
                  selectedTransportServiceType)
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
            transportServiceType:
              e.category === 'transportes_experiencias'
                ? normalizeTransportServiceType(e.transportServiceType)
                : undefined,
            fuelTypesAvailable:
              e.category === 'transportes_experiencias' ? e.fuelTypesAvailable : undefined,
            fuelOpen24h: e.category === 'transportes_experiencias' ? e.fuelOpen24h : undefined,
          }))
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-20">
      
      {/* Breadcrumb & Navigation Bar */}
      <div className="bg-white border-b border-slate-200/80 sticky top-20 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <button
            onClick={onBackToHome}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B2545] hover:text-[#EA580C] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.nav.backToHome}</span>
          </button>

          {/* Quick province switcher dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 hidden sm:inline">
              {t.ext.provinces.changeProvinceLabel}
            </span>
            <select
              value={province.id}
              onChange={(e) => onSelectProvince(e.target.value)}
              className="text-xs font-bold bg-slate-100 hover:bg-slate-200/80 text-slate-800 rounded-lg px-2.5 py-1.5 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#EA580C] cursor-pointer"
            >
              {ANGOLA_PROVINCES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({getLocalizedRegion(p.region, language)})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* a) Topo: Hero da Província */}
      <section className="relative min-h-[460px] lg:min-h-[500px] flex items-center bg-[#0B2545] text-white overflow-hidden">
        {/* Background Image with Scrim */}
        <div className="absolute inset-0 z-0">
          <img
            src={heroImage}
            alt={province.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B2545] via-[#0B2545]/70 to-[#0B2545]/40" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B2545]/90 via-[#0B2545]/50 to-transparent" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
          <div className="max-w-3xl">
            
            {/* Region badge */}
            <div className="inline-flex items-center flex-wrap gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-extrabold uppercase tracking-wider mb-4">
              <MapPin className="w-3.5 h-3.5 text-orange-400" />
              <span>{t.ext.provinces.provinceOfPrefix} {province.name}</span>
              <span className="text-white/40">·</span>
              <span className="text-orange-200">{t.ext.provinces.regionPrefix} {province.region}</span>
              <span className="text-white/40">·</span>
              <span className="text-slate-300">{t.provinces.capital}: {province.capital}</span>
            </div>

            {/* Province Name & Tagline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-none mb-4">
              {province.name}
            </h1>
            <p className="text-lg sm:text-xl text-slate-100 font-medium leading-relaxed mb-6 max-w-2xl text-balance">
              {province.tagline}
            </p>

            {/* Real Database Counters Bar (Zero-Fiction Rule) */}
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 mb-8 flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm font-semibold">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="tabular-nums font-bold text-white">
                  {previewEntitiesMode ? previewEntities.length : realDatabaseEntities.length}
                </span>
                <span className="text-slate-200">{t.provinces.entitiesLabel}</span>
              </div>
              <span className="text-white/30 hidden sm:inline">|</span>
              <div>
                <span className="tabular-nums font-bold text-white">
                  {(previewEntitiesMode ? previewEntities : realDatabaseEntities).filter(e => e.category === 'hoteis').length}
                </span>
                <span className="text-slate-200 ml-1.5">{t.categories.hoteis}</span>
              </div>
              <span className="text-white/30 hidden sm:inline">|</span>
              <div>
                <span className="tabular-nums font-bold text-white">
                  {(previewEntitiesMode ? previewEntities : realDatabaseEntities).filter(e => e.category === 'guias').length}
                </span>
                <span className="text-slate-200 ml-1.5">{t.categories.guias}</span>
              </div>
              <span className="text-white/30 hidden sm:inline">|</span>
              <div>
                <span className="tabular-nums font-bold text-white">
                  {(previewEntitiesMode ? previewEntities : realDatabaseEntities).filter(e => e.category === 'restaurantes').length}
                </span>
                <span className="text-slate-200 ml-1.5">{t.categories.restaurantes}</span>
              </div>
              <span className="text-white/30 hidden sm:inline">|</span>
              <div>
                <span className="tabular-nums font-bold text-white">
                  {(previewEntitiesMode ? previewEntities : realDatabaseEntities).filter(e => e.category === 'saude').length}
                </span>
                <span className="text-slate-200 ml-1.5">{t.categories.saude}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => onOpenGps({
                  title: `${t.ext.provinces.provinceOfPrefix} ${province.name}`,
                  lat: province.centerCoordinates.latitude,
                  lng: province.centerCoordinates.longitude,
                  ref: `${t.provinces.capital}: ${province.capital}`,
                })}
                className="px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs sm:text-sm font-bold shadow-lg shadow-orange-600/30 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Navigation className="w-4 h-4" />
                <span>{t.provinces.directionsGpsBtn}</span>
              </button>

              <button
                onClick={() => {
                  const el = document.getElementById('province-map-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold border border-white/20 transition-all flex items-center gap-2 cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-orange-400" />
                <span>{t.provinces.viewOnMapBtn}</span>
              </button>

              <button
                onClick={onRequestGuide}
                className="px-5 py-3 rounded-xl bg-white text-[#0B2545] hover:bg-orange-50 hover:text-[#EA580C] text-xs sm:text-sm font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#EA580C]" />
                <span>{t.provinces.requestGuideInProvinceBtn}</span>
              </button>
            </div>

          </div>
        </div>
      </section>

      {/* b) Filtro do Turista, Sempre Visível (Sticky Filter Bar) */}
      <section className="sticky top-[125px] z-20 bg-white border-b border-slate-200 shadow-sm py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
              
              {/* Category Selector */}
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setSelectedHealthSubcategory('all');
                    setSelectedTransportServiceType('all');
                  }}
                  className="h-10 pl-3 pr-8 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#EA580C] cursor-pointer"
                >
                  <option value="all">{t.provinces.allCategoriesFilter}</option>
                  <option value="hoteis">{t.categories.hoteis}</option>
                  <option value="alojamentos">{t.categories.alojamentos}</option>
                  <option value="guias">{t.categories.guias}</option>
                  <option value="restaurantes">{t.categories.restaurantes}</option>
                  <option value="transportes_experiencias">{t.categories.transportes}</option>
                  <option value="saude">{t.categories.saude}</option>
                </select>
              </div>

              {/* Health Subcategory Filter */}
              {selectedCategory === 'saude' && (
                <div className="relative">
                  <select
                    value={selectedHealthSubcategory}
                    onChange={(e) => setSelectedHealthSubcategory(e.target.value)}
                    className="h-10 pl-3 pr-8 bg-emerald-50 hover:bg-emerald-100/80 text-emerald-900 text-xs font-bold rounded-xl border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
                  >
                    <option value="all">{t.ext.health.allSubcategoriesFilter}</option>
                    <option value="hospital_clinica">{t.ext.health.subcatHospital}</option>
                    <option value="farmacia">{t.ext.health.subcatPharmacy}</option>
                    <option value="dentista">{t.ext.health.subcatDentist}</option>
                    <option value="otica">{t.ext.health.subcatOptician}</option>
                    <option value="ambulancia">{t.ext.health.subcatAmbulance}</option>
                  </select>
                </div>
              )}

              {/* Transport & Fuel Subtype Filter */}
              {selectedCategory === 'transportes_experiencias' && (
                <div className="relative">
                  <select
                    value={selectedTransportServiceType}
                    onChange={(e) => setSelectedTransportServiceType(e.target.value)}
                    className="h-10 pl-3 pr-8 bg-teal-50 hover:bg-teal-100/80 text-teal-900 text-xs font-bold rounded-xl border border-teal-200 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                  >
                    <option value="all">{t.ext.transportFuel.allSubtypesFilter}</option>
                    <option value="transporte_experiencia">{t.ext.transportFuel.typeTransportExp}</option>
                    <option value="combustivel">{t.ext.transportFuel.typeFuelStation}</option>
                  </select>
                </div>
              )}

              {/* Price Filter */}
              <div className="relative">
                <select
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value)}
                  className="h-10 pl-3 pr-8 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#EA580C] cursor-pointer"
                >
                  <option value="all">{t.provinces.allPrices}</option>
                  <option value="upTo50k">{t.provinces.upTo50k}</option>
                  <option value="upTo100k">{t.provinces.upTo100k}</option>
                  <option value="above100k">{t.provinces.above100k}</option>
                </select>
              </div>

              {/* Date Input */}
              <div className="flex items-center gap-1.5 h-10 px-3 bg-slate-50 rounded-xl border border-slate-200">
                <Calendar className="w-3.5 h-3.5 text-[#EA580C]" />
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setDateFilter(nextDate);
                    onDateFilterChange?.(nextDate);
                  }}
                  className="text-xs font-medium text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                />
              </div>

              {/* Perto de Mim button */}
              <button
                onClick={() => {
                  const next = !nearMeActive;
                  setNearMeActive(next);
                  if (next && !touristLocation) {
                    void requestLiveGps();
                  }
                }}
                className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                  nearMeActive
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-orange-50 hover:text-[#EA580C]'
                }`}
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{t.search.nearMeBtn}</span>
              </button>

              {/* GPS Button */}
              <button
                onClick={() => onOpenGps({
                  title: `${t.ext.provinces.provinceOfPrefix} ${province.name}`,
                  lat: province.centerCoordinates.latitude,
                  lng: province.centerCoordinates.longitude,
                  ref: `${t.provinces.capital}: ${province.capital}`,
                })}
                className="h-10 px-3.5 rounded-xl text-xs font-bold bg-slate-50 text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-[#EA580C] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>GPS</span>
              </button>
            </div>

            {/* Demonstration preview toggle to inspect the 6 card types */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setPreviewEntitiesMode(!previewEntitiesMode)}
                className="h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer shadow-2xs"
              >
                <Eye className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>{previewEntitiesMode ? t.ext.provinces.hideDemoCards : t.ext.provinces.viewDemoCardsFormat}</span>
              </button>
              {onOpenEntity && (realDatabaseEntities.length > 0 || previewEntitiesMode) && (
                <button
                  onClick={() =>
                    onOpenEntity(
                      realDatabaseEntities[0]?.id ||
                        (sortedFiltered[0] ? mapCategoryToTestEntityId(sortedFiltered[0]) : 'hotel-praia-morena')
                    )
                  }
                  className="h-10 px-3.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t.entityPage.viewEntityBtn}</span>
                </button>
              )}
            </div>

          </div>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        
        {/* c & d) Listagem por Categoria: Entidades Principais e Secundárias */}
        <div>
          {/* Section Header */}
          <div className="mb-8">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#EA580C] bg-orange-100/70 px-3 py-1 rounded-full">
              {t.ext.provinces.operatorsInPrefix} {province.name}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545] tracking-tight mt-2">
              {t.provinces.primaryEntitiesTitle}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {t.provinces.primaryEntitiesSubtitle}
            </p>
          </div>

          {/* Real State: Empty or Populated with preview */}
          {primaryEntities.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-10 text-center max-w-2xl mx-auto shadow-2xs">
              <div className="w-14 h-14 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-[#0B2545] mb-2">
                {t.ext.provinces.noneYetTitle} {province.name}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
                {t.ext.provinces.noneYetDesc}
              </p>
              <button
                onClick={() => setPreviewEntitiesMode(true)}
                className="px-4 py-2.5 rounded-xl bg-orange-50 text-[#EA580C] hover:bg-orange-100 text-xs font-bold transition-colors cursor-pointer border border-orange-200"
              >
                {t.ext.provinces.previewCardsCta}
              </button>
            </div>
          ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {primaryEntities.map((entity) => {
                  const dist = getDistanceFromTourist(entity.latitude, entity.longitude, 'DRIVING');
                  return (
                    <EntityCardItem
                      key={entity.id}
                      entity={entity}
                      liveMeta={liveMetaById[entity.id]}
                      isPreviewMode={previewEntitiesMode}
                      distanceInfo={dist}
                      provinceName={province.name}
                      onOpenGps={onOpenGps}
                      onOpenChat={onOpenChat}
                      onOpenBooking={onOpenBooking}
                      onRequestGuide={onRequestGuide}
                      onOpenEntity={onOpenEntity}
                      selectedDate={dateFilter}
                      formatCurrencies={formatCurrencies}
                    />
                  );
                })}
              </div>
            )}

            {/* Secondary Entities Section (Também trabalham aqui) */}
            {secondaryEntities.length > 0 && (
              <div className="mt-14 pt-10 border-t border-slate-200">
                <div className="mb-6">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {t.ext.provinces.regionalCoverageBadge}
                  </span>
                  <h3 className="text-xl font-bold text-[#0B2545] mt-1">
                    {t.provinces.secondaryEntitiesTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500">
                    {t.provinces.secondaryEntitiesSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {secondaryEntities.map((entity) => {
                    const dist = getDistanceFromTourist(entity.latitude, entity.longitude, 'DRIVING');
                    return (
                      <EntityCardItem
                        key={entity.id}
                        entity={entity}
                        liveMeta={liveMetaById[entity.id]}
                        isPreviewMode={previewEntitiesMode}
                        distanceInfo={dist}
                        provinceName={province.name}
                        onOpenGps={onOpenGps}
                        onOpenChat={onOpenChat}
                        onOpenBooking={onOpenBooking}
                        onRequestGuide={onRequestGuide}
                        onOpenEntity={onOpenEntity}
                        selectedDate={dateFilter}
                        formatCurrencies={formatCurrencies}
                      />
                    );
                  })}
                </div>
              </div>
            )}
        </div>

        {/* f) "Sugestão de Dia": Roteiro Exemplar da Província */}
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-xs">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#EA580C] bg-orange-100/70 px-3 py-1 rounded-full">
              {t.provinces.daySuggestionBadge}
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545] tracking-tight mt-2 mb-2">
              {t.provinces.daySuggestionTitle} {province.name}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              {t.provinces.daySuggestionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Manhã */}
            <div className="bg-amber-50/50 rounded-2xl p-6 border border-amber-200/60 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-amber-700 font-extrabold text-xs uppercase tracking-wider mb-3">
                  <Sun className="w-4 h-4 text-amber-600" />
                  <span>{t.provinces.morningLabel} (08:00 - 12:00)</span>
                </div>
                <h4 className="text-base font-bold text-slate-900 mb-2">
                  {province.suggestedItinerary.morning.title}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {province.suggestedItinerary.morning.description}
                </p>
              </div>
              <span className="text-[11px] font-bold text-amber-800 bg-amber-100/80 px-2.5 py-1 rounded-md w-fit">
                {province.suggestedItinerary.morning.activityType}
              </span>
            </div>

            {/* Tarde */}
            <div className="bg-orange-50/50 rounded-2xl p-6 border border-orange-200/60 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-orange-700 font-extrabold text-xs uppercase tracking-wider mb-3">
                  <Sunset className="w-4 h-4 text-[#EA580C]" />
                  <span>{t.provinces.afternoonLabel} (12:30 - 17:30)</span>
                </div>
                <h4 className="text-base font-bold text-slate-900 mb-2">
                  {province.suggestedItinerary.afternoon.title}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {province.suggestedItinerary.afternoon.description}
                </p>
              </div>
              <span className="text-[11px] font-bold text-orange-800 bg-orange-100/80 px-2.5 py-1 rounded-md w-fit">
                {province.suggestedItinerary.afternoon.activityType}
              </span>
            </div>

            {/* Noite */}
            <div className="bg-blue-50/50 rounded-2xl p-6 border border-blue-200/60 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-blue-800 font-extrabold text-xs uppercase tracking-wider mb-3">
                  <Moon className="w-4 h-4 text-blue-600" />
                  <span>{t.provinces.eveningLabel} (18:30 - 22:30)</span>
                </div>
                <h4 className="text-base font-bold text-slate-900 mb-2">
                  {province.suggestedItinerary.evening.title}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {province.suggestedItinerary.evening.description}
                </p>
              </div>
              <span className="text-[11px] font-bold text-blue-900 bg-blue-100/80 px-2.5 py-1 rounded-md w-fit">
                {province.suggestedItinerary.evening.activityType}
              </span>
            </div>

          </div>
        </section>

        {/* e) Mapa & GPS Real: Google Maps / Offline Vector Map + Pacote Offline */}
        <section id="province-map-section" className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#EA580C] bg-orange-100/70 px-3 py-1 rounded-full">
                {t.ext.provinces.strictGpsBadge}
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0B2545] mt-1">
                {t.provinces.gpsMapTitle} {t.ext.provinces.inPrefix} {province.name}
              </h3>
              <p className="text-xs text-slate-500">
                {t.ext.provinces.gpsStrictNote}
              </p>
            </div>

            <button
              onClick={() => onOpenGps({
                title: `${t.ext.provinces.provinceOfPrefix} ${province.name}`,
                lat: province.centerCoordinates.latitude,
                lng: province.centerCoordinates.longitude,
                ref: `${t.provinces.capital}: ${province.capital}`,
              })}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-orange-50 hover:text-[#EA580C] text-slate-800 text-xs font-bold transition-colors flex items-center gap-1.5 w-fit cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>{t.ext.provinces.calcRouteToPrefix} {province.name}</span>
            </button>
          </div>

          <GpsPermissionBar defaultProvinceId={province.id} />

          <NhimyGoogleMap
            center={{
              lat: province.centerCoordinates.latitude,
              lng: province.centerCoordinates.longitude,
            }}
            zoom={10}
            heightStyle="360px"
            markers={provinceMapMarkers}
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
            provinceName={province.name}
            onSelectMarker={(id) => {
              if (onOpenEntity) {
                onOpenEntity(id);
              }
            }}
          />

          <OfflinePacksManager focusProvinceId={province.id} />
        </section>

        {/* g) Avaliações Reais de Turistas nesta Província */}
        {provinceReviews.length > 0 ? (
          <section className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#0B2545]">
                  {t.provinces.reviewsTitle}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {t.ext.reviews.realDataOnlyNote}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800 w-fit">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t.ext.reviews.verifiedCompletedBookingPill}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {provinceReviews.slice(0, 6).map((rev) => (
                <div
                  key={rev.id}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <p className="text-sm font-extrabold text-[#0B2545]">{rev.entityName}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatAnonymizedName(rev.touristName, language)} · {rev.stayDate}
                        </p>
                      </div>
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-xs font-extrabold text-[#0B2545] shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{rev.rating.toFixed(1)}</span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-700 leading-relaxed">
                      <AutoTranslatedText text={rev.comment} showOriginalToggle />
                    </div>
                  </div>

                  {rev.criteriaRatings && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70 text-[10px] font-bold text-slate-600">
                      <span className="px-2 py-0.5 bg-white rounded border border-slate-200">
                        {t.ext.reviews.criteriaCleanliness}: {rev.criteriaRatings.cleanliness}/5
                      </span>
                      <span className="px-2 py-0.5 bg-white rounded border border-slate-200">
                        {t.ext.reviews.criteriaService}: {rev.criteriaRatings.service}/5
                      </span>
                      <span className="px-2 py-0.5 bg-white rounded border border-slate-200">
                        {t.ext.reviews.criteriaLocation}: {rev.criteriaRatings.location}/5
                      </span>
                      <span className="px-2 py-0.5 bg-white rounded border border-slate-200">
                        {t.ext.reviews.criteriaValue}: {rev.criteriaRatings.value}/5
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-xs text-center max-w-3xl mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#0B2545] flex items-center justify-center mx-auto mb-4">
              <Users className="w-7 h-7" />
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#0B2545] mb-2">
              {t.provinces.reviewsTitle}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed">
              {t.provinces.reviewsEmptyDesc}
            </p>

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t.ext.provinces.transparencyReviewsBadge}</span>
            </div>
          </section>
        )}

      </div>

    </div>
  );
};

// Specialized Card Component Rendering each of the 6 Categories
interface EntityCardProps {
  entity: ProvinceEntity;
  liveMeta?: MapReadyEntity;
  isPreviewMode?: boolean;
  distanceInfo?: { km: number; etaMinutes: number } | null;
  provinceName: string;
  onOpenGps: (details?: { title: string; lat: number; lng: number; ref: string }) => void;
  onOpenChat: (target: ChatTargetEntity | string) => void;
  onOpenBooking: (targetOrName: string | BookingTargetPayload, category?: CategorySlug) => void;
  onRequestGuide: () => void;
  onOpenEntity?: (entityId: string) => void;
  selectedDate?: string;
  formatCurrencies: (aoa: number) => string;
}

const mapCategoryToTestEntityId = (entity: ProvinceEntity): string => {
  switch (entity.category) {
    case 'hoteis':
      return 'hotel-praia-morena';
    case 'alojamentos':
      return 'casa-caotinha-benguela';
    case 'guias':
      return 'guia-mateus-benguela';
    case 'restaurantes':
      return 'rest-sabor-restinga';
    case 'transportes_experiencias':
      return (entity as TransportEntity).transportServiceType === 'combustivel'
        ? 'combustivel-namibe-1'
        : 'transp-costa-sul';
    case 'saude':
      return 'saude-clinica-namibe';
  }
};

const EntityCardItem: React.FC<EntityCardProps> = ({
  entity: rawEntity,
  liveMeta,
  isPreviewMode,
  distanceInfo,
  provinceName,
  onOpenGps,
  onOpenChat,
  onOpenBooking,
  onRequestGuide,
  onOpenEntity,
  selectedDate,
  formatCurrencies,
}) => {
  const { t, language } = useTranslation();
  const entity = getLocalizedSampleProvinceEntity(rawEntity, language);
  const numberLocale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';
  const hasValidGps = isValidAngolaCoordinates(entity.latitude, entity.longitude);
  const isFuelCard =
    entity.category === 'transportes_experiencias' &&
    (entity as TransportEntity).transportServiceType === 'combustivel';
  const handleInspectEntity = () => {
    if (onOpenEntity) {
      onOpenEntity(isPreviewMode ? mapCategoryToTestEntityId(entity) : rawEntity.id);
    }
  };

  const getPriceForBooking = (): number => {
    if (entity.category === 'hoteis') return (entity as HotelEntity).priceAoa;
    if (entity.category === 'alojamentos') return (entity as HouseEntity).pricePerDayAoa;
    if (entity.category === 'guias') return (entity as GuideEntity).dailyRateAoa;
    if (entity.category === 'restaurantes') return (entity as RestaurantEntity).dishOfDayPriceAoa;
    if (entity.category === 'saude') return entity.pricePerCallAoa ?? 0;
    return (entity as TransportEntity).priceAoa;
  };

  const buildBookingPayload = (): BookingTargetPayload => ({
    entityId: entity.id,
    entityOwnerUid: liveMeta?.ownerUid,
    entityName: entity.name,
    category: entity.category,
    provinceName,
    totalAoa: getPriceForBooking(),
    photoUrl: entity.entrancePhotoUrl,
    paymentMethods: liveMeta?.paymentMethods,
    paymentInstructions: liveMeta?.paymentInstructions,
    isTestSample: Boolean(isPreviewMode),
    defaultCheckInDate: selectedDate || undefined,
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 hover:border-orange-300 hover:shadow-xl transition-all overflow-hidden flex flex-col justify-between group min-w-0">
      <div>
        
        {/* Photo Container with Verified Badge */}
        <div
          onClick={handleInspectEntity}
          className={`relative aspect-16/10 w-full bg-slate-100 overflow-hidden ${onOpenEntity ? 'cursor-pointer' : ''}`}
        >
          <img
            src={entity.entrancePhotoUrl}
            alt={entity.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* NHIMY VERIFICADO Badge */}
          <div className="absolute top-3 left-3 bg-[#0B2545]/90 backdrop-blur-md text-white text-[11px] font-extrabold px-2.5 py-1 rounded-md flex items-center gap-1.5 shadow-md border border-white/20">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t.verified.verifiedBadgeLabel}</span>
          </div>

          {/* Category Tag */}
          <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
            {entity.category === 'hoteis' && <Hotel className="w-3 h-3 text-blue-600" />}
            {entity.category === 'alojamentos' && <Home className="w-3 h-3 text-teal-600" />}
            {entity.category === 'guias' && <Compass className="w-3 h-3 text-amber-600" />}
            {entity.category === 'restaurantes' && <Utensils className="w-3 h-3 text-rose-600" />}
            {entity.category === 'transportes_experiencias' &&
              (isFuelCard ? (
                <Fuel className="w-3 h-3 text-teal-700" />
              ) : (
                <Car className="w-3 h-3 text-indigo-600" />
              ))}
            {entity.category === 'saude' && <HeartPulse className="w-3 h-3 text-emerald-600" />}
            <span>
              {entity.category === 'hoteis' ? t.categories.hoteis
                : entity.category === 'alojamentos' ? t.categories.alojamentos
                : entity.category === 'guias' ? t.categories.guias
                : entity.category === 'restaurantes' ? t.categories.restaurantes
                : entity.category === 'saude' ? t.categories.saude
                : isFuelCard
                  ? t.ext.transportFuel.typeFuelStation
                  : t.categories.transportes}
            </span>
          </div>

          {/* Door GPS verified tag or Pending badge */}
          <div
            className={`absolute bottom-2.5 left-2.5 backdrop-blur-md text-[10px] font-medium px-2 py-0.5 rounded flex items-center gap-1 ${
              hasValidGps
                ? 'bg-emerald-950/80 text-emerald-100'
                : 'bg-amber-950/85 text-amber-100'
            }`}
          >
            <MapPin className={`w-3 h-3 ${hasValidGps ? 'text-emerald-400' : 'text-amber-300'}`} />
            <span>{hasValidGps ? t.ext.provinces.gpsDoorAudited : t.ext.provinces.gpsLocationPending}</span>
          </div>

          {distanceInfo && hasValidGps && (
            <div className="absolute bottom-2.5 right-2.5 bg-blue-600/95 text-white text-[10px] font-bold px-2 py-0.5 rounded tabular-nums shadow">
              {formatDistanceLabel(distanceInfo.km)} · {formatEtaLabel(distanceInfo.etaMinutes)}
            </div>
          )}
        </div>

        {/* Content tailored to category */}
        <div className="p-5 min-w-0">
          
          <h4
            onClick={handleInspectEntity}
            className={`text-base font-bold text-slate-900 group-hover:text-[#EA580C] transition-colors mb-1 break-words ${onOpenEntity ? 'cursor-pointer' : ''}`}
          >
            {entity.name}
          </h4>

          <p className="text-xs text-slate-500 mb-3 flex items-center gap-1 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
            <span className="break-words">{entity.municipality} · {entity.referencePoint}</span>
          </p>

          {/* Category 1: HOTÉIS */}
          {entity.category === 'hoteis' && (
            <div className="space-y-2.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-500">{t.ext.provinces.rateNightLabel}</span>
                <span className="font-extrabold text-[#0B2545] text-sm tabular-nums text-right">
                  {formatCurrencies((entity as HotelEntity).priceAoa)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Check-in: {(entity as HotelEntity).checkInTime} · Check-out: {(entity as HotelEntity).checkOutTime}</span>
              </div>
              <div className="flex flex-wrap gap-1 pt-1">
                {(entity as HotelEntity).amenities.map((a, i) => (
                  <span key={i} className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Category 2: CASAS E ALOJAMENTOS */}
          {entity.category === 'alojamentos' && (
            <div className="space-y-2.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-500">{t.ext.provinces.priceDayLabel}</span>
                <span className="font-extrabold text-[#0B2545] text-sm tabular-nums text-right">
                  {formatCurrencies((entity as HouseEntity).pricePerDayAoa)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-slate-600">
                <span className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                  <span>{t.provinces.cardHouse.capacity}: {(entity as HouseEntity).guestCapacity} {t.ext.provinces.peopleSuffix}</span>
                </span>
                <span className="text-[11px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded truncate">
                  {(entity as HouseEntity).houseType}
                </span>
              </div>
            </div>
          )}

          {/* Category 3: GUIAS TURÍSTICOS */}
          {entity.category === 'guias' && (
            <div className="space-y-2.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-500">{t.ext.provinces.guideDailyRateLabel}</span>
                <span className="font-extrabold text-[#0B2545] text-sm tabular-nums text-right">
                  {formatCurrencies((entity as GuideEntity).dailyRateAoa)}
                </span>
              </div>
              <div className="flex items-center gap-1 text-slate-600 min-w-0">
                <Languages className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                <span className="truncate">{(entity as GuideEntity).languages.join(', ')} ({(entity as GuideEntity).age} {t.provinces.cardGuide.age})</span>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-1">
                <strong>{t.provinces.cardGuide.zones}:</strong> {(entity as GuideEntity).coverageZones.join(', ')}
              </p>
            </div>
          )}

          {/* Category 4: RESTAURANTES */}
          {entity.category === 'restaurantes' && (
            <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
              <div className="p-2.5 rounded-xl bg-orange-50/70 border border-orange-200/60">
                <div className="flex items-center justify-between font-bold text-slate-900 text-xs mb-0.5 gap-2">
                  <span className="text-[#EA580C]">🍽️ {t.provinces.cardRestaurant.dishOfDay}:</span>
                  <span className="tabular-nums">{(entity as RestaurantEntity).dishOfDayPriceAoa.toLocaleString(numberLocale)} Kz</span>
                </div>
                <p className="text-[11px] text-slate-700 font-medium break-words">
                  {(entity as RestaurantEntity).dishOfDayName}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="truncate">{(entity as RestaurantEntity).cuisineType}</span>
                <span className="shrink-0">{t.ext.provinces.openingHoursLabel} {(entity as RestaurantEntity).openingHours}</span>
              </div>
            </div>
          )}

          {/* Category 5: TRANSPORTES E EXPERIÊNCIAS (inclui Bombas de Combustível) */}
          {entity.category === 'transportes_experiencias' && (() => {
            const tr = entity as TransportEntity;
            if (isFuelCard) {
              const fuels = Array.isArray(tr.fuelTypesAvailable) ? tr.fuelTypesAvailable : [];
              return (
                <div className="space-y-2.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        tr.fuelOpen24h
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-teal-50 text-teal-800 border border-teal-200'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      <span>
                        {tr.fuelOpen24h
                          ? t.ext.transportFuel.open24hBadge
                          : tr.openingHours || t.ext.transportFuel.regularHoursBadge}
                      </span>
                    </span>
                    {!tr.fuelOpen24h && tr.openingHours && (
                      <span className="text-[11px] text-slate-500">{tr.openingHours}</span>
                    )}
                  </div>

                  {fuels.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {fuels.slice(0, 6).map((f, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 text-[10px] bg-teal-50 text-teal-900 border border-teal-200 px-2 py-0.5 rounded font-semibold"
                        >
                          <Fuel className="w-2.5 h-2.5 text-teal-700" />
                          <span>{getFuelTypeLabel(f, t.ext.transportFuel)}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">{t.ext.transportFuel.noFuelTypesHint}</p>
                  )}

                  {tr.priceAoa > 0 && (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-semibold text-slate-500">{t.ext.transportFuel.unitPerLiter}</span>
                      <span className="font-extrabold text-[#0B2545] text-sm tabular-nums text-right">
                        {formatCurrencies(tr.priceAoa)}
                      </span>
                    </div>
                  )}
                </div>
              );
            }
            return (
              <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-500">{t.ext.provinces.experienceValueLabel}</span>
                  <span className="font-extrabold text-[#0B2545] text-sm tabular-nums text-right">
                    {formatCurrencies(tr.priceAoa)}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-800 break-words">
                  {tr.experienceTitle}
                </p>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="truncate">{tr.vehicleOrActivityType}</span>
                  <span className="shrink-0">{tr.duration}</span>
                </div>
              </div>
            );
          })()}

          {/* Category 6: SAÚDE (5 subcategorias) */}
          {entity.category === 'saude' && (() => {
            const h = entity as HealthEntity;
            const subLabel =
              h.healthSubcategory === 'farmacia'
                ? t.ext.health.subcatPharmacy
                : h.healthSubcategory === 'dentista'
                  ? t.ext.health.subcatDentist
                  : h.healthSubcategory === 'otica'
                    ? t.ext.health.subcatOptician
                    : h.healthSubcategory === 'ambulancia'
                      ? t.ext.health.subcatAmbulance
                      : t.ext.health.subcatHospital;

            return (
              <div className="space-y-2.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                    {subLabel}
                  </span>
                  {h.openingHours && (
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#EA580C] shrink-0" />
                      <span className="truncate max-w-[140px]">{h.openingHours}</span>
                    </span>
                  )}
                </div>

                {h.healthSubcategory === 'hospital_clinica' && (
                  <div className="space-y-1.5">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded ${
                        h.emergency24h
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{h.emergency24h ? t.ext.health.available24hBadge : t.ext.health.noEmergencyBadge}</span>
                    </span>
                    {h.specialties.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {h.specialties.slice(0, 4).map((sp, i) => (
                          <span key={i} className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-medium">
                            {sp}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {h.healthSubcategory === 'farmacia' && (
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        h.nightDuty24h
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {h.nightDuty24h ? t.ext.health.nightDutyBadge : t.ext.health.standardHoursBadge}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        h.deliveryAvailable
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {h.deliveryAvailable ? t.ext.health.deliveryYesBadge : t.ext.health.deliveryNoBadge}
                    </span>
                  </div>
                )}

                {h.healthSubcategory === 'dentista' && (
                  <div className="space-y-1.5">
                    {h.specialties.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {h.specialties.slice(0, 4).map((sp, i) => (
                          <span key={i} className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-medium">
                            {sp}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {h.healthSubcategory === 'otica' && h.opticalServices.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {h.opticalServices.slice(0, 4).map((opt, i) => (
                      <span key={i} className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-medium">
                        {opt}
                      </span>
                    ))}
                  </div>
                )}

                {h.healthSubcategory === 'ambulancia' && (
                  <div className="space-y-1.5">
                    {h.ambulanceVehicleType && (
                      <p className="text-xs font-bold text-slate-800 truncate">{h.ambulanceVehicleType}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          h.emergency24h
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {h.emergency24h ? t.ext.health.available24hBadge : t.ext.health.noEmergencyBadge}
                      </span>
                      {h.coverageZones.length > 0 && (
                        <span className="text-[10px] text-slate-500 truncate">
                          {t.ext.health.coverageZonesLabel}: {h.coverageZones.slice(0, 2).join(', ')}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {(h.pricePerCallAoa > 0 || h.pricePerKmAoa > 0) && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="font-semibold text-slate-500">
                      {h.healthSubcategory === 'ambulancia'
                        ? t.ext.health.pricePerCallLabel
                        : t.ext.provinces.experienceValueLabel}
                    </span>
                    <div className="text-right">
                      {h.pricePerCallAoa > 0 && (
                        <span className="font-extrabold text-[#0B2545] text-sm tabular-nums block">
                          {formatCurrencies(h.pricePerCallAoa)}
                        </span>
                      )}
                      {h.healthSubcategory === 'ambulancia' && h.pricePerKmAoa > 0 && (
                        <span className="text-[10px] text-slate-500 tabular-nums">
                          + {h.pricePerKmAoa.toLocaleString(numberLocale)} Kz / km
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

        </div>
      </div>

      {/* Card Action Buttons (Tailored to card type) */}
      <div className="p-5 pt-0 space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => onOpenGps({
              title: entity.name,
              lat: entity.latitude,
              lng: entity.longitude,
              ref: entity.referencePoint,
            })}
            className="py-2 px-2 rounded-xl border border-slate-200 hover:bg-orange-50 hover:border-orange-300 text-slate-700 text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>GPS</span>
          </button>

          <button
            onClick={() =>
              onOpenChat({
                id: entity.id,
                name: entity.name,
                category: entity.category,
                photoUrl: entity.entrancePhotoUrl,
                provinceName,
                ownerUid: liveMeta?.ownerUid,
              })
            }
            className="py-2 px-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
            <span>Chat</span>
          </button>

          {entity.category === 'guias' ? (
            <button
              onClick={onRequestGuide}
              className="py-2 px-2 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
            >
              <span>{t.ext.provinces.actionAsk}</span>
            </button>
          ) : entity.category === 'restaurantes' ? (
            <button
              onClick={() => onOpenBooking(buildBookingPayload(), entity.category)}
              className="py-2 px-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
            >
              <span>{t.ext.provinces.actionMenu}</span>
            </button>
          ) : entity.category === 'saude' && (entity as HealthEntity).healthSubcategory === 'dentista' ? (
            <button
              onClick={() => onOpenBooking(buildBookingPayload(), entity.category)}
              className="py-2 px-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-2xs text-center leading-tight"
            >
              <span>{t.ext.health.scheduleAppointmentBtn}</span>
            </button>
          ) : (
            <button
              onClick={() => onOpenBooking(buildBookingPayload(), entity.category)}
              className="py-2 px-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
            >
              <span>{t.ext.provinces.actionBook}</span>
            </button>
          )}
        </div>
        {onOpenEntity && (
          <button
            onClick={handleInspectEntity}
            className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-orange-50 text-[#0B2545] hover:text-[#EA580C] border border-slate-200 hover:border-orange-200 text-xs font-bold transition-colors cursor-pointer"
          >
            {t.entityPage.viewEntityBtn}
          </button>
        )}
      </div>

    </div>
  );
};
