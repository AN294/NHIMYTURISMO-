import React, { useEffect, useState } from 'react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { useTranslation } from '../../i18n';
import { getLocalizedProvince } from '../../i18n/angolaTranslations';
import { extendedTranslations } from '../../i18n/extendedTranslations';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import { useGps } from '../../contexts/GpsContext';
import { db } from '../../lib/firebase';
import { AutoTranslatedText } from '../../components/common/AutoTranslatedText';
import { CriteriaReviewComposer } from '../../components/reviews/CriteriaReviewComposer';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { TEST_ENTITIES_DETAIL } from '../../data/entityDetailsData';
import {
  BookingTargetPayload,
  CategorySlug,
  ChatTargetEntity,
  EntityCalendarSlotDoc,
  EntityCatalogItemDoc,
  EntityDetailRecord,
  HealthSubcategory,
  PaymentMethodSlug,
  WeeklyDayKey,
} from '../../types';
import { hasFeaturedPhoto, isValidHealthSubcategory } from '../../lib/healthHelpers';
import {
  getFuelTypeLabel,
  normalizeTransportServiceType,
} from '../../lib/transportHelpers';
import { formatResponseTimeLabel } from '../../lib/chatService';
import { formatAnonymizedName } from '../../lib/privacyLabels';
import { VerificationDocsModal } from '../../components/modals/VerificationDocsModal';
import {
  formatDistanceLabel,
  formatEtaLabel,
  isValidAngolaCoordinates,
} from '../../lib/geocoding';
import { NhimyGoogleMap, type NhimyMapPin } from '../../components/gps/NhimyGoogleMap';
import { GpsPermissionBar } from '../../components/gps/GpsPermissionBar';
import { OfflinePacksManager } from '../../components/gps/OfflinePacksManager';
import {
  ArrowLeft,
  Award,
  Calendar,
  CalendarDays,
  Car,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  FileCheck,
  Film,
  Fuel,
  Heart,
  HeartPulse,
  Home,
  Hotel,
  Image as ImageIcon,
  Languages,
  Lock,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Utensils,
  XCircle,
} from 'lucide-react';

interface EntityPageViewProps {
  entityId: string;
  customEntity?: EntityDetailRecord | null;
  initialDate?: string;
  onSelectEntity: (entityId: string) => void;
  onBackToProvince: (provinceId: string) => void;
  onBackToHome: () => void;
  onBackToEntityPanel?: () => void;
  onOpenGps: (details: { title: string; lat: number; lng: number; ref: string }) => void;
  onOpenChat: (target: ChatTargetEntity | string) => void;
  onOpenBooking: (targetOrName: string | BookingTargetPayload, category?: CategorySlug) => void;
  onOpenSos?: () => void;
  onOpenTouristArea?: () => void;
}

