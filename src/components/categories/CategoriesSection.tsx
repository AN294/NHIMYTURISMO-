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
        <div className="max-w-3xl mx-auto text-center mb-14">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#EA580C]">
            {t.categories.badge}
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B2545] tracking-[-0.02em] mt-2.5 mb-4">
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
                className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-orange-300 shadow-xs hover:shadow-lg hover:shadow-slate-900/[0.04] hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] text-left flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  {/* Icon Box */}
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${details.gradient} text-white flex items-center justify-center mb-5 shadow-sm group-hover:scale-105 transition-transform`}>
                    <Icon className="w-6 h-6" />
                  </div>

                  {/* Title */}
                  <h3 className="text-lg font-bold text-[#0B2545] mb-1.5 group-hover:text-[#EA580C] transition-colors">
                    {details.title}
                  </h3>

                  {/* Description */}
                  <p className="text-[13px] text-slate-600 leading-relaxed">
                    {details.desc}
                  </p>
                </div>

                {/* Bottom link indicator */}
                <div className="mt-6 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0B2545] group-hover:text-[#EA580C]">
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
