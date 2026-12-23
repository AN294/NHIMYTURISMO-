import React, { useState } from 'react';
import { useTranslation, useTranslateError } from '../../i18n';
import { useEntityAuth } from '../../contexts/EntityAuthContext';
import { geocodeAddressInAngola, isValidAngolaCoordinates } from '../../lib/geocoding';
import {
  HEALTH_SUBCATEGORIES,
  getHealthSubcategoryLabel,
  hasFeaturedPhoto,
  isValidHealthSubcategory,
} from '../../lib/healthHelpers';
import {
  STANDARD_FUEL_TYPES,
  TRANSPORT_SERVICE_TYPES,
  getFuelTypeLabel,
  getTransportServiceTypeLabel,
  normalizeTransportServiceType,
  parseFuelCommaList,
} from '../../lib/transportHelpers';
import { EntityMediaUploader } from '../../components/entity/EntityMediaUploader';
import {
  deleteEntityStorageFileIfOwned,
  isEntityStorageUrl,
} from '../../lib/entityMediaStorage';
import { sanitizeExternalHttpUrl } from '../../lib/urlSafety';
import {
  CatalogItemType,
  EntityCatalogItemDoc,
  HealthSubcategory,
  TransportServiceType,
  WeeklyDayKey,
  WeeklyMenuDayEntry,
} from '../../types';
import {
  AlertTriangle,
  CalendarDays,
  Car,
  CheckCircle2,
  Compass,
  Film,
  Fuel,
  HeartPulse,
  Home,
  Hotel,
  Image as ImageIcon,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';

export const CategorySpecificModule: React.FC = () => {
  const { t, language } = useTranslation();
  const translateError = useTranslateError();
  const numberLocale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';
  const { entityProfile, catalogItems, updateEntityProfile, addCatalogItem, updateCatalogItem, deleteCatalogItem } =
    useEntityAuth();

  const todayIso = new Date().toISOString().split('T')[0];

  // Shared new catalog item form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [priceAoa, setPriceAoa] = useState('45000');
  const [capacity, setCapacity] = useState('2');
  const [duration, setDuration] = useState(t.categoryModule.defaultDuration);
  const [driverName, setDriverName] = useState('');
  const [vehicleInfo, setVehicleInfo] = useState('');
  const [gpsStartLabel, setGpsStartLabel] = useState('');
  const [gpsStartLat, setGpsStartLat] = useState('-8.8383');
  const [gpsStartLng, setGpsStartLng] = useState('13.2344');
  const [gpsEndLabel, setGpsEndLabel] = useState('');
  const [gpsEndLat, setGpsEndLat] = useState('-12.5734');
  const [gpsEndLng, setGpsEndLng] = useState('13.3948');
  const [healthServiceEquipment, setHealthServiceEquipment] = useState('');
  const [geocodingServicePoint, setGeocodingServicePoint] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [savingMsg, setSavingMsg] = useState<string | null>(null);

  const handleGeocodeServicePoint = async (point: 'start' | 'end') => {
    const label = point === 'start' ? gpsStartLabel : gpsEndLabel;
    if (!label.trim()) {
      setFormError(translateError('GEOCODE_EMPTY_ADDRESS'));
      return;
    }
    setFormError(null);
    setGeocodingServicePoint(true);
    try {
      const res = await geocodeAddressInAngola(`${label.trim()}, Angola`);
      if (point === 'start') {
        setGpsStartLat(res.latitude.toFixed(6));
        setGpsStartLng(res.longitude.toFixed(6));
      } else {
        setGpsEndLat(res.latitude.toFixed(6));
        setGpsEndLng(res.longitude.toFixed(6));
      }
    } catch (err) {
      setFormError(translateError(err));
    } finally {
      setGeocodingServicePoint(false);
    }
  };

  const handleUseCurrentGpsForService = (point: 'start' | 'end') => {
    if (!('geolocation' in navigator)) {
      setFormError(translateError('GPS_UNSUPPORTED'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (point === 'start') {
          setGpsStartLat(pos.coords.latitude.toFixed(6));
          setGpsStartLng(pos.coords.longitude.toFixed(6));
        } else {
          setGpsEndLat(pos.coords.latitude.toFixed(6));
          setGpsEndLng(pos.coords.longitude.toFixed(6));
        }
      },
      () => setFormError(translateError('GPS_ENTITY_FETCH_FAIL'))
    );
  };

  // Hotel additional services state
  const hotelServiceOptions = [
    { key: 'pequeno_almoco', label: t.categoryModule.hotelOptBreakfast },
    { key: 'piscina', label: t.categoryModule.hotelOptPool },
    { key: 'transporte', label: t.categoryModule.hotelOptTransfer },
    { key: 'guia_proprio', label: t.categoryModule.hotelOptGuide },
  ];

  // House / Alojamento local editing states
  const [houseMode, setHouseMode] = useState<'full_house' | 'rooms' | 'both'>(
    entityProfile?.houseFullOrRoomsMode || 'both'
  );
  const [houseVideoUrl, setHouseVideoUrl] = useState(entityProfile?.houseVideoUrl || '');
  const [houseAmenitiesText, setHouseAmenitiesText] = useState(
    (entityProfile?.houseAmenities || []).join(', ')
  );
  const [houseCheckIn, setHouseCheckIn] = useState(entityProfile?.houseCheckIn || '14:00');
  const [houseCheckOut, setHouseCheckOut] = useState(entityProfile?.houseCheckOut || '11:00');
  const [houseSmokingAllowed, setHouseSmokingAllowed] = useState(
    Boolean(entityProfile?.houseSmokingAllowed)
  );
  const [housePetsAllowed, setHousePetsAllowed] = useState(
    Boolean(entityProfile?.housePetsAllowed)
  );

  // Guide profile editing states
  const [guidePhotoUrl, setGuidePhotoUrl] = useState(entityProfile?.guidePhotoUrl || '');
  const [guideAge, setGuideAge] = useState(String(entityProfile?.guideAge || 28));
  const [guideLanguagesText, setGuideLanguagesText] = useState(
    (entityProfile?.guideLanguages || ['Português']).join(', ')
  );
  const [guideZonesText, setGuideZonesText] = useState(
    (entityProfile?.guideZones || []).join(', ')
  );

  // Restaurant Dish of the Day & Hours (also reused for Saúde & Combustível hours)
  const [openingHours, setOpeningHours] = useState(
    entityProfile?.openingHours ||
      (entityProfile?.category === 'transportes_experiencias'
        ? '06:00 - 22:00'
        : '08:00 - 22:00')
  );
  const [dailyDishName, setDailyDishName] = useState(entityProfile?.dailyDishName || '');
  const [dailyDishPhotoUrl, setDailyDishPhotoUrl] = useState(
    entityProfile?.dailyDishPhotoUrl || ''
  );
  const [dailyDishPriceAoa, setDailyDishPriceAoa] = useState(
    String(entityProfile?.dailyDishPriceAoa || 9500)
  );
  const [dailyDishAvailableUntil, setDailyDishAvailableUntil] = useState(
    entityProfile?.dailyDishAvailableUntil || '15:30'
  );

  // Weekly Menu (Mon-Sun) for Restaurants
  const weekDaysOrder: { key: WeeklyDayKey; label: string }[] = [
    { key: 'mon', label: t.ext.entityPanel.dayMon },
    { key: 'tue', label: t.ext.entityPanel.dayTue },
    { key: 'wed', label: t.ext.entityPanel.dayWed },
    { key: 'thu', label: t.ext.entityPanel.dayThu },
    { key: 'fri', label: t.ext.entityPanel.dayFri },
    { key: 'sat', label: t.ext.entityPanel.daySat },
    { key: 'sun', label: t.ext.entityPanel.daySun },
  ];

  const [weeklyMenuDraft, setWeeklyMenuDraft] = useState<WeeklyMenuDayEntry[]>(() =>
    weekDaysOrder.map((d) => {
      const existing = (entityProfile?.weeklyMenu || []).find((m) => m.day === d.key);
      return {
        day: d.key,
        dishName: existing?.dishName || '',
        priceAoa: existing?.priceAoa ?? 0,
        photoUrl: existing?.photoUrl || '',
      };
    })
  );

  // Saúde (6.ª categoria + 5 subcategorias) state
  const [healthSubcategory, setHealthSubcategory] = useState<HealthSubcategory>(
    isValidHealthSubcategory(entityProfile?.healthSubcategory)
      ? entityProfile.healthSubcategory
      : 'hospital_clinica'
  );
  const [healthSpecialtiesText, setHealthSpecialtiesText] = useState(
    (entityProfile?.healthSpecialties || []).join(', ')
  );
  const [healthEmergency24h, setHealthEmergency24h] = useState(
    Boolean(entityProfile?.healthEmergency24h)
  );
  const [healthNightDuty24h, setHealthNightDuty24h] = useState(
    Boolean(entityProfile?.healthNightDuty24h)
  );
  const [healthDeliveryAvailable, setHealthDeliveryAvailable] = useState(
    Boolean(entityProfile?.healthDeliveryAvailable)
  );
  const [healthOpticalServicesText, setHealthOpticalServicesText] = useState(
    (entityProfile?.healthOpticalServices || []).join(', ')
  );
  const [healthAmbulanceVehicleType, setHealthAmbulanceVehicleType] = useState(
    entityProfile?.healthAmbulanceVehicleType || ''
  );
  const [healthAmbulanceEquipmentText, setHealthAmbulanceEquipmentText] = useState(
    (entityProfile?.healthAmbulanceEquipment || []).join(', ')
  );
  const [healthCoverageZonesText, setHealthCoverageZonesText] = useState(
    (entityProfile?.healthCoverageZones || []).join(', ')
  );
  const [healthBasePriceAoa, setHealthBasePriceAoa] = useState(
    String(entityProfile?.basePriceAoa ?? 0)
  );
  const [healthPricePerKmAoa, setHealthPricePerKmAoa] = useState(
    String(entityProfile?.healthPricePerKmAoa ?? 0)
  );
  const [healthContactPhone, setHealthContactPhone] = useState(
    entityProfile?.contactPhone || ''
  );

  // Transportes / Bombas de Combustível state
  const [transportServiceType, setTransportServiceType] = useState<TransportServiceType>(
    normalizeTransportServiceType(entityProfile?.transportServiceType)
  );
  const [selectedStandardFuels, setSelectedStandardFuels] = useState<string[]>(() => {
    const existing = Array.isArray(entityProfile?.fuelTypesAvailable)
      ? entityProfile.fuelTypesAvailable
      : ['gasolina', 'gasoleo'];
    return existing.filter((f) =>
      (STANDARD_FUEL_TYPES as readonly string[]).includes(f.toLowerCase())
    );
  });
  const [customFuelsText, setCustomFuelsText] = useState<string>(() => {
    const existing = Array.isArray(entityProfile?.fuelTypesAvailable)
      ? entityProfile.fuelTypesAvailable
      : [];
    return existing
      .filter((f) => !(STANDARD_FUEL_TYPES as readonly string[]).includes(f.toLowerCase()))
      .join(', ');
  });
  const [fuelOpen24h, setFuelOpen24h] = useState<boolean>(Boolean(entityProfile?.fuelOpen24h));

  if (!entityProfile) return null;

  const isFuelStation =
    entityProfile.category === 'transportes_experiencias' &&
    transportServiceType === 'combustivel';

  const showSaved = () => {
    setSavingMsg(t.entityPanel.savedSuccess);
    setTimeout(() => setSavingMsg(null), 3000);
  };

  const getItemTypeForCategory = (): CatalogItemType => {
    switch (entityProfile.category) {
      case 'hoteis':
        return 'room';
      case 'alojamentos':
        return 'house_unit';
      case 'guias':
        return 'excursion';
      case 'restaurantes':
        return 'dish';
      case 'transportes_experiencias':
        return 'transport_package';
      case 'saude':
        return 'health_service';
    }
  };

  const resetItemForm = () => {
    setEditingItemId(null);
    setTitle('');
    setDescription('');
    setPhotoUrl('');
    setVideoUrl('');
    setPriceAoa('45000');
    setCapacity('2');
    setDuration(t.categoryModule.defaultDuration);
    setDriverName('');
    setVehicleInfo('');
    setGpsStartLabel('');
    setGpsEndLabel('');
    setHealthServiceEquipment('');
    setFormError(null);
  };

  const handleStartEditItem = (item: EntityCatalogItemDoc) => {
    setEditingItemId(item.id);
    setTitle(item.title || '');
    setDescription(item.description || '');
    setPhotoUrl(item.photoUrl || '');
    setVideoUrl(item.videoUrl || '');
    setPriceAoa(String(item.priceAoa ?? 0));
    setCapacity(String(item.capacity ?? 2));
    setDuration(item.duration || t.categoryModule.defaultDuration);
    setDriverName(item.driverName || '');
    setVehicleInfo(item.vehicleInfo || '');
    setGpsStartLabel(item.gpsStartLabel || '');
    setGpsStartLat(item.gpsStartLat !== undefined ? String(item.gpsStartLat) : '-8.8383');
    setGpsStartLng(item.gpsStartLng !== undefined ? String(item.gpsStartLng) : '13.2344');
    setGpsEndLabel(item.gpsEndLabel || '');
    setGpsEndLat(item.gpsEndLat !== undefined ? String(item.gpsEndLat) : '-12.5734');
    setGpsEndLng(item.gpsEndLng !== undefined ? String(item.gpsEndLng) : '13.3948');
    setHealthServiceEquipment(item.healthEquipment || '');
    setFormError(null);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) return;

    // Strict Restaurante rule: dish without photo cannot be published
    if (entityProfile.category === 'restaurantes' && !photoUrl.trim()) {
      setFormError(t.entityPanel.restaurantPhotoRequiredWarn);
      return;
    }

    // Strict Transporte/Experiência rule: video URL mandatory (not required for Combustível fuel stations)
    if (
      entityProfile.category === 'transportes_experiencias' &&
      !isFuelStation &&
      !videoUrl.trim()
    ) {
      setFormError(t.entityPanel.transportVideoRequiredWarn);
      return;
    }

    const basePayload = {
      title: title.trim(),
      description: description.trim(),
      photoUrl: photoUrl.trim(),
      videoUrl: videoUrl.trim(),
      priceAoa: Math.max(0, Number(priceAoa) || 0),
      capacity: Math.max(1, Number(capacity) || 2),
      duration: duration.trim(),
      driverName: driverName.trim(),
      vehicleInfo: vehicleInfo.trim(),
      gpsStartLat: Number(gpsStartLat) || undefined,
      gpsStartLng: Number(gpsStartLng) || undefined,
      gpsStartLabel: gpsStartLabel.trim() || undefined,
      gpsEndLat: Number(gpsEndLat) || undefined,
      gpsEndLng: Number(gpsEndLng) || undefined,
      gpsEndLabel: gpsEndLabel.trim() || undefined,
      healthSubcategory: entityProfile.category === 'saude' ? healthSubcategory : undefined,
      healthEquipment:
        entityProfile.category === 'saude' && healthServiceEquipment.trim()
          ? healthServiceEquipment.trim().slice(0, 200)
          : undefined,
    };

    if (editingItemId) {
      await updateCatalogItem(editingItemId, basePayload);
    } else {
      await addCatalogItem({
        ...basePayload,
        itemType: getItemTypeForCategory(),
        isAvailable: true,
      });
    }

    resetItemForm();
    showSaved();
  };

  const dailyDishMissingToday =
    entityProfile.category === 'restaurantes' &&
    entityProfile.dailyDishPublishedDate !== todayIso;

  return (
    <div className="space-y-6">
      {savingMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{savingMsg}</span>
        </div>
      )}

      {/* =========================================
          1. HOTEL: Serviços Adicionais
      ========================================= */}
      {entityProfile.category === 'hoteis' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <Hotel className="w-5 h-5 text-[#EA580C]" />
            <h3 className="text-lg font-extrabold text-[#0B2545]">
              {t.entityPanel.hotelServicesHeading}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {hotelServiceOptions.map((srv) => {
              const active = (entityProfile.hotelExtraServices || []).includes(srv.key);
              return (
                <button
                  key={srv.key}
                  type="button"
                  onClick={async () => {
                    const current = entityProfile.hotelExtraServices || [];
                    const updated = active
                      ? current.filter((x) => x !== srv.key)
                      : [...current, srv.key];
                    await updateEntityProfile({ hotelExtraServices: updated });
                    showSaved();
                  }}
                  className={`p-3.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-orange-50 border-[#EA580C] text-[#0B2545]'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <span>{srv.label}</span>
                  <CheckCircle2
                    className={`w-4 h-4 ${active ? 'text-[#EA580C]' : 'text-slate-300'}`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================
          2. CASA / ALOJAMENTO: Dados & Regras da Casa
      ========================================= */}
      {entityProfile.category === 'alojamentos' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-5">
          <div className="flex items-center gap-2">
            <Home className="w-5 h-5 text-[#EA580C]" />
            <h3 className="text-lg font-extrabold text-[#0B2545]">
              {t.entityPanel.houseModuleHeading}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.categoryModule.houseModeLabel}
              </label>
              <select
                value={houseMode}
                onChange={(e) =>
                  setHouseMode(e.target.value as 'full_house' | 'rooms' | 'both')
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
              >
                <option value="full_house">{t.categoryModule.houseModeFull}</option>
                <option value="rooms">{t.categoryModule.houseModeRooms}</option>
                <option value="both">{t.categoryModule.houseModeBoth}</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="block font-bold text-slate-700">
                {t.entityPanel.itemVideoLabel}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="url"
                  value={houseVideoUrl}
                  onChange={(e) => setHouseVideoUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 min-w-[180px] px-3 py-2.5 rounded-xl border border-slate-200"
                />
                {houseVideoUrl.trim() && (
                  <button
                    type="button"
                    onClick={async () => {
                      const prev = houseVideoUrl.trim();
                      setHouseVideoUrl('');
                      await updateEntityProfile({ houseVideoUrl: '' });
                      const delRes = await deleteEntityStorageFileIfOwned(
                        prev,
                        entityProfile.id
                      );
                      setSavingMsg(
                        delRes === 'error'
                          ? t.ext.entityPanel.mediaStorageDeleteWarn
                          : t.ext.entityPanel.mediaRemovedNotice
                      );
                    }}
                    className="p-2.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 cursor-pointer"
                    aria-label={t.ext.entityPanel.removeMediaBtn}
                    title={t.ext.entityPanel.removeMediaBtn}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <EntityMediaUploader
                kind="video"
                entityId={entityProfile.id}
                ownerUid={entityProfile.ownerUid}
                slot="house_video"
                compact
                onUploaded={async (downloadUrl) => {
                  const prev = entityProfile.houseVideoUrl || '';
                  setHouseVideoUrl(downloadUrl);
                  await updateEntityProfile({ houseVideoUrl: downloadUrl });
                  if (prev && prev !== downloadUrl) {
                    void deleteEntityStorageFileIfOwned(prev, entityProfile.id);
                  }
                  setSavingMsg(t.ext.entityPanel.mediaUploadedSavedNotice);
                }}
              />
              {houseVideoUrl.trim() && (
                <div className="text-[10px] font-bold text-slate-500">
                  {isEntityStorageUrl(houseVideoUrl, entityProfile.id)
                    ? t.ext.entityPanel.sourceStorageBadge
                    : t.ext.entityPanel.sourceExternalBadge}
                </div>
              )}
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-bold text-slate-700 mb-1">
              {t.categoryModule.houseAmenitiesLabel}
            </label>
            <input
              type="text"
              value={houseAmenitiesText}
              onChange={(e) => setHouseAmenitiesText(e.target.value)}
              placeholder={t.categoryModule.houseAmenitiesPlaceholder}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-3">
            <h4 className="text-sm font-bold text-[#0B2545]">
              {t.entityPanel.houseRulesHeading}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Check-in</label>
                <input
                  type="text"
                  value={houseCheckIn}
                  onChange={(e) => setHouseCheckIn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Check-out</label>
                <input
                  type="text"
                  value={houseCheckOut}
                  onChange={(e) => setHouseCheckOut(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={houseSmokingAllowed}
                  onChange={(e) => setHouseSmokingAllowed(e.target.checked)}
                />
                <span className="font-semibold">{t.categoryModule.houseSmokingLabel}</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={housePetsAllowed}
                  onChange={(e) => setHousePetsAllowed(e.target.checked)}
                />
                <span className="font-semibold">{t.categoryModule.housePetsLabel}</span>
              </label>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await updateEntityProfile({
                houseFullOrRoomsMode: houseMode,
                houseVideoUrl: houseVideoUrl.trim(),
                houseAmenities: houseAmenitiesText
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .slice(0, 20),
                houseCheckIn,
                houseCheckOut,
                houseSmokingAllowed,
                housePetsAllowed,
              });
              showSaved();
            }}
            className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold cursor-pointer"
          >
            {t.entityPanel.saveChangesBtn}
          </button>
        </div>
      )}

      {/* =========================================
          3. GUIA TURÍSTICO: Perfil do Guia
      ========================================= */}
      {entityProfile.category === 'guias' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#EA580C]" />
            <h3 className="text-lg font-extrabold text-[#0B2545]">
              {t.entityPanel.guideProfileHeading}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                {t.entityPanel.itemPhotoLabel}
              </label>
              <input
                type="url"
                value={guidePhotoUrl}
                onChange={(e) => setGuidePhotoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.categoryModule.guideAgeLabel}
              </label>
              <input
                type="number"
                min={18}
                max={99}
                value={guideAge}
                onChange={(e) => setGuideAge(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.categoryModule.guideLanguagesLabel}
              </label>
              <input
                type="text"
                value={guideLanguagesText}
                onChange={(e) => setGuideLanguagesText(e.target.value)}
                placeholder={t.categoryModule.guideLanguagesPlaceholder}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.categoryModule.guideZonesLabel}
              </label>
              <input
                type="text"
                value={guideZonesText}
                onChange={(e) => setGuideZonesText(e.target.value)}
                placeholder={t.categoryModule.guideZonesPlaceholder}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await updateEntityProfile({
                guidePhotoUrl: guidePhotoUrl.trim(),
                guideAge: Math.max(18, Math.min(99, Number(guideAge) || 28)),
                guideLanguages: guideLanguagesText
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .slice(0, 12),
                guideZones: guideZonesText
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .slice(0, 21),
              });
              showSaved();
            }}
            className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold cursor-pointer"
          >
            {t.entityPanel.saveChangesBtn}
          </button>
        </div>
      )}

      {/* =========================================
          4. RESTAURANTE: Prato do Dia + Horário
      ========================================= */}
      {entityProfile.category === 'restaurantes' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Utensils className="w-5 h-5 text-[#EA580C]" />
              <h3 className="text-lg font-extrabold text-[#0B2545]">
                {t.entityPanel.restaurantDailyDishHeading}
              </h3>
            </div>
          </div>

          {dailyDishMissingToday && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t.entityPanel.restaurantDailyDishReminder}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.categoryModule.restaurantDishNameLabel}
              </label>
              <input
                type="text"
                value={dailyDishName}
                onChange={(e) => setDailyDishName(e.target.value)}
                placeholder={t.categoryModule.restaurantDishNamePlaceholder}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>
            <div className="space-y-2">
              <label className="block font-bold text-slate-700">
                {t.entityPanel.itemPhotoLabel} *
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="url"
                  value={dailyDishPhotoUrl}
                  onChange={(e) => setDailyDishPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 min-w-[160px] px-3 py-2.5 rounded-xl border border-slate-200"
                />
                {sanitizeExternalHttpUrl(dailyDishPhotoUrl) && (
                  <img
                    src={sanitizeExternalHttpUrl(dailyDishPhotoUrl)!}
                    alt={dailyDishName || 'Prato'}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                )}
              </div>
              <EntityMediaUploader
                kind="image"
                entityId={entityProfile.id}
                ownerUid={entityProfile.ownerUid}
                slot="dish"
                compact
                onUploaded={async (downloadUrl) => {
                  const prev = entityProfile.dailyDishPhotoUrl || '';
                  setDailyDishPhotoUrl(downloadUrl);
                  await updateEntityProfile({ dailyDishPhotoUrl: downloadUrl });
                  if (prev && prev !== downloadUrl) {
                    void deleteEntityStorageFileIfOwned(prev, entityProfile.id);
                  }
                  setSavingMsg(t.ext.entityPanel.mediaUploadedSavedNotice);
                }}
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.entityPanel.itemPriceLabel}
              </label>
              <input
                type="number"
                min={0}
                value={dailyDishPriceAoa}
                onChange={(e) => setDailyDishPriceAoa(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.categoryModule.restaurantHoursLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={dailyDishAvailableUntil}
                  onChange={(e) => setDailyDishAvailableUntil(e.target.value)}
                  placeholder="15:30"
                  className="px-3 py-2.5 rounded-xl border border-slate-200"
                />
                <input
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  placeholder="08:00 - 22:00"
                  className="px-3 py-2.5 rounded-xl border border-slate-200"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              if (!dailyDishPhotoUrl.trim()) {
                setFormError(t.entityPanel.restaurantPhotoRequiredWarn);
                return;
              }
              setFormError(null);
              await updateEntityProfile({
                dailyDishName: dailyDishName.trim(),
                dailyDishPhotoUrl: dailyDishPhotoUrl.trim(),
                dailyDishPriceAoa: Math.max(0, Number(dailyDishPriceAoa) || 0),
                dailyDishAvailableUntil: dailyDishAvailableUntil.trim(),
                dailyDishPublishedDate: todayIso,
                openingHours: openingHours.trim(),
              });
              showSaved();
            }}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            {t.categoryModule.restaurantPublishDishBtn} ({todayIso})
          </button>

          {/* Weekly Menu (Segunda a Domingo) */}
          <div className="pt-5 border-t border-slate-100 space-y-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#EA580C]" />
              <div>
                <h4 className="text-sm font-extrabold text-[#0B2545]">
                  {t.ext.entityPanel.weeklyMenuTitle}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {t.ext.entityPanel.weeklyMenuSubtitle}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 text-xs">
              {weekDaysOrder.map((d) => {
                const entry = weeklyMenuDraft.find((x) => x.day === d.key) || {
                  day: d.key,
                  dishName: '',
                  priceAoa: 0,
                  photoUrl: '',
                };
                const updateDay = (patch: Partial<WeeklyMenuDayEntry>) => {
                  setWeeklyMenuDraft((prev) =>
                    prev.map((x) => (x.day === d.key ? { ...x, ...patch } : x))
                  );
                };
                return (
                  <div
                    key={d.key}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <span className="sm:col-span-2 font-extrabold text-[#0B2545]">
                      {d.label}
                    </span>
                    <input
                      type="text"
                      value={entry.dishName}
                      onChange={(e) => updateDay({ dishName: e.target.value })}
                      placeholder={t.ext.entityPanel.dishNamePlaceholder}
                      className="sm:col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                    />
                    <input
                      type="number"
                      min={0}
                      value={entry.priceAoa || ''}
                      onChange={(e) =>
                        updateDay({ priceAoa: Math.max(0, Number(e.target.value) || 0) })
                      }
                      placeholder="Kz"
                      className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white tabular-nums"
                    />
                    <input
                      type="url"
                      value={entry.photoUrl || ''}
                      onChange={(e) => updateDay({ photoUrl: e.target.value })}
                      placeholder="https://..."
                      className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={async () => {
                const cleaned = weeklyMenuDraft
                  .map((m) => ({
                    day: m.day,
                    dishName: m.dishName.trim(),
                    priceAoa: Math.max(0, Number(m.priceAoa) || 0),
                    photoUrl: (m.photoUrl || '').trim(),
                  }))
                  .filter((m) => m.dishName.length > 0);
                await updateEntityProfile({ weeklyMenu: cleaned });
                showSaved();
              }}
              className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold cursor-pointer"
            >
              {t.ext.entityPanel.saveWeeklyMenuBtn}
            </button>
          </div>
        </div>
      )}

      {/* =========================================
          5. SAÚDE: 5 Subcategorias & Campos Específicos
      ========================================= */}
      {entityProfile.category === 'saude' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-5">
          <div className="flex items-start gap-2.5">
            <HeartPulse className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-lg font-extrabold text-[#0B2545]">
                {t.ext.health.panelHeading}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{t.ext.health.panelSubtitle}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.ext.health.subcategoryLabel} *
              </label>
              <select
                value={healthSubcategory}
                onChange={(e) => setHealthSubcategory(e.target.value as HealthSubcategory)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                {HEALTH_SUBCATEGORIES.map((sub) => (
                  <option key={sub} value={sub}>
                    {getHealthSubcategoryLabel(sub, t.ext.health)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.ext.health.openingHoursLabel}
              </label>
              <input
                type="text"
                maxLength={120}
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                placeholder="08:00 - 20:00"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                {t.ext.entityPanel.contactPhoneLabel}
              </label>
              <input
                type="tel"
                maxLength={40}
                value={healthContactPhone}
                onChange={(e) => setHealthContactPhone(e.target.value)}
                placeholder={t.ext.entityPanel.contactPhonePlaceholder}
                className="w-full sm:max-w-sm px-3 py-2.5 rounded-xl border border-slate-200 font-mono"
              />
            </div>
          </div>

          {/* Subcategoria: Hospital / Clínica */}
          {healthSubcategory === 'hospital_clinica' && (
            <div className="space-y-4 text-xs pt-2 border-t border-slate-100">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.ext.health.specialtiesLabel} ({t.ext.health.commaSeparatedHint})
                </label>
                <input
                  type="text"
                  value={healthSpecialtiesText}
                  onChange={(e) => setHealthSpecialtiesText(e.target.value)}
                  placeholder={t.ext.health.specialtiesPlaceholder}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer max-w-sm">
                <input
                  type="checkbox"
                  checked={healthEmergency24h}
                  onChange={(e) => setHealthEmergency24h(e.target.checked)}
                />
                <span className="font-bold text-[#0B2545]">{t.ext.health.emergency24hLabel}</span>
              </label>
            </div>
          )}

          {/* Subcategoria: Farmácia */}
          {healthSubcategory === 'farmacia' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={healthNightDuty24h}
                  onChange={(e) => setHealthNightDuty24h(e.target.checked)}
                />
                <span className="font-bold text-[#0B2545]">{t.ext.health.nightDuty24hLabel}</span>
              </label>
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={healthDeliveryAvailable}
                  onChange={(e) => setHealthDeliveryAvailable(e.target.checked)}
                />
                <span className="font-bold text-[#0B2545]">
                  {t.ext.health.deliveryAvailableLabel}
                </span>
              </label>
            </div>
          )}

          {/* Subcategoria: Dentista */}
          {healthSubcategory === 'dentista' && (
            <div className="space-y-4 text-xs pt-2 border-t border-slate-100">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.ext.health.specialtiesLabel} ({t.ext.health.commaSeparatedHint})
                </label>
                <input
                  type="text"
                  value={healthSpecialtiesText}
                  onChange={(e) => setHealthSpecialtiesText(e.target.value)}
                  placeholder={t.ext.health.specialtiesPlaceholder}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-[#0B2545] flex items-center gap-2.5">
                <CalendarDays className="w-4 h-4 text-[#EA580C] shrink-0" />
                <span>{t.ext.health.dentistPanelCalendarNote}</span>
              </div>
            </div>
          )}

          {/* Subcategoria: Ótica */}
          {healthSubcategory === 'otica' && (
            <div className="space-y-3 text-xs pt-2 border-t border-slate-100">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.ext.health.opticalServicesLabel} ({t.ext.health.commaSeparatedHint})
                </label>
                <input
                  type="text"
                  value={healthOpticalServicesText}
                  onChange={(e) => setHealthOpticalServicesText(e.target.value)}
                  placeholder={t.ext.health.opticalServicesPlaceholder}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                />
              </div>
            </div>
          )}

          {/* Subcategoria: Transporte Médico / Ambulância */}
          {healthSubcategory === 'ambulancia' && (
            <div className="space-y-4 text-xs pt-2 border-t border-slate-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.ext.health.ambulanceVehicleLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={healthAmbulanceVehicleType}
                    onChange={(e) => setHealthAmbulanceVehicleType(e.target.value)}
                    placeholder={t.ext.health.ambulanceVehiclePlaceholder}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer w-full">
                    <input
                      type="checkbox"
                      checked={healthEmergency24h}
                      onChange={(e) => setHealthEmergency24h(e.target.checked)}
                    />
                    <span className="font-bold text-[#0B2545]">
                      {t.ext.health.emergency24hLabel}
                    </span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.ext.health.ambulanceEquipmentLabel} ({t.ext.health.commaSeparatedHint})
                  </label>
                  <input
                    type="text"
                    value={healthAmbulanceEquipmentText}
                    onChange={(e) => setHealthAmbulanceEquipmentText(e.target.value)}
                    placeholder={t.ext.health.ambulanceEquipmentPlaceholder}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.ext.health.coverageZonesLabel} ({t.ext.health.commaSeparatedHint})
                  </label>
                  <input
                    type="text"
                    value={healthCoverageZonesText}
                    onChange={(e) => setHealthCoverageZonesText(e.target.value)}
                    placeholder={t.ext.health.coverageZonesPlaceholder}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.ext.health.pricePerCallLabel} (AOA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={healthBasePriceAoa}
                    onChange={(e) => setHealthBasePriceAoa(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.ext.health.pricePerKmLabel} (AOA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={healthPricePerKmAoa}
                    onChange={(e) => setHealthPricePerKmAoa(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={async () => {
              const splitClean = (raw: string, limit: number) =>
                raw
                  .split(',')
                  .map((s) => s.trim().slice(0, 120))
                  .filter(Boolean)
                  .slice(0, limit);

              await updateEntityProfile({
                healthSubcategory,
                openingHours: openingHours.trim().slice(0, 120),
                contactPhone: healthContactPhone.trim().slice(0, 40),
                healthSpecialties: splitClean(healthSpecialtiesText, 20),
                healthEmergency24h,
                healthNightDuty24h,
                healthDeliveryAvailable,
                healthOpticalServices: splitClean(healthOpticalServicesText, 20),
                healthAmbulanceVehicleType: healthAmbulanceVehicleType.trim().slice(0, 120),
                healthAmbulanceEquipment: splitClean(healthAmbulanceEquipmentText, 20),
                healthCoverageZones: splitClean(healthCoverageZonesText, 21),
                ...(healthSubcategory === 'ambulancia'
                  ? {
                      basePriceAoa: Math.max(0, Number(healthBasePriceAoa) || 0),
                      healthPricePerKmAoa: Math.max(0, Number(healthPricePerKmAoa) || 0),
                    }
                  : {}),
              });
              showSaved();
            }}
            className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold cursor-pointer"
          >
            {t.ext.health.saveHealthProfileBtn}
          </button>
        </div>
      )}

      {/* =========================================
          5B. TRANSPORTES & BOMBAS DE COMBUSTÍVEL
      ========================================= */}
      {entityProfile.category === 'transportes_experiencias' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-5">
          <div className="flex items-start gap-2.5">
            {isFuelStation ? (
              <Fuel className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            ) : (
              <Car className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
            )}
            <div>
              <h3 className="text-lg font-extrabold text-[#0B2545]">
                {t.ext.transportFuel.panelHeading}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{t.ext.transportFuel.panelSubtitle}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.ext.transportFuel.serviceTypeLabel} *
              </label>
              <select
                value={transportServiceType}
                onChange={(e) =>
                  setTransportServiceType(e.target.value as TransportServiceType)
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                {TRANSPORT_SERVICE_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {getTransportServiceTypeLabel(st, t.ext.transportFuel)}
                  </option>
                ))}
              </select>
            </div>

            {isFuelStation && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.ext.transportFuel.openingHoursLabel}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  placeholder="24h / 06:00 - 22:00"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                />
              </div>
            )}
          </div>

          {isFuelStation && (
            <div className="space-y-4 pt-2 border-t border-slate-100 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-2">
                  {t.ext.transportFuel.fuelTypesLabel}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {STANDARD_FUEL_TYPES.map((fuelKey) => {
                    const checked = selectedStandardFuels.includes(fuelKey);
                    return (
                      <label
                        key={fuelKey}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-bold transition-colors ${
                          checked
                            ? 'bg-teal-50 border-teal-600 text-teal-900'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedStandardFuels((prev) =>
                              checked ? prev.filter((x) => x !== fuelKey) : [...prev, fuelKey]
                            )
                          }
                        />
                        <span>{getFuelTypeLabel(fuelKey, t.ext.transportFuel)}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.ext.transportFuel.customFuelLabel}
                  </label>
                  <input
                    type="text"
                    value={customFuelsText}
                    onChange={(e) => setCustomFuelsText(e.target.value)}
                    placeholder={t.ext.transportFuel.customFuelPlaceholder}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer w-full">
                    <input
                      type="checkbox"
                      checked={fuelOpen24h}
                      onChange={(e) => setFuelOpen24h(e.target.checked)}
                    />
                    <span className="font-bold text-[#0B2545]">
                      {t.ext.transportFuel.open24hLabel}
                    </span>
                  </label>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{t.ext.transportFuel.stationPhotoNote}</span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={async () => {
              const combinedFuels = isFuelStation
                ? Array.from(
                    new Set([
                      ...selectedStandardFuels,
                      ...parseFuelCommaList(customFuelsText, 12),
                    ])
                  ).slice(0, 12)
                : [];
              await updateEntityProfile({
                transportServiceType,
                fuelTypesAvailable: combinedFuels,
                fuelOpen24h: isFuelStation ? fuelOpen24h : false,
                ...(isFuelStation ? { openingHours: openingHours.trim().slice(0, 120) } : {}),
              });
              showSaved();
            }}
            className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold cursor-pointer"
          >
            {t.ext.transportFuel.saveFuelProfileBtn}
          </button>
        </div>
      )}

      {/* =========================================
          CATÁLOGO COMUM POR CATEGORIA (CRUD)
      ========================================= */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {entityProfile.category === 'hoteis' && <Hotel className="w-5 h-5 text-[#EA580C]" />}
            {entityProfile.category === 'alojamentos' && <Home className="w-5 h-5 text-[#EA580C]" />}
            {entityProfile.category === 'guias' && <Compass className="w-5 h-5 text-[#EA580C]" />}
            {entityProfile.category === 'restaurantes' && <Utensils className="w-5 h-5 text-[#EA580C]" />}
            {entityProfile.category === 'transportes_experiencias' &&
              (isFuelStation ? (
                <Fuel className="w-5 h-5 text-teal-700" />
              ) : (
                <Car className="w-5 h-5 text-[#EA580C]" />
              ))}
            {entityProfile.category === 'saude' && (
              <HeartPulse className="w-5 h-5 text-[#EA580C]" />
            )}
            <h3 className="text-lg font-extrabold text-[#0B2545]">
              {entityProfile.category === 'hoteis'
                ? t.entityPanel.hotelRoomsHeading
                : entityProfile.category === 'alojamentos'
                  ? t.entityPanel.houseModuleHeading
                  : entityProfile.category === 'guias'
                    ? t.entityPanel.guideExcursionsHeading
                    : entityProfile.category === 'restaurantes'
                      ? t.entityPanel.restaurantMenuHeading
                      : entityProfile.category === 'saude'
                        ? t.ext.health.servicesCatalogHeading
                        : isFuelStation
                          ? t.ext.transportFuel.fuelCatalogHeading
                          : t.entityPanel.transportModuleHeading}
            </h3>
          </div>
        </div>

        {(entityProfile.category === 'saude' || isFuelStation) && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {isFuelStation
                ? t.ext.transportFuel.stationPhotoNote
                : t.ext.health.goldenRuleHealthNote}
            </span>
          </div>
        )}

        {formError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Add / Edit Item Form */}
        <form
          onSubmit={handleSaveItem}
          className={`p-4 sm:p-5 rounded-2xl border space-y-3 text-xs ${
            editingItemId
              ? 'bg-orange-50/60 border-[#EA580C]'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-extrabold text-[#0B2545] flex items-center gap-1.5">
              {editingItemId ? (
                <>
                  <Pencil className="w-4 h-4 text-[#EA580C]" />
                  <span>{t.categoryModule.editingBannerTitle}</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-[#EA580C]" />
                  <span>{t.entityPanel.addNewItemBtn}</span>
                </>
              )}
            </p>
            {editingItemId && (
              <button
                type="button"
                onClick={resetItemForm}
                className="text-xs font-bold text-slate-600 hover:text-[#0B2545] underline cursor-pointer"
              >
                {t.categoryModule.cancelEditBtn}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.entityPanel.itemNameLabel} *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isFuelStation ? t.ext.transportFuel.fuelItemPlaceholder : undefined}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.entityPanel.itemPriceLabel} *
              </label>
              <input
                type="number"
                min={0}
                required
                value={priceAoa}
                onChange={(e) => setPriceAoa(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">
                {t.entityPanel.itemPhotoLabel}{' '}
                {entityProfile.category === 'restaurantes' ? '*' : ''}
              </label>
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
              <EntityMediaUploader
                kind="image"
                entityId={entityProfile.id}
                ownerUid={entityProfile.ownerUid}
                slot="catalog"
                compact
                onUploaded={(downloadUrl) => {
                  setPhotoUrl(downloadUrl);
                }}
              />
            </div>

            {entityProfile.category !== 'restaurantes' && !isFuelStation && (
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-700">
                  {t.entityPanel.itemVideoLabel}{' '}
                  {entityProfile.category === 'transportes_experiencias' ? '*' : ''}
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
                <EntityMediaUploader
                  kind="video"
                  entityId={entityProfile.id}
                  ownerUid={entityProfile.ownerUid}
                  slot="catalog"
                  compact
                  onUploaded={(downloadUrl) => {
                    setVideoUrl(downloadUrl);
                  }}
                />
              </div>
            )}

            {(entityProfile.category === 'hoteis' ||
              entityProfile.category === 'alojamentos') && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.entityPanel.itemCapacityLabel}
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>
            )}

            {(entityProfile.category === 'guias' ||
              entityProfile.category === 'transportes_experiencias' ||
              entityProfile.category === 'saude') && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.entityPanel.itemDurationLabel}
                </label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder={
                    entityProfile.category === 'saude'
                      ? t.ext.health.serviceDurationHint
                      : isFuelStation
                        ? t.ext.transportFuel.unitPerLiter
                        : undefined
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>
            )}

            {entityProfile.category === 'saude' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.ext.health.serviceEquipmentLabel}
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={healthServiceEquipment}
                  onChange={(e) => setHealthServiceEquipment(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>
            )}

            {entityProfile.category === 'transportes_experiencias' && !isFuelStation && (
              <>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.entityPanel.itemDriverLabel}
                  </label>
                  <input
                    type="text"
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.entityPanel.itemVehicleLabel}
                  </label>
                  <input
                    type="text"
                    value={vehicleInfo}
                    onChange={(e) => setVehicleInfo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block font-bold text-slate-700">
                      {t.entityPanel.gpsStartLabel}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUseCurrentGpsForService('start')}
                        className="text-[10px] font-bold text-blue-700 hover:underline cursor-pointer"
                      >
                        {t.categoryModule.gpsCurrentBtn}
                      </button>
                      <button
                        type="button"
                        disabled={geocodingServicePoint}
                        onClick={() => void handleGeocodeServicePoint('start')}
                        className="text-[10px] font-bold text-[#EA580C] hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {t.categoryModule.geocodeBtn}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      value={gpsStartLabel}
                      onChange={(e) => setGpsStartLabel(e.target.value)}
                      placeholder={t.categoryModule.gpsStartInputPlaceholder}
                      className="px-2 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                    <input
                      type="number"
                      step="0.000001"
                      value={gpsStartLat}
                      onChange={(e) => setGpsStartLat(e.target.value)}
                      placeholder="Lat"
                      className="px-2 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                    <input
                      type="number"
                      step="0.000001"
                      value={gpsStartLng}
                      onChange={(e) => setGpsStartLng(e.target.value)}
                      placeholder="Lng"
                      className="px-2 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block font-bold text-slate-700">
                      {t.entityPanel.gpsEndLabel}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUseCurrentGpsForService('end')}
                        className="text-[10px] font-bold text-blue-700 hover:underline cursor-pointer"
                      >
                        {t.categoryModule.gpsCurrentBtn}
                      </button>
                      <button
                        type="button"
                        disabled={geocodingServicePoint}
                        onClick={() => void handleGeocodeServicePoint('end')}
                        className="text-[10px] font-bold text-[#EA580C] hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {t.categoryModule.geocodeBtn}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      value={gpsEndLabel}
                      onChange={(e) => setGpsEndLabel(e.target.value)}
                      placeholder={t.categoryModule.gpsEndInputPlaceholder}
                      className="px-2 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                    <input
                      type="number"
                      step="0.000001"
                      value={gpsEndLat}
                      onChange={(e) => setGpsEndLat(e.target.value)}
                      placeholder="Lat"
                      className="px-2 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                    <input
                      type="number"
                      step="0.000001"
                      value={gpsEndLng}
                      onChange={(e) => setGpsEndLng(e.target.value)}
                      placeholder="Lng"
                      className="px-2 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                </div>
              </>
            )}

            {entityProfile.category === 'guias' && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block font-bold text-slate-700">
                    {t.entityPanel.gpsStartLabel} ({t.categoryModule.excursionGpsBadge})
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (isValidAngolaCoordinates(entityProfile.latitude, entityProfile.longitude)) {
                          setGpsStartLat(String(entityProfile.latitude));
                          setGpsStartLng(String(entityProfile.longitude));
                        }
                      }}
                      className="text-[10px] font-bold text-[#0B2545] hover:underline cursor-pointer"
                    >
                      {t.categoryModule.entityPinShortLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUseCurrentGpsForService('start')}
                      className="text-[10px] font-bold text-blue-700 hover:underline cursor-pointer"
                    >
                      {t.categoryModule.gpsCurrentBtn}
                    </button>
                    <button
                      type="button"
                      disabled={geocodingServicePoint}
                      onClick={() => void handleGeocodeServicePoint('start')}
                      className="text-[10px] font-bold text-[#EA580C] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      {t.categoryModule.geocodeBtn}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    value={gpsStartLabel}
                    onChange={(e) => setGpsStartLabel(e.target.value)}
                    placeholder={t.categoryModule.excursionPinShortLabel}
                    className="px-2 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                  <input
                    type="number"
                    step="0.000001"
                    value={gpsStartLat}
                    onChange={(e) => setGpsStartLat(e.target.value)}
                    className="px-2 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                  <input
                    type="number"
                    step="0.000001"
                    value={gpsStartLng}
                    onChange={(e) => setGpsStartLng(e.target.value)}
                    className="px-2 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.entityPanel.itemDescLabel}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold cursor-pointer"
            >
              {editingItemId ? t.categoryModule.saveItemEditBtn : t.entityPanel.addNewItemBtn}
            </button>
            {editingItemId && (
              <button
                type="button"
                onClick={resetItemForm}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                {t.categoryModule.cancelEditBtn}
              </button>
            )}
          </div>
        </form>

        {/* Catalog List */}
        {catalogItems.length === 0 ? (
          <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
            {t.categoryModule.emptyCatalogNotice}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {catalogItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex gap-3">
                  <div className="w-20 h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center border border-slate-200">
                    {item.photoUrl ? (
                      <img
                        src={item.photoUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-[#0B2545] truncate">{item.title}</h4>
                    <p className="text-xs font-extrabold text-[#EA580C] tabular-nums mt-0.5">
                      {item.priceAoa.toLocaleString(numberLocale)} Kz
                    </p>
                    {item.description && (
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-1 break-words">
                        {item.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] text-slate-500">
                      {(entityProfile.category === 'saude' || isFuelStation) &&
                        !hasFeaturedPhoto(item.photoUrl) && (
                          <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded">
                            <AlertTriangle className="w-3 h-3 text-amber-700" />
                            {t.ext.health.hiddenNoPhotoBadge}
                          </span>
                        )}
                      {item.healthEquipment && (
                        <span className="inline-flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded">
                          {item.healthEquipment}
                        </span>
                      )}
                      {item.videoUrl && (
                        <span className="inline-flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded">
                          <Film className="w-3 h-3 text-[#EA580C]" />
                          {t.categoryModule.videoBadge}
                        </span>
                      )}
                      {item.gpsStartLabel && (
                        <span className="inline-flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded">
                          <MapPin className="w-3 h-3 text-[#EA580C]" />
                          {item.gpsStartLabel}
                          {item.gpsEndLabel ? ` → ${item.gpsEndLabel}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      updateCatalogItem(item.id, { isAvailable: !item.isAvailable })
                    }
                    className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                      item.isAvailable
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {item.isAvailable ? t.entityPage.roomAvailable : t.entityPage.roomOccupied}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleStartEditItem(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[#0B2545] hover:bg-slate-50 font-bold cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>{t.categoryModule.editItemBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCatalogItem(item.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      aria-label={t.entityPanel.deleteItemBtn}
                    >
                      <Trash2 className="w-4 h-4" />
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
};
