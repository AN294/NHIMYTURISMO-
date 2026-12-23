import React, { useState } from 'react';
import { useTranslation } from '../../i18n';
import { getLocalizedProvince } from '../../i18n/angolaTranslations';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import { useGps } from '../../contexts/GpsContext';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { TouristInterestSlug } from '../../types';
import { CriteriaReviewComposer } from '../../components/reviews/CriteriaReviewComposer';
import { AutoTranslatedText } from '../../components/common/AutoTranslatedText';
import {
  Building2,
  Calendar,
  Car,
  CheckCircle2,
  Compass,
  FileText,
  LifeBuoy,
  MapPin,
  MessageSquare,
  PlaneLanding,
  PlaneTakeoff,
  Printer,
  ShieldCheck,
  Star,
  Ticket,
  Utensils,
} from 'lucide-react';

interface TouristJourneyWizardProps {
  onOpenEntity: (entityId: string) => void;
  onOpenSos: () => void;
  onOpenConversationsTab: () => void;
}

const ANGOLA_AIRPORT_OPTIONS = [
  {
    value: 'Aeroporto Internacional Dr. António Agostinho Neto (Icolo e Bengo / Luanda)',
    pt: 'Aeroporto Internacional Dr. António Agostinho Neto (Icolo e Bengo / Luanda)',
    en: 'Dr. António Agostinho Neto International Airport (Icolo e Bengo / Luanda)',
    fr: 'Aéroport International Dr. António Agostinho Neto (Icolo e Bengo / Luanda)',
  },
  {
    value: 'Aeroporto Internacional 4 de Fevereiro (Luanda)',
    pt: 'Aeroporto Internacional 4 de Fevereiro (Luanda)',
    en: '4 de Fevereiro International Airport (Luanda)',
    fr: 'Aéroport International 4 de Fevereiro (Luanda)',
  },
  {
    value: 'Aeroporto da Catumbela (Benguela)',
    pt: 'Aeroporto da Catumbela (Benguela)',
    en: 'Catumbela Airport (Benguela)',
    fr: 'Aéroport de Catumbela (Benguela)',
  },
  {
    value: 'Aeroporto da Mukanka (Lubango / Huíla)',
    pt: 'Aeroporto da Mukanka (Lubango / Huíla)',
    en: 'Mukanka Airport (Lubango / Huíla)',
    fr: 'Aéroport de Mukanka (Lubango / Huíla)',
  },
  {
    value: 'Aeroporto Welwitschia Mirabilis (Moçâmedes / Namibe)',
    pt: 'Aeroporto Welwitschia Mirabilis (Moçâmedes / Namibe)',
    en: 'Welwitschia Mirabilis Airport (Moçâmedes / Namibe)',
    fr: 'Aéroport Welwitschia Mirabilis (Moçâmedes / Namibe)',
  },
  {
    value: 'Aeroporto Maria Mambo Café (Cabinda)',
    pt: 'Aeroporto Maria Mambo Café (Cabinda)',
    en: 'Maria Mambo Café Airport (Cabinda)',
    fr: 'Aéroport Maria Mambo Café (Cabinda)',
  },
];

const ANGOLA_AIRPORTS = ANGOLA_AIRPORT_OPTIONS.map((a) => a.value);

