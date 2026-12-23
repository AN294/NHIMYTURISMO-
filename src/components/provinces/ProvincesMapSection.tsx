import React, { useEffect, useState } from 'react';
import { useTranslation } from '../../i18n';
import { getLocalizedProvince, getLocalizedRegion } from '../../i18n/angolaTranslations';
import { useGps } from '../../contexts/GpsContext';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { ProvinceItem } from '../../types';
import { ArrowRight, Compass, MapPin, ShieldAlert, Sparkles } from 'lucide-react';

interface ProvincesMapSectionProps {
  onSelectProvince?: (provinceId: string) => void;
  onExploreProvince: (provinceId: string) => void;
  selectedProvinceId?: string;
}

export const ProvincesMapSection: React.FC<ProvincesMapSectionProps> = ({
  onSelectProvince,
  onExploreProvince,
  selectedProvinceId = 'namibe',
}) => {
  const { language, t } = useTranslation();
  const {
    activeEntityCountsByProvince,
    verifiedEntityCountsByProvince,
    publicDirectoryLoaded,
  } = useGps();
  const [activeRegion, setActiveRegion] = useState<string>('Todas');
  const [selectedId, setSelectedId] = useState<string>(selectedProvinceId || 'namibe');

  useEffect(() => {
    if (selectedProvinceId) {
      setSelectedId(selectedProvinceId);
    }
  }, [selectedProvinceId]);

  const regions: { key: string; label: string }[] = [
    { key: 'Todas', label: t.ext.provinces.allRegionsFilter },
    { key: 'Norte', label: t.ext.provinces.regionNorth },
    { key: 'Centro', label: t.ext.provinces.regionCenter },
    { key: 'Sul', label: t.ext.provinces.regionSouth },
    { key: 'Leste', label: t.ext.provinces.regionEast },
  ];

  const filteredProvinces =
    activeRegion === 'Todas'
      ? ANGOLA_PROVINCES
      : ANGOLA_PROVINCES.filter((p) => p.region === activeRegion);

  const rawProvince: ProvinceItem =
    ANGOLA_PROVINCES.find((p) => p.id === selectedId) || ANGOLA_PROVINCES[0];
  const currentProvince = getLocalizedProvince(rawProvince, language);
  const currentVerifiedCount = verifiedEntityCountsByProvince[currentProvince.id] ?? 0;

  const handleProvinceClick = (prov: ProvinceItem) => {
    setSelectedId(prov.id);
    onSelectProvince?.(prov.id);
  };

  return (
    <section id="provinces-section" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#EA580C] bg-orange-100/70 px-3 py-1 rounded-full">
              {t.provinces.badge}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B2545] tracking-tight mt-3 mb-2">
              {t.provinces.title}
            </h2>
            <p className="text-slate-600 max-w-2xl text-base sm:text-lg">
              {t.provinces.subtitle}
            </p>
          </div>

          {/* Region Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl border border-slate-200 shrink-0">
            {regions.map((reg) => (
              <button
                key={reg.key}
                type="button"
                onClick={() => setActiveRegion(reg.key)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeRegion === reg.key
                    ? 'bg-white text-[#0B2545] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {reg.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2-Column Layout: 21 Provinces Grid + Detail Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Interactive 21 Provinces Grid */}
          <div className="lg:col-span-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {filteredProvinces.map((prov) => {
                const isSelected = prov.id === selectedId;
                const activeCount = activeEntityCountsByProvince[prov.id] ?? 0;
                return (
                  <button
                    key={prov.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleProvinceClick(prov)}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer relative overflow-hidden group ${
                      isSelected
                        ? 'bg-gradient-to-br from-[#0B2545] to-[#133E87] border-[#0B2545] text-white shadow-md'
                        : 'bg-white hover:bg-slate-50 border-slate-200/80 text-slate-900 hover:border-orange-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`text-[11px] font-extrabold uppercase tracking-wider ${
                          isSelected ? 'text-orange-300' : 'text-slate-400 group-hover:text-[#EA580C]'
                        }`}
                      >
                        {getLocalizedRegion(prov.region, language)}
                      </span>
                      <MapPin
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-orange-400' : 'text-slate-400 group-hover:text-[#EA580C]'
                        }`}
                      />
                    </div>

                    <h3
                      className={`text-base font-bold tracking-tight mb-2 ${
                        isSelected ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {prov.name}
                    </h3>

                    {/* Real Active Entity Count from /publicEntities */}
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center justify-center min-w-[82px] text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : publicDirectoryLoaded && activeCount > 0
                              ? 'bg-orange-100 text-[#EA580C]'
                              : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {publicDirectoryLoaded
                          ? `${activeCount} ${t.provinces.entitiesLabel}`
                          : '—'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            
            <p className="mt-4 text-xs text-slate-500 italic">
              {t.ext.provinces.legalDivisionNote}
            </p>
          </div>

          {/* Right Column: Selected Province Detailed Spotlight */}
          <div className="lg:col-span-4 bg-slate-50 rounded-2xl p-6 border border-slate-200/80 lg:sticky lg:top-28">
            <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-200">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-[#EA580C] uppercase tracking-wider">
                  {t.provinces.selectedProvince}
                </span>
                <h3 className="text-2xl font-black text-[#0B2545] truncate">
                  {currentProvince.name}
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#0B2545] text-white text-xs font-bold shrink-0">
                {getLocalizedRegion(currentProvince.region, language)}
              </span>
            </div>

            <div className="mb-4 rounded-xl overflow-hidden aspect-16/9 w-full bg-[#0B2545] border border-slate-200/80">
              {currentProvince.imageUrl ? (
                <img
                  src={currentProvince.imageUrl}
                  alt={currentProvince.name}
                  width={1280}
                  height={720}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#0B2545] to-[#133E87] flex flex-col items-center justify-center text-white/90 px-4 text-center">
                  <MapPin className="w-7 h-7 text-orange-400 mb-2" />
                  <span className="text-base font-extrabold tracking-tight">
                    {currentProvince.name}
                  </span>
                  <span className="text-xs text-slate-300 mt-0.5">
                    {currentProvince.capital}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase">
                  {t.provinces.capital}
                </span>
                <p className="text-sm font-semibold text-slate-900">
                  {currentProvince.capital}
                </p>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-500 uppercase">
                  {t.ext.provinces.aboutProvinceTitle}
                </span>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  {currentProvince.descriptionKey}
                </p>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-500 uppercase">
                  {t.ext.provinces.highlightsTitle}
                </span>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {currentProvince.highlights.map((h, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3 text-[#EA580C] shrink-0" />
                      <span>{h}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Inspection Status Card */}
            <div className="p-4 rounded-xl bg-orange-50/70 border border-orange-200 text-xs">
              <div className="flex items-center gap-2 text-[#EA580C] font-bold mb-1">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{t.provinces.status}</span>
              </div>
              <p className="text-slate-700 leading-relaxed">
                {t.provinces.inspectionsRunning}
              </p>
              <div className="mt-3 pt-2 border-t border-orange-200/60 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                <span>{t.ext.provinces.verifiedOperatorsLabel}</span>
                <span className="tabular-nums font-bold text-[#EA580C]">
                  {publicDirectoryLoaded
                    ? `${currentVerifiedCount} ${t.ext.provinces.verifiedCountSuffix}`
                    : '—'}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => onExploreProvince(currentProvince.id)}
                className="w-full py-3 px-4 text-center text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:from-[#C2410C] hover:to-[#EA580C] rounded-xl shadow-md transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <span>
                  {t.ext.provinces.exploreProvinceBtn} {currentProvince.name}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('search-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full py-2.5 text-center text-xs font-bold text-[#0B2545] bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Compass className="w-4 h-4 text-[#EA580C] shrink-0" />
                <span>{t.ext.provinces.exploreInSearchBtn}: {currentProvince.name}</span>
              </button>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
