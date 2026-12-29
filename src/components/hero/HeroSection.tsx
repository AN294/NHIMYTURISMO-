import React, { useState, useEffect } from 'react';
import { useTranslation } from '../../i18n';
import { MapPin, ArrowRight } from 'lucide-react';

interface HeroSectionProps {
  onExploreClick: () => void;
}

const DESTINATIONS = [
  {
    id: 'mussulo',
    titleKey: 'viewMussulo' as const,
    pillKey: 'pillMussulo' as const,
    location: 'Luanda, Angola',
    imageUrl: '/images/mussulo_angola_beach_1794500691837.jpg',
    tagKey: 'tagBeachCoast' as const,
  },
  {
    id: 'kalandula',
    titleKey: 'viewKalandula' as const,
    pillKey: 'pillKalandula' as const,
    location: 'Malanje, Angola',
    imageUrl: '/images/kalandula_angola_waterfalls_1794500692828.jpg',
    tagKey: 'tagNatureWaterfalls' as const,
  },
  {
    id: 'serra-leba',
    titleKey: 'viewSerraLeba' as const,
    pillKey: 'pillSerraLeba' as const,
    location: 'Namibe, Angola',
    imageUrl: '/images/serra_da_leba_angola_1794500693350.jpg',
    tagKey: 'tagMountainsViewpoints' as const,
  },
  {
    id: 'tundavala',
    titleKey: 'viewTundavala' as const,
    pillKey: 'pillTundavala' as const,
    location: 'Huíla, Angola',
    imageUrl: '/images/fenda_tundavala_huila_1795184521790.jpg',
    tagKey: 'tagMountainsViewpoints' as const,
  },
  {
    id: 'deserto-namibe',
    titleKey: 'viewDesertoNamibe' as const,
    pillKey: 'pillDesertoNamibe' as const,
    location: 'Namibe, Angola',
    imageUrl: '/images/namibe_angola_desert_coast_1794501542090.jpg',
    tagKey: 'tagDesertCoast' as const,
  },
  {
    id: 'baia-azul',
    titleKey: 'viewBaiaAzul' as const,
    pillKey: 'pillBaiaAzul' as const,
    location: 'Benguela, Angola',
    imageUrl: '/images/baia_azul_benguela_1795184522468.jpg',
    tagKey: 'tagBeachCoast' as const,
  },
  {
    id: 'mbanza-kongo',
    titleKey: 'viewMbanzaKongo' as const,
    pillKey: 'pillMbanzaKongo' as const,
    location: 'Zaire, Angola',
    imageUrl: '/images/mbanza_kongo_unesco_1795184520054.jpg',
    tagKey: 'tagWorldHeritage' as const,
  },
];

export const HeroSection: React.FC<HeroSectionProps> = ({ onExploreClick }) => {
  const { t } = useTranslation();
  const [activeIndex, setActiveIndex] = useState(0);

  // Auto rotate destinations every 8 seconds for a lively portal experience
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % DESTINATIONS.length);
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  const activeDestination = DESTINATIONS[activeIndex];

  return (
    <section className="relative bg-[#0B2545] min-h-[640px] h-[90vh] max-h-[960px] lg:h-[92vh] flex items-center justify-center pt-24 pb-16 overflow-hidden">
      {/* Background imagery with smooth crossfade */}
      <div className="absolute inset-0 z-0">
        {DESTINATIONS.map((dest, idx) => (
          <div
            key={dest.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              idx === activeIndex ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
            }`}
          >
            <img
              src={dest.imageUrl}
              alt={`${t.hero[dest.titleKey]} - ${dest.location}`}
              width={1920}
              height={1080}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={idx === 0 ? 'high' : 'low'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            {/* Scrim and brand color gradients for high contrast and readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B2545] via-[#0B2545]/60 to-[#0B2545]/40" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B2545]/80 via-transparent to-[#0B2545]/40" />
          </div>
        ))}
      </div>

      {/* Hero Content Box */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center sm:text-left w-full mt-4">
        <div className="max-w-3xl">
          
          {/* Editorial location & landmark kicker */}
          <div className="inline-flex flex-wrap items-center justify-center sm:justify-start gap-2 min-h-[28px] text-xs font-semibold tracking-wide mb-5">
            <MapPin className="w-3.5 h-3.5 text-orange-400 shrink-0" />
            <span className="text-white uppercase tracking-[0.12em]">
              {t.hero[activeDestination.titleKey]}
            </span>
            <span className="text-white/40" aria-hidden="true">/</span>
            <span className="text-orange-200 font-medium">
              {t.ext.hero[activeDestination.tagKey]}
            </span>
          </div>

          {/* Main Slogan (Title) */}
          <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold text-white tracking-[-0.025em] leading-[1.06] mb-6 text-balance">
            {t.hero.slogan}
          </h1>

          {/* Secondary Positioning Text */}
          <p className="text-lg sm:text-xl text-slate-100/95 font-normal leading-relaxed max-w-2xl mb-9 text-balance">
            {t.hero.subtext}
          </p>

          {/* Call to action & destination switchers */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-4">
            <button
              onClick={onExploreClick}
              className="px-7 py-3.5 bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white text-sm sm:text-base font-bold rounded-xl shadow-xl shadow-orange-950/30 hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow] flex items-center justify-center gap-2 cursor-pointer shrink-0 w-fit mx-auto sm:mx-0 whitespace-nowrap"
            >
              <span>{t.hero.searchTab}</span>
              <ArrowRight className="w-4.5 h-4.5 shrink-0" />
            </button>

            {/* Destination Selector Tabs */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1 p-1 bg-[#0B2545]/55 backdrop-blur-md rounded-xl border border-white/15">
              {DESTINATIONS.map((dest, idx) => (
                <button
                  key={dest.id}
                  type="button"
                  aria-pressed={idx === activeIndex}
                  onClick={() => setActiveIndex(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    idx === activeIndex
                      ? 'bg-white text-[#0B2545] font-bold shadow-sm'
                      : 'text-white/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {t.ext.hero[dest.pillKey]}
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* Decorative Wave Divider at the bottom for seamless transition to search */}
      <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-slate-50 to-transparent pointer-events-none" />
    </section>
  );
};
