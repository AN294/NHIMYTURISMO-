import React from 'react';
import { useTranslation } from '../../i18n';
import { ANGOLA_CATEGORIES } from '../../data/angolaData';
import { CategorySlug } from '../../types';
import { Hotel, Home, Compass, Utensils, Car, ArrowRight, HeartPulse } from 'lucide-react';

interface CategoriesSectionProps {
  onSelectCategory: (categorySlug: CategorySlug) => void;
}

export const CategoriesSection: React.FC<CategoriesSectionProps> = ({ onSelectCategory }) => {
  const { t } = useTranslation();

  const getIcon = (slug: CategorySlug) => {
    switch (slug) {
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

  const getCategoryDetails = (slug: CategorySlug) => {
    switch (slug) {
      case 'hoteis':
        return {
          title: t.categories.hoteis,
          desc: t.categories.hoteisDesc,
          gradient: 'from-blue-600 to-indigo-700',
        };
      case 'alojamentos':
        return {
          title: t.categories.alojamentos,
          desc: t.categories.alojamentosDesc,
          gradient: 'from-teal-600 to-emerald-700',
        };
      case 'guias':
        return {
          title: t.categories.guias,
          desc: t.categories.guiasDesc,
          gradient: 'from-amber-600 to-orange-600',
        };
      case 'restaurantes':
        return {
          title: t.categories.restaurantes,
          desc: t.categories.restaurantesDesc,
          gradient: 'from-rose-600 to-red-700',
        };
      case 'transportes_experiencias':
        return {
          title: t.categories.transportes,
          desc: t.categories.transportesDesc,
          gradient: 'from-blue-800 to-slate-900',
        };
      case 'saude':
        return {
          title: t.categories.saude,
          desc: t.categories.saudeDesc,
          gradient: 'from-emerald-600 to-teal-700',
        };
    }
  };

  return (
    <section id="categories-section" className="py-20 bg-slate-50 border-t border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#EA580C] bg-orange-100/70 px-3 py-1 rounded-full">
            {t.categories.badge}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B2545] tracking-tight mt-3 mb-4">
            {t.categories.title}
          </h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed text-balance">
            {t.categories.subtitle}
          </p>
        </div>

        {/* 6 Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ANGOLA_CATEGORIES.map((cat) => {
            const Icon = getIcon(cat.slug);
            const details = getCategoryDetails(cat.slug);

            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.slug)}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 hover:border-orange-300 hover:shadow-xl hover:shadow-slate-200/50 transition-all text-left flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  {/* Icon Box */}
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${details.gradient} text-white flex items-center justify-center mb-5 shadow-md group-hover:scale-105 transition-transform`}>
                    <Icon className="w-7 h-7" />
                  </div>

                  {/* Title */}
                  <h3 className="text-lg font-bold text-slate-900 mb-2 group-hover:text-[#EA580C] transition-colors">
                    {details.title}
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {details.desc}
                  </p>
                </div>

                {/* Bottom link indicator */}
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0B2545] group-hover:text-[#EA580C]">
                  <span>{t.ext.categories.exploreCta}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>

      </div>
    </section>
  );
};
