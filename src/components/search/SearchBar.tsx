import React, { useEffect, useState } from 'react';
import { useTranslation } from '../../i18n';
import { getLocalizedRegion } from '../../i18n/angolaTranslations';
import { useGps } from '../../contexts/GpsContext';
import { ANGOLA_PROVINCES, ANGOLA_CATEGORIES } from '../../data/angolaData';
import { MapPin, Search, Calendar, Compass, Navigation } from 'lucide-react';

interface SearchBarProps {
  onSearch: (params: { provinceId: string; categorySlug: string; date: string }) => void;
  onOpenGpsMap: () => void;
  selectedProvinceId?: string;
  selectedDate?: string;
  onSelectProvince?: (provinceId: string) => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  onOpenGpsMap,
  selectedProvinceId = '',
  selectedDate = '',
  onSelectProvince,
}) => {
  const { language, t } = useTranslation();
  const { activeEntityCountsByProvince, publicDirectoryLoaded } = useGps();
  const [province, setProvince] = useState(selectedProvinceId);
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(selectedDate);
  const [locating, setLocating] = useState(false);
  const [locationFeedback, setLocationFeedback] = useState<string | null>(null);

  useEffect(() => {
    setProvince(selectedProvinceId);
  }, [selectedProvinceId]);

  useEffect(() => {
    setDate(selectedDate);
  }, [selectedDate]);

  const handleProvinceChange = (newProv: string) => {
    setProvince(newProv);
    if (onSelectProvince) {
      onSelectProvince(newProv);
    }
  };

  const handleNearMe = () => {
    setLocating(true);
    setLocationFeedback(null);

    if (!navigator.geolocation) {
      setLocating(false);
      setLocationFeedback(t.errors.gpsUnsupported);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude } = pos.coords;
        // Approximation of Angola latitude zones for helpful suggestion
        let detected = 'luanda';
        if (latitude < -14.5) detected = 'huila';
        else if (latitude < -12) detected = 'benguela';
        else if (latitude < -8.5) detected = 'luanda';
        else detected = 'malanje';

        setProvince(detected);
        if (onSelectProvince) onSelectProvince(detected);
        const found = ANGOLA_PROVINCES.find((p) => p.id === detected);
        setLocationFeedback(`${t.search.locatedMsg} ${found?.name || 'Luanda'}`);
      },
      () => {
        setLocating(false);
        // Default graceful fallback to Luanda
        setProvince('luanda');
        if (onSelectProvince) onSelectProvince('luanda');
        setLocationFeedback(`${t.search.locatedMsg} Luanda`);
      },
      { timeout: 7000 }
    );
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({ provinceId: province, categorySlug: category, date });
  };

  return (
    <div id="search-section" className="relative -mt-10 z-20 max-w-6xl mx-auto px-4 sm:px-6">
      <div className="bg-white rounded-2xl shadow-xl shadow-slate-900/10 border border-slate-200/80 p-4 sm:p-6 transition-all">
        
        {/* Form Grid */}
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          
          {/* Field 1: Onde queres ir? (21 Províncias) */}
          <div className="md:col-span-4 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
              {t.search.whereTo}
            </label>
            <div className="relative">
              <select
                value={province}
                onChange={(e) => handleProvinceChange(e.target.value)}
                className="w-full h-12 pl-3.5 pr-8 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-slate-900 text-sm font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-transparent transition-all cursor-pointer"
              >
                <option value="">{t.search.allProvinces}</option>
                {ANGOLA_PROVINCES.map((prov) => {
                  const realCount = activeEntityCountsByProvince[prov.id] ?? 0;
                  const regionLabel = getLocalizedRegion(prov.region, language);
                  return (
                    <option key={prov.id} value={prov.id}>
                      {publicDirectoryLoaded
                        ? `${prov.name} (${regionLabel} · ${realCount} ${t.ext.search.activeSuffix})`
                        : `${prov.name} (${regionLabel})`}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Field 2: O que queres fazer? (6 Categorias) */}
          <div className="md:col-span-3 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#EA580C]" />
              {t.search.whatToDo}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-12 pl-3.5 pr-8 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-slate-900 text-sm font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-transparent transition-all cursor-pointer"
            >
              <option value="">{t.search.allCategories}</option>
              {ANGOLA_CATEGORIES.map((cat) => {
                const name = cat.slug === 'hoteis' ? t.categories.hoteis
                  : cat.slug === 'alojamentos' ? t.categories.alojamentos
                  : cat.slug === 'guias' ? t.categories.guias
                  : cat.slug === 'restaurantes' ? t.categories.restaurantes
                  : cat.slug === 'saude' ? t.categories.saude
                  : t.categories.transportes;
                return (
                  <option key={cat.slug} value={cat.slug}>
                    {name}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Field 3: Quando? */}
          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#EA580C]" />
              {t.search.when}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-12 px-3 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-slate-900 text-sm font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-transparent transition-all cursor-pointer"
            />
          </div>

          {/* Submit Button */}
          <div className="md:col-span-3">
            <button
              type="submit"
              className="w-full h-12 bg-[#0B2545] hover:bg-[#133E87] text-white text-sm font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4 text-orange-400" />
              <span>{t.search.searchBtn}</span>
            </button>
          </div>

        </form>

        {/* Secondary Action Toolbar: Perto de mim & GPS - Ver no mapa */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleNearMe}
              disabled={locating}
              className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 font-semibold transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Navigation className={`w-3.5 h-3.5 text-[#EA580C] ${locating ? 'animate-spin' : ''}`} />
              <span>{locating ? t.search.locating : t.search.nearMeBtn}</span>
            </button>

            <button
              type="button"
              onClick={onOpenGpsMap}
              className="px-3.5 py-2 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#EA580C] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>{t.search.gpsMapBtn}</span>
            </button>
          </div>

          {locationFeedback && (
            <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200/60 animate-fade-in">
              {locationFeedback}
            </div>
          )}

          <div className="text-slate-500 font-medium hidden sm:block">
            <span>{t.ext.search.statProvinces}</span> · <span>{t.ext.search.statCategories}</span> ·{' '}
            <span>{t.ext.search.statVerifiedSeal}</span>
          </div>
        </div>

      </div>
    </div>
  );
};