export const TouristJourneyWizard: React.FC<TouristJourneyWizardProps> = ({
  onOpenEntity,
  onOpenSos,
  onOpenConversationsTab,
}) => {
  const { t, language } = useTranslation();
  const numberLocale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';
  const {
    touristProfile,
    journeyPlan,
    bookings,
    conversations,
    reviews,
    saveJourneyPlan,
  } = useTouristAuth();
  const { publicMapEntities } = useGps();

  const todayIso = new Date().toISOString().split('T')[0];

  const [step, setStep] = useState<number>(1);
  const [arrivalDate, setArrivalDate] = useState(journeyPlan?.arrivalDate || todayIso);
  const [airport, setAirport] = useState(journeyPlan?.airport || ANGOLA_AIRPORTS[0]);
  const [arrivalTime, setArrivalTime] = useState(journeyPlan?.arrivalTime || '10:30');
  const [destinationProvinceId, setDestinationProvinceId] = useState(
    journeyPlan?.destinationProvinceId || 'benguela'
  );
  const [selectedTransportId, setSelectedTransportId] = useState(
    journeyPlan?.selectedTransportId || ''
  );
  const [selectedTransportName, setSelectedTransportName] = useState(
    journeyPlan?.selectedTransportName || ''
  );

  const [checkInDate, setCheckInDate] = useState(journeyPlan?.checkInDate || todayIso);
  const [checkOutDate, setCheckOutDate] = useState(journeyPlan?.checkOutDate || todayIso);
  const [selectedStayId, setSelectedStayId] = useState(journeyPlan?.selectedStayId || '');
  const [selectedStayName, setSelectedStayName] = useState(journeyPlan?.selectedStayName || '');

  const [interests, setInterests] = useState<TouristInterestSlug[]>(
    journeyPlan?.interests || ['praia', 'gastronomia']
  );
  const [suggestedItineraryAccepted, setSuggestedItineraryAccepted] = useState<boolean>(
    Boolean(journeyPlan?.suggestedItineraryAccepted)
  );
  const [customActivities, setCustomActivities] = useState<string[]>(
    journeyPlan?.customActivities || []
  );

  const [returnDate, setReturnDate] = useState(journeyPlan?.returnDate || todayIso);
  const [selectedReturnTransportId, setSelectedReturnTransportId] = useState(
    journeyPlan?.selectedReturnTransportId || ''
  );
  const [selectedReturnTransportName, setSelectedReturnTransportName] = useState(
    journeyPlan?.selectedReturnTransportName || ''
  );
  const [wantsAirportGuide, setWantsAirportGuide] = useState<boolean>(
    Boolean(journeyPlan?.wantsAirportGuide)
  );
  const [selectedAirportGuideId, setSelectedAirportGuideId] = useState(
    journeyPlan?.selectedAirportGuideId || ''
  );
  const [selectedAirportGuideName, setSelectedAirportGuideName] = useState(
    journeyPlan?.selectedAirportGuideName || ''
  );

  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Step 7 review state (completed unreviewed bookings only)
  const completedBookings = bookings.filter(
    (b) => b.status === 'completed' && !reviews.some((r) => r.bookingId === b.id)
  );

  if (!touristProfile) return null;

  const rawDestinationProvince =
    ANGOLA_PROVINCES.find((p) => p.id === destinationProvinceId) || ANGOLA_PROVINCES[0];
  const destinationProvince = getLocalizedProvince(rawDestinationProvince, language);

  const interestLabelMap: Record<TouristInterestSlug, string> = {
    praia: t.touristArea.interestBeach,
    cultura: t.touristArea.interestCulture,
    gastronomia: t.touristArea.interestFood,
    natureza: t.touristArea.interestNature,
  };

  const formatGuideLang = (raw: string): string => {
    const key = raw.trim().toLowerCase();
    if (key === 'português' || key === 'portugues' || key === 'portuguese' || key === 'portugais') {
      return t.ext.touristArea.langPt;
    }
    if (key === 'inglês' || key === 'ingles' || key === 'english' || key === 'anglais') {
      return t.ext.touristArea.langEn;
    }
    if (key === 'francês' || key === 'frances' || key === 'french' || key === 'français' || key === 'francais') {
      return t.ext.touristArea.langFr;
    }
    return raw;
  };

  const formatAirportDisplay = (value: string): string => {
    const match = ANGOLA_AIRPORT_OPTIONS.find((a) => a.value === value);
    return match ? match[language] : value;
  };

  const formatHighlightDisplay = (rawHighlight: string): string => {
    const idx = rawDestinationProvince.highlights.indexOf(rawHighlight);
    return idx >= 0 && destinationProvince.highlights[idx]
      ? destinationProvince.highlights[idx]
      : rawHighlight;
  };

  // Real entity matches strictly from Firestore-backed registered platform data
  const liveBackedEntities = publicMapEntities.filter(
    (e) => e.isFirestoreBacked && e.isActive
  );

  const resolveProvinceDisplayName = (provId: string) => {
    const found = ANGOLA_PROVINCES.find((p) => p.id === provId);
    return found ? getLocalizedProvince(found, language).name : provId;
  };

  const provinceTransports = liveBackedEntities
    .filter(
      (e) =>
        e.category === 'transportes_experiencias' &&
        e.transportServiceType !== 'combustivel' &&
        (e.primaryProvinceId === destinationProvinceId ||
          e.otherProvinces.some((p) => p.toLowerCase() === destinationProvince.name.toLowerCase()))
    )
    .map((e) => ({
      ...e,
      primaryProvinceName: resolveProvinceDisplayName(e.primaryProvinceId),
    }));

  const provinceStays = liveBackedEntities
    .filter(
      (e) =>
        (e.category === 'hoteis' || e.category === 'alojamentos') &&
        e.primaryProvinceId === destinationProvinceId
    )
    .map((e) => ({
      ...e,
      coverPhotoUrl: e.entrancePhotoUrl || destinationProvince.imageUrl,
      basePriceUnit: {
        pt: 'por noite',
        en: 'per night',
        fr: 'par nuit',
      },
    }));

  const availableStaysForDate = provinceStays;

  const provinceGuides = liveBackedEntities
    .filter(
      (e) =>
        e.category === 'guias' &&
        (e.primaryProvinceId === destinationProvinceId ||
          e.otherProvinces.some((p) => p.toLowerCase() === destinationProvince.name.toLowerCase()))
    )
    .map((e) => ({
      ...e,
      guideDetails: {
        languages: e.guideLanguages || [],
      },
    }));

  const provinceRestaurants = liveBackedEntities.filter(
    (e) => e.category === 'restaurantes' && e.primaryProvinceId === destinationProvinceId
  );

  const stepLabels = [
    { id: 1, title: t.touristArea.step1Title, icon: PlaneLanding },
    { id: 2, title: t.touristArea.step2Title, icon: Building2 },
    { id: 3, title: t.touristArea.step3Title, icon: Compass },
    { id: 4, title: t.touristArea.step4Title, icon: PlaneTakeoff },
    { id: 5, title: t.touristArea.step5Title, icon: Ticket },
    { id: 6, title: t.touristArea.step6Title, icon: MapPin },
    { id: 7, title: t.touristArea.step7Title, icon: Star },
  ];

  const handleSaveJourney = async () => {
    setSaving(true);
    try {
      await saveJourneyPlan({
        arrivalDate,
        airport,
        arrivalTime,
        destinationProvinceId,
        selectedTransportId,
        selectedTransportName,
        checkInDate,
        checkOutDate,
        selectedStayId,
        selectedStayName,
        interests,
        suggestedItineraryAccepted,
        customActivities,
        returnDate,
        selectedReturnTransportId,
        selectedReturnTransportName,
        wantsAirportGuide,
        selectedAirportGuideId,
        selectedAirportGuideName,
      });
      setSavedMsg(t.touristArea.journeySavedMsg);
      setTimeout(() => setSavedMsg(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const toggleInterest = (slug: TouristInterestSlug) => {
    setInterests((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const toggleActivity = (label: string) => {
    setCustomActivities((prev) =>
      prev.includes(label) ? prev.filter((a) => a !== label) : [...prev, label].slice(0, 10)
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Save Button */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#0B2545]">{t.touristArea.journeyHeaderTitle}</h2>
          <p className="text-xs text-slate-600 mt-1">{t.touristArea.journeyHeaderSubtitle}</p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveJourney}
          className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {t.touristArea.saveJourneyBtn}
        </button>
      </div>

      {savedMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* 7-Step Horizontal Step Selector */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200 overflow-x-auto">
        <div className="flex gap-1.5 min-w-max">
          {stepLabels.map((item) => {
            const Icon = item.icon;
            const active = step === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStep(item.id)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B2545]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================
          PASSO 1: CHEGUEI
      ========================================= */}
      {step === 1 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-6">
          <h3 className="text-lg font-extrabold text-[#0B2545]">{t.touristArea.step1Title}</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                {t.touristArea.arrivalDateLabel}
              </label>
              <input
                type="date"
                value={arrivalDate}
                onChange={(e) => {
                  setArrivalDate(e.target.value);
                  setCheckInDate(e.target.value);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1.5">
                {t.touristArea.airportLabel}
              </label>
              <select
                value={airport}
                onChange={(e) => setAirport(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
              >
                {ANGOLA_AIRPORT_OPTIONS.map((ap) => (
                  <option key={ap.value} value={ap.value}>
                    {ap[language]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                {t.touristArea.arrivalTimeLabel}
              </label>
              <input
                type="time"
                value={arrivalTime}
                onChange={(e) => setArrivalTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1.5">
                {t.touristArea.destinationProvLabel}
              </label>
              <select
                value={destinationProvinceId}
                onChange={(e) => setDestinationProvinceId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
              >
                {ANGOLA_PROVINCES.map((prov) => (
                  <option key={prov.id} value={prov.id}>
                    {prov.name} ({prov.capital})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="text-sm font-bold text-[#0B2545] flex items-center gap-2">
              <Car className="w-4 h-4 text-[#EA580C]" />
              <span>
                {t.touristArea.suggestedTransportLabel} ({destinationProvince.name})
              </span>
            </h4>

            {provinceTransports.length === 0 ? (
              <p className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                {t.touristArea.noTransportInProvNotice}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {provinceTransports.map((tr) => {
                  const chosen = selectedTransportId === tr.id;
                  return (
                    <div
                      key={tr.id}
                      className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
                        chosen ? 'border-[#EA580C] bg-orange-50/40' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <h5 className="text-sm font-bold text-[#0B2545] truncate">{tr.name}</h5>
                        <p className="text-xs text-slate-500 truncate">
                          {tr.primaryProvinceName} · {tr.basePriceAoa.toLocaleString(numberLocale)} Kz
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTransportId(tr.id);
                          setSelectedTransportName(tr.name);
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                          chosen
                            ? 'bg-[#EA580C] text-white'
                            : 'bg-[#0B2545] hover:bg-[#133E87] text-white'
                        }`}
                      >
                        {chosen ? t.touristArea.selectedLabel : t.touristArea.selectTransportBtn}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================
          PASSO 2: ONDE FICO
      ========================================= */}
      {step === 2 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-6">
          <h3 className="text-lg font-extrabold text-[#0B2545]">{t.touristArea.step2Title}</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                {t.touristArea.checkInLabel}
              </label>
              <input
                type="date"
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                {t.touristArea.checkOutLabel}
              </label>
              <input
                type="date"
                value={checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                {t.touristArea.destinationProvLabel}
              </label>
              <select
                value={destinationProvinceId}
                onChange={(e) => setDestinationProvinceId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
              >
                {ANGOLA_PROVINCES.map((prov) => (
                  <option key={prov.id} value={prov.id}>
                    {prov.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h4 className="text-sm font-bold text-[#0B2545] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#EA580C]" />
              <span>
                {t.touristArea.availableStaysTitle} ({destinationProvince.name})
              </span>
            </h4>

            {availableStaysForDate.length === 0 ? (
              <p className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                {t.touristArea.noAvailableStayNotice}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {availableStaysForDate.map((stay) => {
                  const chosen = selectedStayId === stay.id;
                  return (
                    <div
                      key={stay.id}
                      className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
                        chosen ? 'border-[#EA580C] bg-orange-50/40' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={stay.coverPhotoUrl}
                          alt={stay.name}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-100"
                        />
                        <div className="min-w-0">
                          <h5 className="text-sm font-bold text-[#0B2545] truncate">{stay.name}</h5>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {stay.municipality} · {stay.basePriceAoa.toLocaleString(numberLocale)} Kz{' '}
                            {stay.basePriceUnit[language]}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStayId(stay.id);
                          setSelectedStayName(stay.name);
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                          chosen
                            ? 'bg-[#EA580C] text-white'
                            : 'bg-[#0B2545] hover:bg-[#133E87] text-white'
                        }`}
                      >
                        {chosen ? t.touristArea.selectedLabel : t.touristArea.selectStayBtn}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================
          PASSO 3: O QUE FAÇO
      ========================================= */}
      {step === 3 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-6">
          <h3 className="text-lg font-extrabold text-[#0B2545]">{t.touristArea.step3Title}</h3>

          <div>
            <p className="text-xs font-bold text-slate-700 mb-2.5">{t.touristArea.interestsLabel}</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { slug: 'praia', label: t.touristArea.interestBeach },
                  { slug: 'cultura', label: t.touristArea.interestCulture },
                  { slug: 'gastronomia', label: t.touristArea.interestFood },
                  { slug: 'natureza', label: t.touristArea.interestNature },
                ] as { slug: TouristInterestSlug; label: string }[]
              ).map((item) => {
                const active = interests.includes(item.slug);
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => toggleInterest(item.slug)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B2545] text-white border-[#0B2545]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Suggested Itinerary from Destination Province */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-sm font-extrabold text-[#0B2545]">
                {t.touristArea.suggestedItineraryTitle}: {destinationProvince.name}
              </h4>
              <button
                type="button"
                onClick={() => setSuggestedItineraryAccepted(!suggestedItineraryAccepted)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  suggestedItineraryAccepted
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#EA580C] hover:bg-[#F97316] text-white'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {suggestedItineraryAccepted
                    ? t.touristArea.itineraryAcceptedBadge
                    : t.touristArea.acceptItineraryBtn}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1">
                <span className="font-bold text-[#EA580C]">{t.provinces.morningLabel}</span>
                <p className="font-bold text-[#0B2545]">
                  {destinationProvince.suggestedItinerary.morning.title}
                </p>
                <p className="text-slate-600">
                  {destinationProvince.suggestedItinerary.morning.description}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1">
                <span className="font-bold text-[#EA580C]">{t.provinces.afternoonLabel}</span>
                <p className="font-bold text-[#0B2545]">
                  {destinationProvince.suggestedItinerary.afternoon.title}
                </p>
                <p className="text-slate-600">
                  {destinationProvince.suggestedItinerary.afternoon.description}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1">
                <span className="font-bold text-[#EA580C]">{t.provinces.eveningLabel}</span>
                <p className="font-bold text-[#0B2545]">
                  {destinationProvince.suggestedItinerary.evening.title}
                </p>
                <p className="text-slate-600">
                  {destinationProvince.suggestedItinerary.evening.description}
                </p>
              </div>
            </div>
          </div>

          {/* Swap / Select Real Highlights & Entities */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-700">{t.touristArea.swapActivitiesLabel}</p>
            <div className="flex flex-wrap gap-2">
              {rawDestinationProvince.highlights.map((rawHl, idx) => {
                const selected = customActivities.includes(rawHl);
                const displayHl = destinationProvince.highlights[idx] || rawHl;
                return (
                  <button
                    key={rawHl}
                    type="button"
                    onClick={() => toggleActivity(rawHl)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                      selected
                        ? 'bg-orange-50 border-[#EA580C] text-[#0B2545]'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {displayHl}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =========================================
          PASSO 4: COMO VOLTO
      ========================================= */}
      {step === 4 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-6">
          <h3 className="text-lg font-extrabold text-[#0B2545]">{t.touristArea.step4Title}</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                {t.touristArea.returnDateLabel}
              </label>
              <input
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="flex items-end">
              <label className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wantsAirportGuide}
                  onChange={(e) => setWantsAirportGuide(e.target.checked)}
                />
                <span className="font-bold text-[#0B2545]">
                  {t.touristArea.wantsAirportGuideLabel}
                </span>
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-[#0B2545]">
              {t.touristArea.returnTransportLabel}
            </h4>
            {provinceTransports.length === 0 ? (
              <p className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                {t.touristArea.noTransportInProvNotice}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {provinceTransports.map((tr) => {
                  const chosen = selectedReturnTransportId === tr.id;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => {
                        setSelectedReturnTransportId(tr.id);
                        setSelectedReturnTransportName(tr.name);
                      }}
                      className={`p-4 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer ${
                        chosen ? 'border-[#EA580C] bg-orange-50/40' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="text-xs">
                        <span className="font-bold text-[#0B2545] block">{tr.name}</span>
                        <span className="text-slate-500 tabular-nums">
                          {tr.basePriceAoa.toLocaleString(numberLocale)} Kz
                        </span>
                      </div>
                      <span className="text-xs font-bold text-[#EA580C]">
                        {chosen ? t.touristArea.selectedLabel : t.touristArea.selectTransportBtn}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {wantsAirportGuide && (
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <h4 className="text-sm font-bold text-[#0B2545]">{t.touristArea.selectGuideLabel}</h4>
              {provinceGuides.length === 0 ? (
                <p className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                  {t.provinces.gpsMapEmptyNotice}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {provinceGuides.map((g) => {
                    const chosen = selectedAirportGuideId === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setSelectedAirportGuideId(g.id);
                          setSelectedAirportGuideName(g.name);
                        }}
                        className={`p-4 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer ${
                          chosen ? 'border-[#EA580C] bg-orange-50/40' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="text-xs">
                          <span className="font-bold text-[#0B2545] block">{g.name}</span>
                          <span className="text-slate-500">
                            {g.guideDetails?.languages.map(formatGuideLang).join(', ')}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-[#EA580C]">
                          {chosen ? t.touristArea.selectedLabel : t.provinces.cardGuide.requestGuideBtn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =========================================
          PASSO 5: O MEU RESUMO (BILHETE CONSOLIDADO)
      ========================================= */}
      {step === 5 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="bg-[#0B2545] text-white p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-orange-300 flex items-center gap-1.5">
                <Ticket className="w-4 h-4" />
                <span>NHIMY TURISMO · {destinationProvince.name}</span>
              </span>
              <h3 className="text-xl font-black mt-1">{t.touristArea.ticketTitle}</h3>
              <p className="text-xs text-slate-300 mt-0.5">{t.touristArea.ticketSubtitle}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenSos}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <LifeBuoy className="w-4 h-4" />
                <span>{t.touristArea.ticketSosBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.print();
                  } catch {
                    // Safe fallback inside restricted sandboxes
                  }
                }}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{t.touristArea.printTicketBtn}</span>
              </button>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="font-bold text-slate-500 block">
                {t.touristArea.ticketPassengerLabel}
              </span>
              <p className="text-sm font-extrabold text-[#0B2545]">{touristProfile.fullName}</p>
              <p className="text-slate-600">
                {touristProfile.country} · {touristProfile.preferredLanguage.toUpperCase()}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="font-bold text-slate-500 block">
                {t.touristArea.ticketArrivalLabel}
              </span>
              <p className="text-sm font-bold text-[#0B2545] tabular-nums">
                {arrivalDate} · {arrivalTime}
              </p>
              <p className="text-slate-600">{formatAirportDisplay(airport)}</p>
              <p className="font-semibold text-[#EA580C]">
                {selectedTransportName || '—'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="font-bold text-slate-500 block">
                {t.touristArea.ticketStayLabel}
              </span>
              <p className="text-sm font-bold text-[#0B2545]">
                {selectedStayName || '—'}
              </p>
              <p className="text-slate-600 tabular-nums">
                {checkInDate} → {checkOutDate}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="font-bold text-slate-500 block">
                {t.touristArea.ticketReturnLabel}
              </span>
              <p className="text-sm font-bold text-[#0B2545] tabular-nums">
                {returnDate} · {selectedReturnTransportName || '—'}
              </p>
              <p className="text-slate-600">
                {wantsAirportGuide
                  ? selectedAirportGuideName || t.touristArea.wantsAirportGuideLabel
                  : '—'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 md:col-span-2">
              <span className="font-bold text-slate-500 block">
                {t.touristArea.ticketActivitiesLabel}
              </span>
              <p className="font-semibold text-[#0B2545]">
                {interests.map((slug) => interestLabelMap[slug] || slug).join(' · ') || '—'}
              </p>
              <p className="text-slate-600">
                {suggestedItineraryAccepted
                  ? `${t.touristArea.itineraryAcceptedBadge}: ${destinationProvince.suggestedItinerary.morning.title} / ${destinationProvince.suggestedItinerary.afternoon.title}`
                  : customActivities.map(formatHighlightDisplay).join(' · ') || '—'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="font-bold text-slate-500 flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>{t.categories.restaurantes} ({destinationProvince.name})</span>
              </span>
              {provinceRestaurants.length === 0 ? (
                <p className="text-slate-500">0</p>
              ) : (
                provinceRestaurants.map((rest) => (
                  <button
                    key={rest.id}
                    type="button"
                    onClick={() => onOpenEntity(rest.id)}
                    className="block font-bold text-[#0B2545] hover:text-[#EA580C] cursor-pointer"
                  >
                    {rest.name}
                  </button>
                ))
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="font-bold text-slate-500 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>{t.touristArea.ticketReceiptsLabel}</span>
              </span>
              <p className="font-bold text-[#0B2545] tabular-nums">
                {bookings.filter((b) => Boolean(b.receiptReference || b.receiptUrl)).length}
              </p>
              <span className="font-bold text-slate-500 flex items-center gap-1.5 pt-1">
                <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>
                  {t.touristArea.ticketGpsLabel}:{' '}
                  {touristProfile.gpsSharingEnabled
                    ? t.touristArea.gpsOnLabel
                    : t.touristArea.gpsOffLabel}
                </span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* =========================================
          PASSO 6: DURANTE A VIAGEM (ESTRUTURA GPS & CHAT)
      ========================================= */}
      {step === 6 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
          <h3 className="text-lg font-extrabold text-[#0B2545]">{t.touristArea.duringTripTitle}</h3>

          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-[#0B2545] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{t.touristArea.duringTripPhaseNotice}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <span className="font-bold text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#EA580C]" />
                <span>{t.touristArea.duringTripGpsState}</span>
              </span>
              <p className="text-sm font-extrabold text-[#0B2545]">
                {touristProfile.gpsSharingEnabled
                  ? t.touristArea.gpsOnLabel
                  : t.touristArea.gpsOffLabel}
              </p>
              {selectedStayId && (
                <button
                  type="button"
                  onClick={() => onOpenEntity(selectedStayId)}
                  className="text-xs font-bold text-[#EA580C] hover:underline cursor-pointer"
                >
                  {selectedStayName}
                </button>
              )}
            </div>

            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <span className="font-bold text-slate-500 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-[#EA580C]" />
                <span>{t.touristArea.duringTripChatNote}</span>
              </span>
              <p className="text-2xl font-black text-[#0B2545] tabular-nums">
                {conversations.length}
              </p>
              <button
                type="button"
                onClick={onOpenConversationsTab}
                className="text-xs font-bold text-[#0B2545] hover:text-[#EA580C] cursor-pointer"
              >
                {t.touristArea.tabConversations}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================
          PASSO 7: DEPOIS DA VIAGEM (AVALIAR SÓ O QUE USOU)
      ========================================= */}
      {step === 7 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
          <div>
            <h3 className="text-lg font-extrabold text-[#0B2545]">{t.touristArea.afterTripTitle}</h3>
            <p className="text-xs text-slate-600 mt-1">{t.touristArea.afterTripDesc}</p>
          </div>

          {completedBookings.length === 0 ? (
            <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-600">
              {t.touristArea.noCompletedBookingsNotice}
            </div>
          ) : (
            <CriteriaReviewComposer
              eligibleBookings={completedBookings}
              onSubmitted={() => setSavedMsg(t.touristArea.profileSavedMsg)}
            />
          )}

          {reviews.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              {reviews.map((rev) => (
                <div key={rev.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-[#0B2545]">{rev.entityName}</strong>
                    <span className="font-bold text-amber-600 tabular-nums">{rev.rating}/5</span>
                  </div>
                  <p className="text-slate-700 mt-1 break-words">
                    <AutoTranslatedText text={rev.comment} showOriginalToggle />
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