export const EntityPageView: React.FC<EntityPageViewProps> = ({
  entityId,
  customEntity,
  initialDate = '',
  onSelectEntity,
  onBackToProvince,
  onBackToHome,
  onBackToEntityPanel,
  onOpenGps,
  onOpenChat,
  onOpenBooking,
  onOpenSos,
  onOpenTouristArea,
}) => {
  const { language, t } = useTranslation();
  const {
    touristLocation,
    publicMapEntities,
    allPublicReviews,
    getEntityReviewStats,
    getDistanceFromTourist,
  } = useGps();
  const {
    authUser: touristAuthUser,
    userAccount: touristUserAccount,
    touristProfile,
    bookings: touristBookings,
    reviews: touristReviews,
    isFavorite,
    toggleFavorite,
  } = useTouristAuth();

  const [liveCatalogItems, setLiveCatalogItems] = useState<EntityCatalogItemDoc[]>([]);
  const [liveCalendarSlots, setLiveCalendarSlots] = useState<EntityCalendarSlotDoc[]>([]);

  // Resolve entity from custom preview, live publicEntities Firestore collection, or static test data store
  const staticMatch = TEST_ENTITIES_DETAIL.find((item) => item.id === entityId);
  const liveMatch = publicMapEntities.find(
    (item) =>
      Boolean(item.isFirestoreBacked) &&
      (item.id === entityId || (staticMatch && item.name === staticMatch.name))
  );

  const liveEntitySubId = !customEntity && liveMatch?.isFirestoreBacked ? liveMatch.id : null;

  useEffect(() => {
    if (!liveEntitySubId) {
      setLiveCatalogItems([]);
      setLiveCalendarSlots([]);
      return;
    }

    let cancelled = false;
    const cacheKey = `nhimy_entity_sub_${liveEntitySubId}`;
    try {
      const cachedRaw = sessionStorage.getItem(cacheKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as {
          ts: number;
          catalog: EntityCatalogItemDoc[];
          calendar: EntityCalendarSlotDoc[];
        };
        if (parsed && Date.now() - parsed.ts < 45000) {
          setLiveCatalogItems(parsed.catalog || []);
          setLiveCalendarSlots(parsed.calendar || []);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    Promise.all([
      getDocs(query(collection(db, 'entities', liveEntitySubId, 'catalogItems'), limit(100))),
      getDocs(query(collection(db, 'entities', liveEntitySubId, 'calendar'), limit(180))),
    ])
      .then(([catSnap, calSnap]) => {
        if (cancelled) return;
        const catalog = catSnap.docs.map((d) => ({
          ...(d.data() as Omit<EntityCatalogItemDoc, 'id'>),
          id: d.id,
        }));
        const calendar = calSnap.docs
          .map((d) => ({
            ...(d.data() as Omit<EntityCalendarSlotDoc, 'id'>),
            id: d.id,
          }))
          .sort((a, b) => a.date.localeCompare(b.date));
        setLiveCatalogItems(catalog);
        setLiveCalendarSlots(calendar);
        try {
          sessionStorage.setItem(
            cacheKey,
            JSON.stringify({ ts: Date.now(), catalog, calendar })
          );
        } catch {
          // ignore quota errors
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [liveEntitySubId]);

  const buildFromLiveMapEntity = (): EntityDetailRecord | null => {
    if (!liveMatch) return null;
    const rawProv =
      ANGOLA_PROVINCES.find((p) => p.id === liveMatch.primaryProvinceId) || ANGOLA_PROVINCES[0];
    const prov = getLocalizedProvince(rawProv, language);
    const photo = liveMatch.entrancePhotoUrl || prov.imageUrl || '';
    const descFallback = liveMatch.referencePoint
      ? `${liveMatch.name} — ${liveMatch.referencePoint}.`
      : t.ext.entityPage.dynamicFallbackDescription;

    const mergedGallery = Array.from(
      new Set([
        ...(photo ? [photo] : []),
        ...(liveMatch.galleryPhotos || []).map((u) => u.trim()).filter(Boolean),
        ...liveCatalogItems.filter((c) => Boolean(c.photoUrl?.trim())).map((c) => c.photoUrl),
      ])
    ).slice(0, 8);

    const liveReviews = allPublicReviews.filter((r) => r.entityId === liveMatch.id);
    const liveStats = getEntityReviewStats(liveMatch.id);

    return {
      id: liveMatch.id,
      isTestSample: false,
      name: liveMatch.name,
      category: liveMatch.category,
      primaryProvinceId: liveMatch.primaryProvinceId,
      primaryProvinceName: prov.name,
      otherProvinces: liveMatch.otherProvinces || [],
      municipality: liveMatch.municipality || prov.capital,
      referencePoint: liveMatch.referencePoint || prov.capital,
      description: {
        pt: liveMatch.descriptionPt?.trim() || descFallback,
        en: liveMatch.descriptionEn?.trim() || liveMatch.descriptionPt?.trim() || descFallback,
        fr: liveMatch.descriptionFr?.trim() || liveMatch.descriptionPt?.trim() || descFallback,
      },
      coverPhotoUrl: photo,
      entrancePhotoUrl: photo,
      galleryPhotos: mergedGallery.map((url) => ({
        url,
        caption: { pt: liveMatch.name, en: liveMatch.name, fr: liveMatch.name },
      })),
      hasPromoVideoPlaceholder: !liveMatch.promoVideoUrl?.trim(),
      promoVideoUrl: liveMatch.promoVideoUrl?.trim() || undefined,
      verifiedBadge: liveMatch.verifiedBadge,
      rating: liveStats.averageRating,
      reviewsCount: liveStats.count,
      reviews: liveReviews.map((r) => ({
        id: r.id,
        touristName: r.touristName,
        stayDate: r.stayDate || '',
        serviceName: r.serviceName,
        rating: r.rating,
        criteriaRatings: r.criteriaRatings,
        comment: r.comment,
        replyText: r.replyText || undefined,
        repliedAt: r.repliedAt || undefined,
        isVerifiedBooking: true,
      })),
      ownerUid: liveMatch.ownerUid,
      contactPhone: liveMatch.contactPhone?.trim() || undefined,
      paymentMethods: liveMatch.paymentMethods || [],
      paymentInstructions: liveMatch.paymentInstructions || '',
      openingHours: liveMatch.openingHours,
      avgResponseMinutes: liveMatch.avgResponseMinutes ?? null,
      responseCount: liveMatch.responseCount || 0,
      latitude: liveMatch.latitude,
      longitude: liveMatch.longitude,
      basePriceAoa: liveMatch.basePriceAoa || 0,
      basePriceUnit:
        liveMatch.category === 'saude'
          ? {
              pt:
                liveMatch.healthSubcategory === 'ambulancia'
                  ? extendedTranslations.pt.ext.health.unitPerCall
                  : extendedTranslations.pt.ext.health.unitPerService,
              en:
                liveMatch.healthSubcategory === 'ambulancia'
                  ? extendedTranslations.en.ext.health.unitPerCall
                  : extendedTranslations.en.ext.health.unitPerService,
              fr:
                liveMatch.healthSubcategory === 'ambulancia'
                  ? extendedTranslations.fr.ext.health.unitPerCall
                  : extendedTranslations.fr.ext.health.unitPerService,
            }
          : {
              pt: t.ext.entityPage.dynamicBasePriceUnit,
              en: t.ext.entityPage.dynamicBasePriceUnit,
              fr: t.ext.entityPage.dynamicBasePriceUnit,
            },
      availabilityMonthLabel: {
        pt: extendedTranslations.pt.ext.entityPage.dynamicMonthLabel,
        en: extendedTranslations.en.ext.entityPage.dynamicMonthLabel,
        fr: extendedTranslations.fr.ext.entityPage.dynamicMonthLabel,
      },
      availabilityCalendar: liveCalendarSlots.map((slot) => ({
        date: slot.date,
        dayNumber: Number(slot.date.split('-')[2]) || 1,
        status: slot.status,
      })),
      relatedEntityIds: [],
      hotelDetails:
        liveMatch.category === 'hoteis'
          ? {
              rooms: liveCatalogItems
                .filter((c) => c.itemType === 'room')
                .map((c) => ({
                  id: c.id,
                  name: { pt: c.title, en: c.title, fr: c.title },
                  photoUrl: c.photoUrl || photo,
                  hasVideoPreview: Boolean(c.videoUrl),
                  pricePerNightAoa: c.priceAoa,
                  capacity: c.capacity || 2,
                  isAvailable: c.isAvailable,
                  bedType: { pt: c.description, en: c.description, fr: c.description },
                })),
              additionalServices: (liveMatch.hotelExtraServices || []).map((srv, idx) => ({
                id: String(idx),
                label: { pt: srv, en: srv, fr: srv },
                included: true,
              })),
            }
          : undefined,
      houseDetails:
        liveMatch.category === 'alojamentos'
          ? {
              options: liveCatalogItems
                .filter((c) => c.itemType === 'house_unit')
                .map((c) => ({
                  id: c.id,
                  title: { pt: c.title, en: c.title, fr: c.title },
                  description: { pt: c.description, en: c.description, fr: c.description },
                  photoUrl: c.photoUrl || photo,
                  pricePerDayAoa: c.priceAoa,
                  guests: c.capacity || 2,
                  bedrooms: 1,
                  isFullHouse: liveMatch.houseFullOrRoomsMode === 'full_house',
                  isAvailable: c.isAvailable,
                })),
              amenities: (liveMatch.houseAmenities || []).map((a) => ({
                pt: a,
                en: a,
                fr: a,
              })),
              checkIn: liveMatch.houseCheckIn,
              checkOut: liveMatch.houseCheckOut,
              smokingAllowed: liveMatch.houseSmokingAllowed,
              petsAllowed: liveMatch.housePetsAllowed,
              videoUrl: liveMatch.houseVideoUrl,
            }
          : undefined,
      guideDetails:
        liveMatch.category === 'guias'
          ? {
              guideFullName: liveMatch.name,
              languages: liveMatch.guideLanguages || ['Português'],
              excursions: liveCatalogItems
                .filter((c) => c.itemType === 'excursion')
                .map((c) => ({
                  id: c.id,
                  title: { pt: c.title, en: c.title, fr: c.title },
                  description: { pt: c.description, en: c.description, fr: c.description },
                  photoUrl: c.photoUrl || photo,
                  hasVideoPreview: Boolean(c.videoUrl),
                  priceAoa: c.priceAoa,
                  duration: { pt: c.duration || '4h', en: c.duration || '4h', fr: c.duration || '4h' },
                  gpsPoint: {
                    label: c.gpsStartLabel || prov.capital,
                    latitude: c.gpsStartLat ?? liveMatch.latitude,
                    longitude: c.gpsStartLng ?? liveMatch.longitude,
                  },
                })),
            }
          : undefined,
      restaurantDetails:
        liveMatch.category === 'restaurantes'
          ? {
              dailyDish: {
                name: {
                  pt: liveMatch.dailyDishName || extendedTranslations.pt.ext.entityPanel.previewDailyDish,
                  en: liveMatch.dailyDishName || extendedTranslations.en.ext.entityPanel.previewDailyDish,
                  fr: liveMatch.dailyDishName || extendedTranslations.fr.ext.entityPanel.previewDailyDish,
                },
                photoUrl: liveMatch.dailyDishPhotoUrl || photo,
                priceAoa: liveMatch.dailyDishPriceAoa || liveMatch.basePriceAoa,
                availableUntil: liveMatch.dailyDishAvailableUntil || '15:30',
              },
              weeklyMenu: liveMatch.weeklyMenu || [],
              menuItems: liveCatalogItems
                .filter((c) => c.itemType === 'dish' && Boolean(c.photoUrl?.trim()))
                .map((c) => ({
                  id: c.id,
                  name: { pt: c.title, en: c.title, fr: c.title },
                  description: { pt: c.description, en: c.description, fr: c.description },
                  photoUrl: c.photoUrl,
                  priceAoa: c.priceAoa,
                  categoryLabel: { pt: 'Menu', en: 'Menu', fr: 'Menu' },
                })),
            }
          : undefined,
      transportDetails:
        liveMatch.category === 'transportes_experiencias'
          ? {
              serviceType: normalizeTransportServiceType(liveMatch.transportServiceType),
              fuelTypesAvailable: liveMatch.fuelTypesAvailable || [],
              open24h: Boolean(liveMatch.fuelOpen24h),
              packages: liveCatalogItems
                .filter((c) => c.itemType === 'transport_package')
                .map((c) => ({
                  id: c.id,
                  title: { pt: c.title, en: c.title, fr: c.title },
                  photoUrl: c.photoUrl || photo,
                  driverOrGuideName: c.driverName || liveMatch.name,
                  vehicleInfo: {
                    pt: c.vehicleInfo || c.description,
                    en: c.vehicleInfo || c.description,
                    fr: c.vehicleInfo || c.description,
                  },
                  priceAoa: c.priceAoa,
                  duration: { pt: c.duration || '1 dia', en: c.duration || '1 day', fr: c.duration || '1 jour' },
                  includes: c.gpsStartLabel
                    ? [
                        {
                          pt: `${c.gpsStartLabel} → ${c.gpsEndLabel || ''}`,
                          en: `${c.gpsStartLabel} → ${c.gpsEndLabel || ''}`,
                          fr: `${c.gpsStartLabel} → ${c.gpsEndLabel || ''}`,
                        },
                      ]
                    : [],
                })),
            }
          : undefined,
      healthDetails:
        liveMatch.category === 'saude'
          ? (() => {
              const subcategory: HealthSubcategory = isValidHealthSubcategory(
                liveMatch.healthSubcategory
              )
                ? liveMatch.healthSubcategory
                : 'hospital_clinica';
              return {
                subcategory,
                specialties: liveMatch.healthSpecialties || [],
                emergency24h: Boolean(liveMatch.healthEmergency24h),
                nightDuty24h: Boolean(liveMatch.healthNightDuty24h),
                deliveryAvailable: Boolean(liveMatch.healthDeliveryAvailable),
                opticalServices: liveMatch.healthOpticalServices || [],
                ambulanceVehicleType: liveMatch.healthAmbulanceVehicleType || '',
                ambulanceEquipment: liveMatch.healthAmbulanceEquipment || [],
                coverageZones: liveMatch.healthCoverageZones || [],
                pricePerKmAoa: liveMatch.healthPricePerKmAoa || 0,
                services: liveCatalogItems
                  .filter((c) => c.itemType === 'health_service')
                  .map((c) => ({
                    id: c.id,
                    subcategory: isValidHealthSubcategory(c.healthSubcategory)
                      ? c.healthSubcategory
                      : subcategory,
                    title: { pt: c.title, en: c.title, fr: c.title },
                    description: { pt: c.description, en: c.description, fr: c.description },
                    photoUrl: c.photoUrl || '',
                    priceAoa: c.priceAoa,
                    isAvailable: c.isAvailable,
                    duration: c.duration
                      ? { pt: c.duration, en: c.duration, fr: c.duration }
                      : undefined,
                  })),
              };
            })()
          : undefined,
    };
  };

  const baseEntity: EntityDetailRecord =
    customEntity || buildFromLiveMapEntity() || staticMatch || TEST_ENTITIES_DETAIL[0];

  // Always overlay real verified Firestore reviews if any exist for this entityId
  const externalReviews = !customEntity
    ? allPublicReviews.filter((r) => r.entityId === baseEntity.id)
    : [];
  const externalStats = !customEntity ? getEntityReviewStats(baseEntity.id) : null;

  const entity: EntityDetailRecord =
    externalReviews.length > 0 && externalStats && baseEntity.reviews.length === 0
      ? {
          ...baseEntity,
          rating: externalStats.averageRating,
          reviewsCount: externalStats.count,
          reviews: externalReviews.map((r) => ({
            id: r.id,
            touristName: r.touristName,
            stayDate: r.stayDate || '',
            serviceName: r.serviceName,
            rating: r.rating,
            criteriaRatings: r.criteriaRatings,
            comment: r.comment,
            replyText: r.replyText || undefined,
            repliedAt: r.repliedAt || undefined,
            isVerifiedBooking: true,
          })),
        }
      : baseEntity;

  const isCustomUserContent = !entity.isTestSample;
  const numberLocale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';

  const renderEntityText = (rawText?: string | null, showToggle = false) => {
    const val = (rawText || '').trim();
    if (!val) return null;
    if (isCustomUserContent && language !== 'pt') {
      return <AutoTranslatedText text={val} sourceLangHint="pt" showOriginalToggle={showToggle} />;
    }
    return <span className="min-w-0 break-words">{val}</span>;
  };

  const formatGuideLangName = (langName: string) => {
    const clean = langName.trim().toLowerCase();
    if (clean === 'português' || clean === 'portugues') {
      return language === 'en' ? 'Portuguese' : language === 'fr' ? 'Portugais' : langName;
    }
    if (clean === 'inglês' || clean === 'ingles') {
      return language === 'en' ? 'English' : language === 'fr' ? 'Anglais' : langName;
    }
    if (clean === 'francês' || clean === 'frances') {
      return language === 'en' ? 'French' : language === 'fr' ? 'Français' : langName;
    }
    return langName;
  };

  const resolvedAvgResponseMinutes = liveMatch?.avgResponseMinutes ?? null;
  const resolvedResponseCount = liveMatch?.responseCount ?? 0;
  const chatPayload: ChatTargetEntity = {
    id: entity.id,
    name: entity.name,
    category: entity.category,
    photoUrl: entity.entrancePhotoUrl || entity.coverPhotoUrl,
    provinceName: entity.primaryProvinceName,
    ownerUid: liveMatch?.ownerUid || undefined,
  };

  const hasValidEntityGps = isValidAngolaCoordinates(entity.latitude, entity.longitude);
  const drivingDist = hasValidEntityGps
    ? getDistanceFromTourist(entity.latitude, entity.longitude, 'DRIVING')
    : null;
  const walkingDist = hasValidEntityGps
    ? getDistanceFromTourist(entity.latitude, entity.longitude, 'WALKING')
    : null;

  const [activeGalleryIndex, setActiveGalleryIndex] = useState(0);
  const [videoPreviewActive, setVideoPreviewActive] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState<'AOA' | 'USD' | 'EUR'>('AOA');
  const [selectedDay, setSelectedDay] = useState<string | null>(initialDate || null);
  const [docsModalOpen, setDocsModalOpen] = useState(false);

  useEffect(() => {
    setSelectedDay(initialDate || null);
  }, [initialDate, entityId]);

  const paymentMethodLabel = (slug: PaymentMethodSlug): string => {
    switch (slug) {
      case 'multicaixa_express':
        return t.ext.payments.labelMulticaixa;
      case 'tpa':
        return t.ext.payments.labelTpa;
      case 'visa':
        return t.ext.payments.labelVisa;
      case 'mastercard':
        return t.ext.payments.labelMastercard;
      case 'transferencia':
        return t.ext.payments.labelTransfer;
      case 'local':
        return t.ext.payments.labelLocal;
    }
  };

  const buildBookingPayload = (
    serviceName?: string,
    totalAoa?: number,
    photoUrl?: string
  ): BookingTargetPayload => ({
    entityId: entity.id,
    entityName: entity.name,
    entityOwnerUid: entity.ownerUid || liveMatch?.ownerUid,
    category: entity.category,
    provinceName: entity.primaryProvinceName,
    serviceName: serviceName || entity.name,
    totalAoa: totalAoa ?? entity.basePriceAoa,
    paymentMethods: entity.paymentMethods || liveMatch?.paymentMethods || [],
    paymentInstructions: entity.paymentInstructions || liveMatch?.paymentInstructions || '',
    photoUrl: photoUrl || entity.coverPhotoUrl,
    isTestSample: entity.isTestSample,
    defaultCheckInDate: selectedDay || undefined,
  });

  const eligibleEntityBookings =
    !customEntity &&
    touristAuthUser &&
    touristAuthUser.emailVerified &&
    touristUserAccount?.role === 'tourist'
      ? touristBookings.filter(
          (b) =>
            b.entityId === entity.id &&
            b.status === 'completed' &&
            !touristReviews.some((r) => r.bookingId === b.id)
        )
      : [];

  // Indicative conversion rates derived from base AOA price in database
  const convertAoa = (aoa: number) => ({
    aoa,
    usd: Math.round(aoa / 950),
    eur: Math.round(aoa / 1020),
  });

  const formatPrimaryCurrency = (aoa: number) => {
    const { usd, eur } = convertAoa(aoa);
    if (selectedCurrency === 'USD') return `$${usd.toLocaleString('en-US')} USD`;
    if (selectedCurrency === 'EUR') return `€${eur.toLocaleString('fr-FR')} EUR`;
    return `${aoa.toLocaleString(numberLocale)} Kz`;
  };

  const getCategoryLabel = (cat: CategorySlug) => {
    switch (cat) {
      case 'hoteis':
        return t.categories.hoteis;
      case 'alojamentos':
        return t.categories.alojamentos;
      case 'guias':
        return t.categories.guias;
      case 'restaurantes':
        return t.categories.restaurantes;
      case 'transportes_experiencias':
        return t.categories.transportes;
      case 'saude':
        return t.categories.saude;
    }
  };

  const getCategoryIcon = (cat: CategorySlug) => {
    switch (cat) {
      case 'hoteis':
        return Hotel;
      case 'alojamentos':
        return Home;
      case 'guias':
        return Compass;
      case 'restaurantes':
        return Utensils;
      case 'transportes_experiencias':
        return Car;
      case 'saude':
        return HeartPulse;
    }
  };

  const isFuelStation =
    entity.category === 'transportes_experiencias' &&
    entity.transportDetails?.serviceType === 'combustivel';
  const CategoryIcon = isFuelStation ? Fuel : getCategoryIcon(entity.category);
  const activePhoto =
    entity.galleryPhotos[activeGalleryIndex]?.url || entity.coverPhotoUrl;

  const relatedEntities: Pick<
    EntityDetailRecord,
    'id' | 'name' | 'category' | 'primaryProvinceName' | 'coverPhotoUrl' | 'basePriceAoa' | 'basePriceUnit'
  >[] = entity.isTestSample
    ? entity.relatedEntityIds
        .map((relId) => TEST_ENTITIES_DETAIL.find((item) => item.id === relId))
        .filter((item): item is EntityDetailRecord => Boolean(item))
    : publicMapEntities
        .filter(
          (m) =>
            m.isFirestoreBacked &&
            m.id !== entity.id &&
            m.primaryProvinceId === entity.primaryProvinceId
        )
        .slice(0, 3)
        .map((m) => {
          const rawRelProv = ANGOLA_PROVINCES.find((p) => p.id === m.primaryProvinceId);
          return {
            id: m.id,
            name: m.name,
            category: m.category,
            primaryProvinceName: rawRelProv
              ? getLocalizedProvince(rawRelProv, language).name
              : m.primaryProvinceId,
            coverPhotoUrl:
              m.entrancePhotoUrl ||
              rawRelProv?.imageUrl ||
              '/images/hotel_praia_morena_benguela_1794563554350.jpg',
            basePriceAoa: m.basePriceAoa || 0,
            basePriceUnit:
              m.category === 'hoteis' || m.category === 'alojamentos'
                ? { pt: 'por noite', en: 'per night', fr: 'par nuit' }
                : { pt: 'por serviço', en: 'per service', fr: 'par service' },
          };
        });

  const baseCurrencies = convertAoa(entity.basePriceAoa);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-20 pb-20 lg:pb-12">
      {/* Top Breadcrumb & Category Test Switcher */}
      <div className="bg-white border-b border-slate-200/80 sticky top-20 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {onBackToEntityPanel && customEntity && (
              <>
                <button
                  onClick={onBackToEntityPanel}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#133E87] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>{t.entityPanel.backToPanelBtn}</span>
                </button>
                <span className="text-slate-300">|</span>
              </>
            )}
            <button
              onClick={() => onBackToProvince(entity.primaryProvinceId)}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0B2545] hover:text-[#EA580C] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                {t.entityPage.backToProvince} ({entity.primaryProvinceName})
              </span>
            </button>
            <span className="text-slate-300">|</span>
            <button
              onClick={onBackToHome}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              {t.nav.backToHome}
            </button>
          </div>

          {/* Test Switcher across all 6 categories (only when viewing static sample previews) */}
          {!customEntity && entity.isTestSample && (
            <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1 sm:pb-0">
              <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">
                {t.entityPage.testSwitcherLabel}
              </span>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                {TEST_ENTITIES_DETAIL.map((sample) => (
                  <button
                    key={sample.id}
                    onClick={() => {
                      setActiveGalleryIndex(0);
                      setVideoPreviewActive(false);
                      setSelectedDay(null);
                      onSelectEntity(sample.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                      sample.id === entity.id
                        ? 'bg-[#0B2545] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    {getCategoryLabel(sample.category)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Test Sample Transparency Bar */}
      {entity.isTestSample && (
        <div className="bg-amber-50 border-b border-amber-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 text-[11px] sm:text-xs font-medium text-amber-900 flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>{t.entityPage.testSampleNotice}</span>
          </div>
        </div>
      )}

      {/* a) CAPA: Foto Principal, Espaço para Vídeo Curto, Selo Dourado & Galeria Deslizante */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
          <div className="relative rounded-3xl overflow-hidden bg-[#0B2545] aspect-[16/9] max-h-[500px] w-full shadow-lg border border-slate-200">
            {!videoPreviewActive ? (
              <img
                src={activePhoto}
                alt={entity.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center transition-all duration-500"
              />
            ) : entity.promoVideoUrl ? (
              <div className="w-full h-full bg-black relative">
                <video
                  src={entity.promoVideoUrl}
                  controls
                  autoPlay
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0B2545] via-[#133E87] to-[#0B2545] flex flex-col items-center justify-center text-white p-6 text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#EA580C]/20 border border-[#EA580C] flex items-center justify-center mb-4">
                  <Film className="w-8 h-8 text-[#EA580C]" />
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold mb-1">
                  {t.entityPage.videoPlaceholderTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-md mb-4">
                  {t.entityPage.videoPlaceholderSub} — {entity.name}
                </p>
                <button
                  onClick={() => setVideoPreviewActive(false)}
                  className="px-4 py-2 rounded-xl bg-white text-[#0B2545] text-xs font-bold hover:bg-orange-50 transition-colors cursor-pointer"
                >
                  {t.entityPage.backToPhotoLabel}
                </button>
              </div>
            )}

            {/* Contrast scrim */}
            {!videoPreviewActive && (
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25 pointer-events-none" />
            )}

            {/* Golden Verified Badge (ONLY shown if verifiedBadge === true) */}
            {entity.verifiedBadge && (
              <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-slate-950 shadow-xl border border-yellow-200">
                <Award className="w-4 h-4 text-slate-950 stroke-[2.5]" />
                <div className="flex flex-col leading-none">
                  <span className="text-xs font-black tracking-wide">
                    {t.entityPage.goldBadgeLabel}
                  </span>
                  {entity.verifiedDate && (
                    <span className="text-[10px] font-bold text-slate-900/80 mt-0.5 tabular-nums">
                      {t.entityPage.verifiedSince} {entity.verifiedDate}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Short Video / Real Promo Video Toggle */}
            {(entity.hasPromoVideoPlaceholder || Boolean(entity.promoVideoUrl)) && (
              <button
                onClick={() => setVideoPreviewActive(!videoPreviewActive)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10 px-3.5 py-2 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md text-white text-xs font-bold border border-white/20 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-[#EA580C] fill-[#EA580C]" />
                <span>{videoPreviewActive ? t.entityPage.photoLabel : t.entityPage.videoPlaceholderTitle}</span>
              </button>
            )}

            {/* Caption overlay */}
            {!videoPreviewActive && (
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 z-10 flex flex-wrap items-end justify-between gap-3 text-white">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-orange-300 flex items-center gap-1.5 mb-1">
                    <CategoryIcon className="w-3.5 h-3.5" />
                    <span>
                      {isFuelStation
                        ? t.ext.transportFuel.typeFuelStation
                        : getCategoryLabel(entity.category)}
                    </span>
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-slate-100">
                    {entity.galleryPhotos[activeGalleryIndex]?.caption[language]}
                  </p>
                </div>
                <span className="text-xs font-bold bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-white/15 tabular-nums">
                  {activeGalleryIndex + 1} / {entity.galleryPhotos.length}
                </span>
              </div>
            )}
          </div>

          {/* Horizontal Thumbnail Strip */}
          <div className="mt-4 flex items-center gap-3 overflow-x-auto pb-1">
            {entity.galleryPhotos.map((photo, index) => {
              const isSelected = index === activeGalleryIndex && !videoPreviewActive;
              return (
                <button
                  key={index}
                  onClick={() => {
                    setVideoPreviewActive(false);
                    setActiveGalleryIndex(index);
                  }}
                  className={`relative w-28 sm:w-36 aspect-[16/10] rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#EA580C] shadow-md scale-[1.02]'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={photo.url}
                    alt={photo.caption[language]}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content Layout: 2 Columns on Desktop */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="lg:col-span-8 space-y-10">
          {/* b) IDENTIFICAÇÃO */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-100">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="font-bold text-[#EA580C] flex items-center gap-1">
                    <CategoryIcon className="w-3.5 h-3.5" />
                    {getCategoryLabel(entity.category)}
                  </span>
                  <span>·</span>
                  <span>
                    {t.entityPage.primaryProvinceLabel}:{' '}
                    <strong className="text-[#0B2545]">{entity.primaryProvinceName}</strong>
                  </span>
                  {entity.otherProvinces.length > 0 && (
                    <>
                      <span>·</span>
                      <span>
                        {t.entityPage.otherProvincesLabel}:{' '}
                        <strong className="text-slate-800">
                          {entity.otherProvinces.join(', ')}
                        </strong>
                      </span>
                    </>
                  )}
                </div>

                <h1 className="text-2xl sm:text-4xl font-black text-[#0B2545] tracking-tight break-words">
                  {entity.name}
                </h1>

                <p className="text-xs sm:text-sm text-slate-600 flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-4 h-4 text-[#EA580C] shrink-0" />
                  <span className="min-w-0 break-words">
                    {entity.municipality} — {renderEntityText(entity.referencePoint)}
                  </span>
                </p>
              </div>

              {/* Real Stars & Reviews Count (0 if none exist) */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl px-4 py-3 text-right shrink-0">
                <div className="flex items-center justify-end gap-1.5 text-sm font-extrabold text-[#0B2545]">
                  <Star
                    className={`w-4 h-4 ${
                      entity.reviewsCount > 0
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                  <span className="tabular-nums">
                    {entity.reviewsCount > 0 ? entity.rating.toFixed(1) : '0.0'}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 tabular-nums block mt-0.5">
                  {entity.reviewsCount === 0
                    ? t.entityPage.reviewsCountZero
                    : `${entity.reviewsCount} ${t.entityPage.reviewsLabel}`}
                </span>
                <div className="mt-1.5 pt-1.5 border-t border-slate-200 flex items-center justify-end gap-1 text-[11px] font-bold text-[#0B2545] tabular-nums">
                  <Clock className="w-3 h-3 text-[#EA580C]" />
                  <span>
                    {formatResponseTimeLabel(
                      resolvedAvgResponseMinutes,
                      resolvedResponseCount,
                      language
                    )}
                  </span>
                </div>
              </div>
            </div>

            {isCustomUserContent && language !== 'pt' && (
              <div className="mt-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200/70 text-[11px] font-semibold text-[#0B2545]">
                <Languages className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                <span>{t.ext.entityPage.autoTranslatedBanner}</span>
              </div>
            )}

            <div className="text-sm sm:text-base text-slate-700 leading-relaxed pt-4 pb-6 min-w-0 break-words">
              {renderEntityText(entity.description[language], true)}
            </div>

            {/* Always visible Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() =>
                  onOpenGps({
                    title: entity.name,
                    lat: entity.latitude,
                    lng: entity.longitude,
                    ref: `${entity.municipality} · ${entity.referencePoint}`,
                  })
                }
                className="px-5 py-3 rounded-xl border border-slate-200 hover:border-orange-300 bg-slate-50 hover:bg-orange-50 text-[#0B2545] text-xs sm:text-sm font-bold transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Navigation className="w-4 h-4 text-[#EA580C]" />
                <span>{t.entityPage.gpsDirectionsBtn}</span>
              </button>

              <button
                onClick={() => onOpenChat(chatPayload)}
                className="px-5 py-3 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs sm:text-sm font-bold transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <MessageSquare className="w-4 h-4 text-orange-400" />
                <span>{t.entityPage.directChatBtn}</span>
              </button>

              <button
                onClick={() => onOpenBooking(buildBookingPayload(entity.name, entity.basePriceAoa))}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:shadow-lg hover:shadow-orange-500/25 text-white text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>{t.entityPage.bookNowBtn}</span>
              </button>

              {entity.contactPhone?.trim() && (
                <a
                  href={`tel:${entity.contactPhone.trim().replace(/[^+\d]/g, '')}`}
                  className="px-4 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold transition-colors flex items-center gap-2 shadow-xs"
                >
                  <Phone className="w-4 h-4" />
                  <span className="font-mono">{entity.contactPhone.trim()}</span>
                </a>
              )}

              {!customEntity && (
                <button
                  type="button"
                  onClick={async () => {
                    const isVerifiedTourist = Boolean(
                      touristAuthUser &&
                        touristAuthUser.emailVerified &&
                        touristUserAccount?.role === 'tourist' &&
                        touristProfile
                    );
                    if (!isVerifiedTourist) {
                      onOpenTouristArea?.();
                      return;
                    }
                    await toggleFavorite({
                      entityId: entity.id,
                      entityName: entity.name,
                      category: entity.category,
                      provinceId: entity.primaryProvinceId,
                      provinceName: entity.primaryProvinceName,
                      photoUrl: entity.coverPhotoUrl,
                      basePriceAoa: entity.basePriceAoa,
                    });
                  }}
                  className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold transition-colors flex items-center gap-2 cursor-pointer ${
                    isFavorite(entity.id)
                      ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-[#0B2545]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFavorite(entity.id) ? 'fill-[#EA580C]' : ''}`} />
                  <span>
                    {isFavorite(entity.id)
                      ? t.touristArea.savedInFavorites
                      : t.touristArea.addFavoriteBtn}
                  </span>
                </button>
              )}
            </div>
          </section>

          {/* d) SERVIÇOS DA ENTIDADE (Adapts dynamically per Category) */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B2545]">
                  {t.entityPage.servicesTitle}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {getCategoryLabel(entity.category)} · {entity.name}
                </p>
              </div>
              {/* Currency quick toggle */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                {(['AOA', 'USD', 'EUR'] as const).map((curr) => (
                  <button
                    key={curr}
                    onClick={() => setSelectedCurrency(curr)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      selectedCurrency === curr
                        ? 'bg-[#0B2545] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {curr === 'AOA' ? 'Kz' : curr}
                  </button>
                ))}
              </div>
            </div>

            {/* 1. HOTEL SERVICES */}
            {entity.category === 'hoteis' && entity.hotelDetails && (
              <div className="space-y-8">
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-4">
                    {t.entityPage.hotelRoomsTitle}
                  </h3>
                  <div className="space-y-4">
                    {entity.hotelDetails.rooms.map((room) => (
                      <div
                        key={room.id}
                        className="rounded-2xl border border-slate-200/80 overflow-hidden bg-slate-50/50 grid grid-cols-1 sm:grid-cols-12"
                      >
                        <div className="sm:col-span-4 relative aspect-[4/3] sm:aspect-auto bg-slate-200">
                          <img
                            src={room.photoUrl}
                            alt={room.name[language]}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {room.hasVideoPreview && (
                            <span className="absolute bottom-2 left-2 px-2 py-1 rounded-md bg-black/70 text-white text-[10px] font-bold flex items-center gap-1">
                              <Film className="w-3 h-3 text-[#EA580C]" />
                              {t.entityPage.roomVideoBadge}
                            </span>
                          )}
                        </div>

                        <div className="sm:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-base font-bold text-[#0B2545] min-w-0 break-words">
                                {renderEntityText(room.name[language], true)}
                              </h4>
                              <span
                                className={`text-xs font-bold flex items-center gap-1 shrink-0 ${
                                  room.isAvailable ? 'text-emerald-700' : 'text-red-600'
                                }`}
                              >
                                {room.isAvailable ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : (
                                  <XCircle className="w-3.5 h-3.5" />
                                )}
                                {room.isAvailable
                                  ? t.entityPage.roomAvailable
                                  : t.entityPage.roomOccupied}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-2">
                              <span className="flex items-center gap-1">
                                <Users className="w-3.5 h-3.5 text-[#EA580C]" />
                                {room.capacity} {t.entityPage.guestsCapacity}
                              </span>
                              <span>·</span>
                              <span className="min-w-0 break-words">{renderEntityText(room.bedType[language])}</span>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-lg font-black text-[#0B2545] tabular-nums">
                                {formatPrimaryCurrency(room.pricePerNightAoa)}
                              </span>
                              <span className="text-xs text-slate-500 ml-1">
                                / {entity.basePriceUnit[language]}
                              </span>
                            </div>
                            <button
                              disabled={!room.isAvailable}
                              onClick={() =>
                                onOpenBooking(
                                  buildBookingPayload(
                                    room.name[language],
                                    room.pricePerNightAoa,
                                    room.photoUrl
                                  )
                                )
                              }
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                                room.isAvailable
                                  ? 'bg-[#0B2545] hover:bg-[#133E87] text-white cursor-pointer'
                                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              {t.entityPage.bookNowBtn}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-3">
                    {t.entityPage.hotelExtraServicesTitle}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {entity.hotelDetails.additionalServices.map((srv) => (
                      <div
                        key={srv.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-semibold text-slate-800 min-w-0 break-words">
                          {renderEntityText(srv.label[language])}
                        </span>
                        <span className="font-bold text-[#0B2545] shrink-0 tabular-nums">
                          {srv.included
                            ? t.entityPage.includedLabel
                            : srv.priceAoa
                              ? `+ ${formatPrimaryCurrency(srv.priceAoa)}`
                              : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 2. CASA / ALOJAMENTO SERVICES */}
            {entity.category === 'alojamentos' && entity.houseDetails && (
              <div className="space-y-6">
                <h3 className="text-base font-bold text-slate-900">
                  {t.entityPage.houseOptionsTitle}
                </h3>
                <div className="space-y-4">
                  {entity.houseDetails.options.map((opt) => (
                    <div
                      key={opt.id}
                      className="rounded-2xl border border-slate-200/80 overflow-hidden bg-slate-50/50 grid grid-cols-1 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-4 aspect-[4/3] sm:aspect-auto bg-slate-200">
                        <img
                          src={opt.photoUrl}
                          alt={opt.title[language]}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="sm:col-span-8 p-5 flex flex-col justify-between gap-3 min-w-0">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-base font-bold text-[#0B2545] min-w-0 break-words">
                              {renderEntityText(opt.title[language], true)}
                            </h4>
                            <span className="text-xs font-bold text-emerald-700 shrink-0">
                              {opt.isAvailable ? t.entityPage.roomAvailable : t.entityPage.roomOccupied}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 mt-1.5 leading-relaxed min-w-0 break-words">
                            {renderEntityText(opt.description[language], true)}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-slate-600 mt-2">
                            <span>{opt.guests} {t.entityPage.guestsCapacity}</span>
                            <span>·</span>
                            <span>{opt.bedrooms} {t.entityPage.bedroomsLabel}</span>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between">
                          <div>
                            <span className="text-lg font-black text-[#0B2545] tabular-nums">
                              {formatPrimaryCurrency(opt.pricePerDayAoa)}
                            </span>
                            <span className="text-xs text-slate-500 ml-1">
                              / {entity.basePriceUnit[language]}
                            </span>
                          </div>
                          <button
                            onClick={() =>
                              onOpenBooking(
                                buildBookingPayload(
                                  opt.title[language],
                                  opt.pricePerDayAoa,
                                  opt.photoUrl
                                )
                              )
                            }
                            className="px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            {t.entityPage.bookNowBtn}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-3">
                    {t.entityPage.houseAmenitiesTitle}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {entity.houseDetails.amenities.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-2 min-w-0"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="min-w-0 break-words">{renderEntityText(item[language])}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. GUIA TURÍSTICO SERVICES */}
            {entity.category === 'guias' && entity.guideDetails && (
              <div className="space-y-6">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Languages className="w-4 h-4 text-[#EA580C] shrink-0" />
                    <span className="font-bold text-slate-700">
                      {t.entityPage.guideLanguagesLabel}:
                    </span>
                    <span className="font-semibold text-[#0B2545]">
                      {entity.guideDetails.languages.map(formatGuideLangName).join(' · ')}
                    </span>
                  </div>
                </div>

                <h3 className="text-base font-bold text-slate-900">
                  {t.entityPage.guideExcursionsTitle}
                </h3>
                <div className="space-y-4">
                  {entity.guideDetails.excursions.map((exc) => (
                    <div
                      key={exc.id}
                      className="rounded-2xl border border-slate-200/80 overflow-hidden bg-slate-50/50 grid grid-cols-1 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-4 relative aspect-[4/3] sm:aspect-auto bg-slate-200">
                        <img
                          src={exc.photoUrl}
                          alt={exc.title[language]}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {exc.hasVideoPreview && (
                          <span className="absolute bottom-2 left-2 px-2 py-1 rounded-md bg-black/70 text-white text-[10px] font-bold flex items-center gap-1">
                            <Film className="w-3 h-3 text-[#EA580C]" />
                            {t.entityPage.roomVideoBadge}
                          </span>
                        )}
                      </div>

                      <div className="sm:col-span-8 p-5 flex flex-col justify-between gap-3 min-w-0">
                        <div>
                          <h4 className="text-base font-bold text-[#0B2545] break-words">
                            {renderEntityText(exc.title[language], true)}
                          </h4>
                          <div className="text-xs text-slate-600 mt-1 leading-relaxed break-words">
                            {renderEntityText(exc.description[language], true)}
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-3">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-[#EA580C]" />
                              {exc.duration[language]}
                            </span>
                            <span>·</span>
                            <button
                              onClick={() =>
                                onOpenGps({
                                  title: exc.title[language],
                                  lat: exc.gpsPoint.latitude,
                                  lng: exc.gpsPoint.longitude,
                                  ref: exc.gpsPoint.label,
                                })
                              }
                              className="text-[#EA580C] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                              <span>
                                {t.entityPage.excursionGpsLabel}: {exc.gpsPoint.label}
                                {(() => {
                                  const excDist = getDistanceFromTourist(
                                    exc.gpsPoint.latitude,
                                    exc.gpsPoint.longitude,
                                    'DRIVING'
                                  );
                                  return excDist
                                    ? ` (${formatDistanceLabel(excDist.km)} · ${formatEtaLabel(excDist.etaMinutes)})`
                                    : '';
                                })()}
                              </span>
                            </button>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between">
                          <span className="text-lg font-black text-[#0B2545] tabular-nums">
                            {formatPrimaryCurrency(exc.priceAoa)}
                          </span>
                          <button
                            onClick={() =>
                              onOpenBooking(
                                buildBookingPayload(
                                  exc.title[language],
                                  exc.priceAoa,
                                  exc.photoUrl
                                )
                              )
                            }
                            className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            {t.entityPage.bookNowBtn}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. RESTAURANTE SERVICES (Prato do Dia + Menu Completo; sem foto não aparece) */}
            {entity.category === 'restaurantes' && entity.restaurantDetails && (
              <div className="space-y-8">
                {/* Prato do Dia */}
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-3">
                    {t.entityPage.restaurantDailyDishTitle}
                  </h3>
                  <div className="rounded-2xl border border-orange-200 bg-orange-50/60 overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                    <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-slate-200">
                      <img
                        src={entity.restaurantDetails.dailyDish.photoUrl}
                        alt={entity.restaurantDetails.dailyDish.name[language]}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="sm:col-span-7 p-5 flex flex-col justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
                          {t.entityPage.restaurantDailyDishTitle}
                        </span>
                        <h4 className="text-lg font-extrabold text-[#0B2545] mt-1 break-words">
                          {renderEntityText(entity.restaurantDetails.dailyDish.name[language], true)}
                        </h4>
                        <p className="text-xs text-slate-600 mt-2 flex items-center gap-1.5 font-semibold">
                          <Clock className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span>
                            {t.entityPage.availableUntilLabel}{' '}
                            <strong className="tabular-nums">
                              {entity.restaurantDetails.dailyDish.availableUntil}
                            </strong>
                          </span>
                        </p>
                      </div>
                      <div className="pt-3 border-t border-orange-200/70 flex items-center justify-between">
                        <span className="text-xl font-black text-[#0B2545] tabular-nums">
                          {formatPrimaryCurrency(entity.restaurantDetails.dailyDish.priceAoa)}
                        </span>
                        <button
                          onClick={() =>
                            onOpenBooking(
                              buildBookingPayload(
                                entity.restaurantDetails?.dailyDish.name[language] || entity.name,
                                entity.restaurantDetails?.dailyDish.priceAoa || entity.basePriceAoa,
                                entity.restaurantDetails?.dailyDish.photoUrl
                              )
                            )
                          }
                          className="px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          {t.entityPage.bookNowBtn}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Weekly Menu (Monday - Sunday) */}
                {entity.restaurantDetails.weeklyMenu && entity.restaurantDetails.weeklyMenu.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-[#EA580C]" />
                      <span>{t.ext.entityPanel.weeklyMenuTitle}</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {entity.restaurantDetails.weeklyMenu.map((wm) => {
                        const dayMap: Record<WeeklyDayKey, string> = {
                          mon: t.ext.entityPanel.dayMon,
                          tue: t.ext.entityPanel.dayTue,
                          wed: t.ext.entityPanel.dayWed,
                          thu: t.ext.entityPanel.dayThu,
                          fri: t.ext.entityPanel.dayFri,
                          sat: t.ext.entityPanel.daySat,
                          sun: t.ext.entityPanel.daySun,
                        };
                        return (
                          <div
                            key={wm.day}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <span className="text-[11px] font-extrabold uppercase text-[#EA580C] block">
                                {dayMap[wm.day]}
                              </span>
                              <span className="font-bold text-[#0B2545] block truncate">
                                {renderEntityText(wm.dishName)}
                              </span>
                            </div>
                            {wm.priceAoa > 0 && (
                              <span className="font-extrabold text-[#0B2545] tabular-nums shrink-0">
                                {formatPrimaryCurrency(wm.priceAoa)}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Menu Completo (STRICT PHOTO FILTER: items without photoUrl are omitted) */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="text-base font-bold text-slate-900">
                      {t.entityPage.restaurantMenuTitle}
                    </h3>
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5 text-[#EA580C]" />
                      {t.entityPage.photoRuleNote}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {entity.restaurantDetails.menuItems
                      .filter((dish) => Boolean(dish.photoUrl && dish.photoUrl.trim().length > 0))
                      .map((dish) => (
                        <div
                          key={dish.id}
                          className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden flex flex-col justify-between"
                        >
                          <div>
                            <div className="aspect-[4/3] w-full bg-slate-100">
                              <img
                                src={dish.photoUrl}
                                alt={dish.name[language]}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="p-4 min-w-0">
                              <span className="text-[11px] font-bold text-slate-400 uppercase">
                                {dish.categoryLabel[language]}
                              </span>
                              <h4 className="text-sm font-bold text-[#0B2545] mt-0.5 break-words">
                                {renderEntityText(dish.name[language], true)}
                              </h4>
                              <div className="text-xs text-slate-600 mt-1 leading-relaxed break-words">
                                {renderEntityText(dish.description[language], true)}
                              </div>
                            </div>
                          </div>
                          <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-base font-black text-[#0B2545] tabular-nums">
                              {formatPrimaryCurrency(dish.priceAoa)}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* 5. TRANSPORTE E EXPERIÊNCIAS SERVICES (inclui Bombas de Combustível) */}
            {entity.category === 'transportes_experiencias' && entity.transportDetails && (
              isFuelStation ? (() => {
                const td = entity.transportDetails!;
                const fuels = Array.isArray(td.fuelTypesAvailable) ? td.fuelTypesAvailable : [];
                const featuredFuelServices = td.packages.filter((p) =>
                  hasFeaturedPhoto(p.photoUrl)
                );

                return (
                  <div className="space-y-6">
                    {/* Top Fuel Station & Opening Hours Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-teal-50/80 border border-teal-200/80">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
                          <Fuel className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 block">
                            {t.ext.transportFuel.typeFuelStation}
                          </span>
                          <h3 className="text-base font-extrabold text-[#0B2545]">
                            {t.ext.transportFuel.verifiedFuelBadge}
                          </h3>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1.5 rounded-xl border ${
                            td.open24h
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5 text-emerald-700" />
                          <span>
                            {td.open24h
                              ? t.ext.transportFuel.open24hBadge
                              : t.ext.transportFuel.regularHoursBadge}
                          </span>
                        </span>
                        {entity.openingHours && (
                          <span className="text-xs font-bold text-[#0B2545] bg-white px-3 py-1.5 rounded-xl border border-teal-200">
                            {t.ext.transportFuel.openingHoursLabel}:{' '}
                            {renderEntityText(entity.openingHours)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Available Fuels Box */}
                    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        {t.ext.transportFuel.fuelTypesLabel}
                      </h4>
                      {fuels.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {fuels.map((f, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1.5 text-xs font-bold bg-white text-teal-900 border border-teal-200 px-3 py-1.5 rounded-xl shadow-2xs"
                            >
                              <Fuel className="w-3.5 h-3.5 text-teal-700" />
                              <span>{getFuelTypeLabel(f, t.ext.transportFuel)}</span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">{t.ext.transportFuel.noFuelTypesHint}</p>
                      )}
                    </div>

                    {/* Photographed Fuel Products / Pumps (Regra de Ouro) */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-900">
                          {t.ext.transportFuel.servicesTitleFuel}
                        </h3>
                        <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                          {t.ext.transportFuel.stationPhotoNote}
                        </span>
                      </div>

                      {featuredFuelServices.length === 0 ? (
                        <div className="p-6 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
                          {t.ext.health.noFeaturedServicesYet}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {featuredFuelServices.map((pkg) => (
                            <div
                              key={pkg.id}
                              className="rounded-2xl border border-slate-200 overflow-hidden bg-white flex flex-col justify-between shadow-2xs"
                            >
                              <div className="aspect-[16/10] bg-slate-100">
                                <img
                                  src={pkg.photoUrl}
                                  alt={pkg.title[language]}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                                <div className="space-y-1.5">
                                  <h4 className="text-sm font-bold text-[#0B2545] break-words">
                                    {renderEntityText(pkg.title[language], true)}
                                  </h4>
                                  <p className="text-xs text-slate-600 break-words">
                                    {renderEntityText(pkg.vehicleInfo[language])}
                                  </p>
                                  <p className="text-[11px] text-slate-500 flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-[#EA580C]" />
                                    <span>{pkg.duration[language]}</span>
                                  </p>
                                </div>

                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                  <span className="text-base font-black text-[#0B2545] tabular-nums">
                                    {pkg.priceAoa > 0 ? formatPrimaryCurrency(pkg.priceAoa) : '—'}
                                  </span>
                                  <button
                                    onClick={() =>
                                      onOpenBooking(
                                        buildBookingPayload(
                                          pkg.title[language],
                                          pkg.priceAoa,
                                          pkg.photoUrl
                                        )
                                      )
                                    }
                                    className="px-3.5 py-1.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold transition-colors cursor-pointer"
                                  >
                                    {t.entityPage.bookNowBtn}
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })() : (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-slate-900">
                  {t.entityPage.transportPackagesTitle}
                </h3>
                <div className="space-y-4">
                  {entity.transportDetails.packages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="rounded-2xl border border-slate-200/80 overflow-hidden bg-slate-50/50 grid grid-cols-1 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-slate-200">
                        <img
                          src={pkg.photoUrl}
                          alt={pkg.title[language]}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="sm:col-span-7 p-5 flex flex-col justify-between gap-3 min-w-0">
                        <div className="space-y-2">
                          <h4 className="text-base font-bold text-[#0B2545] break-words">
                            {renderEntityText(pkg.title[language], true)}
                          </h4>
                          <div className="text-xs text-slate-600 space-y-1">
                            <p>
                              <strong>{t.entityPage.driverLeaderLabel}:</strong>{' '}
                              {pkg.driverOrGuideName}
                            </p>
                            <p className="break-words">
                              <strong>{t.entityPage.vehicleLabel}:</strong>{' '}
                              {renderEntityText(pkg.vehicleInfo[language])}
                            </p>
                            <p className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-[#EA580C]" />
                              <span>{pkg.duration[language]}</span>
                            </p>
                          </div>

                          <div className="pt-2">
                            <span className="text-[11px] font-bold text-slate-500 uppercase block mb-1.5">
                              {t.entityPage.includesLabel}:
                            </span>
                            <ul className="space-y-1">
                              {pkg.includes.map((inc, idx) => (
                                <li
                                  key={idx}
                                  className="text-xs text-slate-700 flex items-center gap-1.5"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>{inc[language]}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between">
                          <span className="text-lg font-black text-[#0B2545] tabular-nums">
                            {formatPrimaryCurrency(pkg.priceAoa)}
                          </span>
                          <button
                            onClick={() =>
                              onOpenBooking(
                                buildBookingPayload(
                                  pkg.title[language],
                                  pkg.priceAoa,
                                  pkg.photoUrl
                                )
                              )
                            }
                            className="px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            {t.entityPage.bookNowBtn}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              )
            )}

            {/* 6. SAÚDE SERVICES (5 subcategorias + Regra de Ouro na foto) */}
            {entity.category === 'saude' && entity.healthDetails && (() => {
              const hd = entity.healthDetails;
              const subcatLabel =
                hd.subcategory === 'farmacia'
                  ? t.ext.health.subcatPharmacy
                  : hd.subcategory === 'dentista'
                    ? t.ext.health.subcatDentist
                    : hd.subcategory === 'otica'
                      ? t.ext.health.subcatOptician
                      : hd.subcategory === 'ambulancia'
                        ? t.ext.health.subcatAmbulance
                        : t.ext.health.subcatHospital;

              const featuredHealthServices = hd.services.filter((srv) =>
                hasFeaturedPhoto(srv.photoUrl)
              );

              return (
                <div className="space-y-6">
                  {/* Top Subcategory & Hours Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                        <HeartPulse className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
                          {t.ext.health.subcategoryLabel}
                        </span>
                        <h3 className="text-base font-extrabold text-[#0B2545]">
                          {subcatLabel}
                        </h3>
                      </div>
                    </div>

                    {entity.openingHours && (
                      <div className="text-xs font-bold text-[#0B2545] bg-white px-3.5 py-2 rounded-xl border border-emerald-200 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#EA580C] shrink-0" />
                        <span>
                          {t.ext.health.openingHoursLabel}: {renderEntityText(entity.openingHours)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Subcategory-Specific Structured Block */}
                  {hd.subcategory === 'hospital_clinica' && (
                    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                          {t.ext.health.emergency24hLabel}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full ${
                            hd.emergency24h
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {hd.emergency24h
                            ? t.ext.health.available24hBadge
                            : t.ext.health.noEmergencyBadge}
                        </span>
                      </div>

                      {hd.specialties.length > 0 && (
                        <div>
                          <span className="text-xs font-bold text-slate-600 block mb-2">
                            {t.ext.health.specialtiesLabel}:
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {hd.specialties.map((spec, idx) => (
                              <span
                                key={idx}
                                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0B2545]"
                              >
                                {renderEntityText(spec)}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {hd.subcategory === 'farmacia' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-700">
                          {t.ext.health.nightDuty24hLabel}
                        </span>
                        <span
                          className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                            hd.nightDuty24h
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {hd.nightDuty24h
                            ? t.ext.health.nightDutyBadge
                            : t.ext.health.standardHoursBadge}
                        </span>
                      </div>
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-700">
                          {t.ext.health.deliveryAvailableLabel}
                        </span>
                        <span
                          className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                            hd.deliveryAvailable
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {hd.deliveryAvailable
                            ? t.ext.health.deliveryYesBadge
                            : t.ext.health.deliveryNoBadge}
                        </span>
                      </div>
                    </div>
                  )}

                  {hd.subcategory === 'dentista' && (
                    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                      {hd.specialties.length > 0 && (
                        <div>
                          <span className="text-xs font-bold text-slate-600 block mb-2">
                            {t.ext.health.specialtiesLabel}:
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {hd.specialties.map((spec, idx) => (
                              <span
                                key={idx}
                                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0B2545]"
                              >
                                {renderEntityText(spec)}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-950">
                          <CalendarDays className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span>{t.ext.health.dentistCalendarHint}</span>
                        </div>
                        <button
                          onClick={() =>
                            onOpenBooking(
                              buildBookingPayload(entity.name, entity.basePriceAoa)
                            )
                          }
                          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                        >
                          {t.ext.health.scheduleAppointmentBtn}
                        </button>
                      </div>
                    </div>
                  )}

                  {hd.subcategory === 'otica' && (
                    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
                        {t.ext.health.opticalServicesLabel}
                      </span>
                      {hd.opticalServices.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {hd.opticalServices.map((opt, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0B2545]"
                            >
                              {renderEntityText(opt)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">{t.common.noneYet}</p>
                      )}
                    </div>
                  )}

                  {hd.subcategory === 'ambulancia' && (
                    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                          <span className="text-slate-500 font-bold block mb-1">
                            {t.ext.health.ambulanceVehicleLabel}
                          </span>
                          <strong className="text-sm text-[#0B2545] break-words">
                            {renderEntityText(hd.ambulanceVehicleType) || t.common.noneYet}
                          </strong>
                        </div>
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
                          <span className="text-slate-500 font-bold">
                            {t.ext.health.emergency24hLabel}
                          </span>
                          <span
                            className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${
                              hd.emergency24h
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {hd.emergency24h
                              ? t.ext.health.available24hBadge
                              : t.ext.health.noEmergencyBadge}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                          <span className="text-slate-500 font-bold block mb-1">
                            {t.ext.health.pricePerCallLabel}
                          </span>
                          <strong className="text-base font-black text-[#0B2545] tabular-nums">
                            {formatPrimaryCurrency(entity.basePriceAoa)}
                          </strong>
                        </div>
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                          <span className="text-slate-500 font-bold block mb-1">
                            {t.ext.health.pricePerKmLabel}
                          </span>
                          <strong className="text-base font-black text-[#0B2545] tabular-nums">
                            {formatPrimaryCurrency(hd.pricePerKmAoa)} / km
                          </strong>
                        </div>
                      </div>

                      {hd.ambulanceEquipment.length > 0 && (
                        <div>
                          <span className="text-xs font-bold text-slate-600 block mb-2">
                            {t.ext.health.ambulanceEquipmentLabel}:
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {hd.ambulanceEquipment.map((eq, idx) => (
                              <span
                                key={idx}
                                className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0B2545]"
                              >
                                {renderEntityText(eq)}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {hd.coverageZones.length > 0 && (
                        <div>
                          <span className="text-xs font-bold text-slate-600 block mb-2">
                            {t.ext.health.coverageZonesLabel}:
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {hd.coverageZones.map((zone, idx) => (
                              <span
                                key={idx}
                                className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900"
                              >
                                {renderEntityText(zone)}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Featured Health Services (Regra de Ouro: Somente com foto válida) */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {t.ext.health.featuredServicesTitle}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                        <ImageIcon className="w-3.5 h-3.5 text-amber-600" />
                        <span>{t.ext.health.goldenRuleHealthNote}</span>
                      </span>
                    </div>

                    {featuredHealthServices.length === 0 ? (
                      <div className="p-6 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 text-center text-xs text-slate-500">
                        {t.ext.health.noFeaturedServicesYet}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {featuredHealthServices.map((srv) => (
                          <div
                            key={srv.id}
                            className="rounded-2xl border border-slate-200/80 overflow-hidden bg-slate-50/50 flex flex-col justify-between"
                          >
                            <div>
                              <div className="aspect-[16/10] w-full bg-slate-200 relative">
                                <img
                                  src={srv.photoUrl}
                                  alt={srv.title[language]}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                {srv.duration?.[language] && (
                                  <span className="absolute bottom-2 left-2 px-2 py-1 rounded-md bg-black/70 text-white text-[10px] font-bold flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-[#EA580C]" />
                                    {srv.duration[language]}
                                  </span>
                                )}
                              </div>

                              <div className="p-4 space-y-2 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <h4 className="text-sm font-bold text-[#0B2545] break-words">
                                    {renderEntityText(srv.title[language], true)}
                                  </h4>
                                  <span
                                    className={`text-[11px] font-bold shrink-0 flex items-center gap-1 ${
                                      srv.isAvailable ? 'text-emerald-700' : 'text-red-600'
                                    }`}
                                  >
                                    {srv.isAvailable ? (
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    ) : (
                                      <XCircle className="w-3.5 h-3.5" />
                                    )}
                                    {srv.isAvailable
                                      ? t.entityPage.roomAvailable
                                      : t.entityPage.roomOccupied}
                                  </span>
                                </div>

                                <div className="text-xs text-slate-600 leading-relaxed break-words">
                                  {renderEntityText(srv.description[language], true)}
                                </div>
                              </div>
                            </div>

                            <div className="px-4 pb-4 pt-3 border-t border-slate-200/70 flex items-center justify-between gap-2">
                              <span className="text-base font-black text-[#0B2545] tabular-nums">
                                {formatPrimaryCurrency(srv.priceAoa)}
                              </span>
                              <button
                                disabled={!srv.isAvailable}
                                onClick={() =>
                                  onOpenBooking(
                                    buildBookingPayload(
                                      srv.title[language],
                                      srv.priceAoa,
                                      srv.photoUrl
                                    )
                                  )
                                }
                                className="px-3.5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] disabled:bg-slate-300 text-white text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                              >
                                {hd.subcategory === 'dentista'
                                  ? t.ext.health.scheduleAppointmentBtn
                                  : t.entityPage.bookNowBtn}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </section>

          {/* c) LOCALIZAÇÃO: Mapa Real com Pino Fixo, Foto da Entrada, Ponto de Referência & Distância GPS Real */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B2545]">
                {t.entityPage.locationTitle}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {entity.municipality} — {entity.referencePoint}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              {/* Entrance Photo Card */}
              <div className="md:col-span-5 rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col">
                <div className="aspect-[4/3] w-full bg-slate-200">
                  <img
                    src={entity.entrancePhotoUrl}
                    alt={`${entity.name} — ${t.entityPage.entrancePhotoLabel}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-2 text-xs flex-1 flex flex-col justify-between">
                  <div>
                    <span className="font-bold text-[#EA580C] uppercase tracking-wider text-[11px] block">
                      {t.entityPage.entrancePhotoLabel}
                    </span>
                    <p className="text-slate-700 font-medium mt-1 break-words">
                      <strong>{t.entityPage.referencePointLabel}:</strong> {renderEntityText(entity.referencePoint)}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-200/70 font-mono text-[11px] text-slate-500">
                    {hasValidEntityGps ? (
                      <>
                        {t.entityPage.coordinatesLabel}: {entity.latitude.toFixed(6)},{' '}
                        {entity.longitude.toFixed(6)}
                      </>
                    ) : (
                      <span className="text-amber-700 font-sans font-bold">
                        {t.gps.pendingLocationBadge}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Interactive Map & Live Tourist Distance */}
              <div className="md:col-span-7 flex flex-col gap-3">
                {!hasValidEntityGps ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-xs text-amber-950 flex-1 flex flex-col justify-center">
                    <strong className="text-sm block mb-1">{t.gps.pendingLocationBadge}</strong>
                    <p>
                      {t.ext.entityPage.gpsPendingLocationNotice}
                    </p>
                  </div>
                ) : (
                  <>
                    {(() => {
                      const excursionPins: NhimyMapPin[] = (entity.guideDetails?.excursions || [])
                        .filter((exc) =>
                          isValidAngolaCoordinates(exc.gpsPoint.latitude, exc.gpsPoint.longitude)
                        )
                        .map((exc) => ({
                          id: exc.id,
                          name: exc.title[language],
                          latitude: exc.gpsPoint.latitude,
                          longitude: exc.gpsPoint.longitude,
                          referencePoint: exc.gpsPoint.label,
                          isServicePoint: true,
                        }));
                      const mapPins: NhimyMapPin[] = [
                        {
                          id: entity.id,
                          name: entity.name,
                          category: entity.category,
                          municipality: entity.municipality,
                          referencePoint: entity.referencePoint,
                          latitude: entity.latitude,
                          longitude: entity.longitude,
                          verifiedBadge: entity.verifiedBadge,
                          transportServiceType: entity.transportDetails?.serviceType,
                          fuelTypesAvailable: entity.transportDetails?.fuelTypesAvailable,
                          fuelOpen24h: entity.transportDetails?.open24h,
                        },
                        ...excursionPins,
                      ];

                      return (
                        <NhimyGoogleMap
                          center={{ lat: entity.latitude, lng: entity.longitude }}
                          zoom={14}
                          heightStyle="260px"
                          markers={mapPins}
                          selectedMarkerId={entity.id}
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
                            touristLocation
                              ? {
                                  lat: touristLocation.latitude,
                                  lng: touristLocation.longitude,
                                }
                              : null
                          }
                          routeDestination={{ lat: entity.latitude, lng: entity.longitude }}
                          provinceName={entity.primaryProvinceName}
                        />
                      );
                    })()}

                    <div className="rounded-xl p-3.5 border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        {drivingDist ? (
                          <>
                            <span className="font-extrabold text-[#0B2545] block tabular-nums">
                              {t.entityPage.distanceSlotTitle}: {formatDistanceLabel(drivingDist.km)} ·{' '}
                              {formatEtaLabel(drivingDist.etaMinutes)} {t.gps.byCar.toLowerCase()}
                              {walkingDist
                                ? ` (${formatEtaLabel(walkingDist.etaMinutes)} ${t.gps.onFoot.toLowerCase()})`
                                : ''}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {t.gps.fromLabel}{' '}
                              {touristLocation?.source === 'gps'
                                ? `${t.gps.youAreHereGpsPrefix}${touristLocation.accuracyMeters} m)`
                                : touristLocation?.label === 'MANUAL_ZONE_DEFAULT'
                                  ? t.gps.manualZoneLabel
                                  : touristLocation?.label}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="font-bold text-[#0B2545] block">
                              {t.entityPage.distanceSlotTitle}: {t.gps.enableGpsOrZoneBelow}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {t.gps.optionalWorksOfflineHint}
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        onClick={() =>
                          onOpenGps({
                            title: entity.name,
                            lat: entity.latitude,
                            lng: entity.longitude,
                            ref: entity.referencePoint,
                          })
                        }
                        className="px-3.5 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-bold shadow-xs hover:bg-[#F97316] transition-colors cursor-pointer shrink-0"
                      >
                        {t.entityPage.gpsDirectionsBtn}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            <GpsPermissionBar defaultProvinceId={entity.primaryProvinceId} />

            <OfflinePacksManager focusProvinceId={entity.primaryProvinceId} />
          </section>

          {/* h) CONFIANÇA: "Por que confiar?" + Botão Ver Documentos */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B2545]">
                  {t.entityPage.whyTrustTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  {t.entityPage.whyTrustSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => setDocsModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300/80 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <FileCheck className="w-4 h-4 text-amber-700" />
                  <span>{t.entityPage.viewDocsBtn}</span>
                </button>
                {onOpenSos && (
                  <button
                    onClick={onOpenSos}
                    className="px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{t.sos.btnText}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/60 space-y-1.5">
                <Award className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  {t.entityPage.trustBadgeTitle}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t.entityPage.trustBadgeDesc}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <ShieldCheck className="w-5 h-5 text-[#0B2545]" />
                <h3 className="text-sm font-bold text-slate-900">
                  {t.entityPage.trustPhotosTitle}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t.entityPage.trustPhotosDesc}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <Lock className="w-5 h-5 text-[#EA580C]" />
                <h3 className="text-sm font-bold text-slate-900">
                  {t.entityPage.trustReviewsTitle}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t.entityPage.trustReviewsDesc}
                </p>
              </div>
            </div>
          </section>

          {/* MÉTODOS DE PAGAMENTO ACEITES (Direto à Entidade - Zero Intermediação) */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B2545] flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#EA580C]" />
                  <span>{t.ext.payments.sectionTitle}</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  {t.ext.payments.sectionSubtitle}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold">
                {t.ext.payments.zeroBankCollectionBadge}
              </span>
            </div>

            {entity.paymentMethods && entity.paymentMethods.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {entity.paymentMethods.map((method) => (
                  <span
                    key={method}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-[#0B2545]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{paymentMethodLabel(method)}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">{t.ext.payments.noMethodsConfigured}</p>
            )}

            {entity.paymentInstructions && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                <strong className="text-[#0B2545] block">{t.ext.payments.instructionsLabel}:</strong>
                <div className="break-words">{renderEntityText(entity.paymentInstructions, true)}</div>
              </div>
            )}

            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs text-[#0B2545] font-medium">
              {t.ext.payments.directSettlementRule}
            </div>
          </section>

          {/* i) AVALIAÇÕES REAIS (Vazio até existirem + Regra estrita de elegibilidade + 4 Critérios) */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B2545]">
                {t.entityPage.reviewsTitle} ({entity.reviewsCount})
              </h2>
              <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                {t.entityPage.reviewsRuleBadge}
              </span>
            </div>

            {entity.reviewsCount > 0 && (() => {
              const withCriteria = entity.reviews.filter((r) => Boolean(r.criteriaRatings));
              if (withCriteria.length === 0) return null;
              const avg = (key: 'cleanliness' | 'service' | 'location' | 'value') =>
                (
                  withCriteria.reduce((sum, r) => sum + (r.criteriaRatings?.[key] || 0), 0) /
                  withCriteria.length
                ).toFixed(1);
              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">{t.ext.reviews.criteriaCleanliness}</span>
                    <strong className="text-base text-[#0B2545] tabular-nums">{avg('cleanliness')} / 5</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">{t.ext.reviews.criteriaService}</span>
                    <strong className="text-base text-[#0B2545] tabular-nums">{avg('service')} / 5</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">{t.ext.reviews.criteriaLocation}</span>
                    <strong className="text-base text-[#0B2545] tabular-nums">{avg('location')} / 5</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">{t.ext.reviews.criteriaValue}</span>
                    <strong className="text-base text-[#0B2545] tabular-nums">{avg('value')} / 5</strong>
                  </div>
                </div>
              );
            })()}

            {entity.reviews.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
                <Star className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-[#0B2545] mb-1">
                  {t.entityPage.reviewsEmptyTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                  {t.entityPage.reviewsEmptyDesc}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {entity.reviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <strong className="text-[#0B2545]">
                          {formatAnonymizedName(rev.touristName, language)}
                        </strong>
                        {rev.serviceName && (
                          <span className="text-slate-500 ml-2">· {rev.serviceName}</span>
                        )}
                      </div>
                      <span className="text-amber-600 font-bold tabular-nums">
                        ★ {rev.rating.toFixed(1)} {rev.stayDate ? `· ${rev.stayDate}` : ''}
                      </span>
                    </div>
                    {rev.criteriaRatings && (
                      <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-slate-600">
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 tabular-nums">
                          {t.ext.reviews.criteriaCleanliness}: {rev.criteriaRatings.cleanliness}/5
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 tabular-nums">
                          {t.ext.reviews.criteriaService}: {rev.criteriaRatings.service}/5
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 tabular-nums">
                          {t.ext.reviews.criteriaLocation}: {rev.criteriaRatings.location}/5
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 tabular-nums">
                          {t.ext.reviews.criteriaValue}: {rev.criteriaRatings.value}/5
                        </span>
                      </div>
                    )}
                    <div className="text-xs text-slate-700 leading-relaxed min-w-0 break-words">
                      <AutoTranslatedText text={rev.comment} showOriginalToggle />
                    </div>
                    {rev.replyText && (
                      <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-1">
                        <span className="text-[10px] font-bold text-emerald-700 block">
                          {t.ext.reviews.entityReplyBadge} {rev.repliedAt ? `· ${rev.repliedAt}` : ''}
                        </span>
                        <p className="text-slate-700 break-words">
                          <AutoTranslatedText text={rev.replyText} showOriginalToggle />
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {eligibleEntityBookings.length > 0 && (
              <CriteriaReviewComposer eligibleBookings={eligibleEntityBookings} />
            )}

            {/* Review Eligibility Enforcement Banner */}
            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80 flex items-start gap-3 text-xs text-[#0B2545]">
              <Lock className="w-4 h-4 text-[#0B2545] shrink-0 mt-0.5" />
              <span>{t.ext.reviews.onlyCompletedCanReviewNote}</span>
            </div>
          </section>

          {/* g) SUGESTÃO INTELIGENTE (Entidades Relacionadas) */}
          {relatedEntities.length > 0 && (
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B2545]">
                  {t.entityPage.smartSuggestionsTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  {t.entityPage.smartSuggestionsSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {relatedEntities.map((rel) => (
                  <div
                    key={rel.id}
                    className="rounded-2xl border border-slate-200/80 overflow-hidden bg-slate-50/60 flex flex-col justify-between group"
                  >
                    <div>
                      <div className="aspect-[4/3] w-full bg-slate-200 overflow-hidden">
                        <img
                          src={rel.coverPhotoUrl}
                          alt={rel.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-4">
                        <span className="text-[11px] font-bold text-[#EA580C]">
                          {getCategoryLabel(rel.category)} · {rel.primaryProvinceName}
                        </span>
                        <h4 className="text-sm font-bold text-[#0B2545] mt-1 line-clamp-1">
                          {rel.name}
                        </h4>
                        <p className="text-xs font-extrabold text-slate-800 mt-2 tabular-nums">
                          {formatPrimaryCurrency(rel.basePriceAoa)}{' '}
                          <span className="font-normal text-slate-500">
                            / {rel.basePriceUnit[language]}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="px-4 pb-4">
                      <button
                        onClick={() => {
                          setActiveGalleryIndex(0);
                          setVideoPreviewActive(false);
                          setSelectedDay(null);
                          onSelectEntity(rel.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full py-2 rounded-xl bg-white border border-slate-200 hover:border-[#EA580C] hover:text-[#EA580C] text-[#0B2545] text-xs font-bold transition-colors cursor-pointer"
                      >
                        {t.entityPage.viewEntityBtn}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN (4 cols): f) Preços em Kz, USD, EUR + e) Calendário Visual */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-36">
          {/* f) PREÇOS EM KZ, USD E EUR */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-5">
            <div>
              <span className="text-xs font-bold text-[#EA580C] uppercase tracking-wider block mb-1">
                {t.entityPage.currencyTitle}
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-[#0B2545] tabular-nums">
                  {baseCurrencies.aoa.toLocaleString(numberLocale)} Kz
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  / {entity.basePriceUnit[language]}
                </span>
              </div>
            </div>

            {/* Simultaneous Kz / USD / EUR Breakdown */}
            <div className="grid grid-cols-3 gap-2 pt-2">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-500 block">AOA (Kz)</span>
                <span className="text-xs font-extrabold text-[#0B2545] tabular-nums">
                  {baseCurrencies.aoa.toLocaleString(numberLocale)}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-500 block">USD ($)</span>
                <span className="text-xs font-extrabold text-[#0B2545] tabular-nums">
                  ~${baseCurrencies.usd}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-500 block">EUR (€)</span>
                <span className="text-xs font-extrabold text-[#0B2545] tabular-nums">
                  ~€{baseCurrencies.eur}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              {t.entityPage.currencyNote}
            </p>

            {/* Real Response Speed Box */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 font-semibold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>{t.chat.responseSpeedLabel}:</span>
              </span>
              <span className="font-extrabold text-[#0B2545] tabular-nums">
                {formatResponseTimeLabel(
                  resolvedAvgResponseMinutes,
                  resolvedResponseCount,
                  language
                )}
              </span>
            </div>

            {/* Primary Action CTAs */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <button
                onClick={() => onOpenBooking(buildBookingPayload(entity.name, entity.basePriceAoa))}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                {t.entityPage.bookNowBtn}
              </button>
              <button
                onClick={() => onOpenChat(chatPayload)}
                className="w-full py-3 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-orange-400" />
                <span>{t.entityPage.directChatBtn}</span>
              </button>
            </div>
          </div>

          {/* e) CALENDÁRIO / DISPONIBILIDADE (Verde livre, Amarelo quase cheio, Vermelho ocupado) */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-[#0B2545] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#EA580C]" />
                <span>{t.entityPage.availabilityTitle}</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-1">
                {t.entityPage.availabilitySubtitle}
              </p>
            </div>

            <div className="text-xs font-bold text-slate-800 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-center">
              {entity.availabilityMonthLabel[language]}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1.5">
              {entity.availabilityCalendar.map((slot) => {
                const isSelected = selectedDay === slot.date;
                const statusStyles =
                  slot.status === 'available'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                    : slot.status === 'limited'
                      ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                      : 'bg-red-50 border-red-300 text-red-800 opacity-80 cursor-not-allowed';

                return (
                  <button
                    key={slot.date}
                    disabled={slot.status === 'occupied'}
                    onClick={() => setSelectedDay(slot.date)}
                    title={`${slot.date} — ${
                      slot.status === 'available'
                        ? t.entityPage.statusAvailable
                        : slot.status === 'limited'
                          ? t.entityPage.statusLimited
                          : t.entityPage.statusOccupied
                    }`}
                    className={`h-10 rounded-lg border text-xs font-bold tabular-nums transition-all ${statusStyles} ${
                      isSelected ? 'ring-2 ring-[#0B2545] scale-105' : ''
                    } ${slot.status !== 'occupied' ? 'cursor-pointer' : ''}`}
                  >
                    {slot.dayNumber}
                  </button>
                );
              })}
            </div>

            {/* Legend with explicit text labels (never color-only) */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5 text-emerald-800">
                <span className="w-3 h-3 rounded bg-emerald-200 border border-emerald-400 inline-block" />
                {t.entityPage.statusAvailable}
              </span>
              <span className="flex items-center gap-1.5 text-amber-800">
                <span className="w-3 h-3 rounded bg-amber-200 border border-amber-400 inline-block" />
                {t.entityPage.statusLimited}
              </span>
              <span className="flex items-center gap-1.5 text-red-800">
                <span className="w-3 h-3 rounded bg-red-200 border border-red-400 inline-block" />
                {t.entityPage.statusOccupied}
              </span>
            </div>

            {selectedDay && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 text-center tabular-nums">
                {selectedDay} ·{' '}
                <strong className="text-[#0B2545]">
                  {entity.availabilityCalendar.find((d) => d.date === selectedDay)?.status ===
                  'available'
                    ? t.entityPage.statusAvailable
                    : t.entityPage.statusLimited}
                </strong>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Verification Documents Placeholder Modal */}
      <VerificationDocsModal
        isOpen={docsModalOpen}
        onClose={() => setDocsModalOpen(false)}
        entityName={entity.name}
        verifiedDate={entity.verifiedDate}
        notes={entity.verificationDocumentsNote?.[language]}
      />
    </div>
  );
};
