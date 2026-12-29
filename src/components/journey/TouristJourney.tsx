import React from 'react';
import { useTranslation } from '../../i18n';
import { PlaneTakeoff, Bed, UtensilsCrossed, Car, UserCheck, ArrowRight } from 'lucide-react';

interface TouristJourneyProps {
  onRequestGuide: () => void;
}

export const TouristJourney: React.FC<TouristJourneyProps> = ({ onRequestGuide }) => {
  const { t } = useTranslation();

  const steps = [
    {
      num: '01',
      icon: PlaneTakeoff,
      title: t.journey.step1Title,
      desc: t.journey.step1Desc,
      color: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      num: '02',
      icon: Bed,
      title: t.journey.step2Title,
      desc: t.journey.step2Desc,
      color: 'bg-orange-50 text-orange-700 border-orange-200',
    },
    {
      num: '03',
      icon: UtensilsCrossed,
      title: t.journey.step3Title,
      desc: t.journey.step3Desc,
      color: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      num: '04',
      icon: Car,
      title: t.journey.step4Title,
      desc: t.journey.step4Desc,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
  ];

  return (
    <section className="py-20 bg-slate-50 border-y border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-14">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#EA580C]">
            {t.journey.badge}
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B2545] tracking-[-0.02em] mt-2.5 mb-4">
            {t.journey.title}
          </h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed text-balance">
            {t.journey.subtitle}
          </p>
        </div>

        {/* 4 Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 relative">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] relative flex flex-col justify-between group"
              >
                <div>
                  {/* Step Header */}
                  <div className="flex items-center justify-between mb-5">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center border ${step.color} transition-transform group-hover:scale-105`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-lg font-bold tabular-nums text-slate-300 group-hover:text-[#EA580C] transition-colors">
                      {step.num}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-lg font-bold text-[#0B2545] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                {/* Connecting Arrow for desktop */}
                {idx < steps.length - 1 && (
                  <div className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 z-10">
                    <div className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 shadow-xs">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Guide Call to Action Card */}
        <div className="mt-12 bg-gradient-to-r from-[#0B2545] to-[#133E87] rounded-2xl p-6 sm:p-8 text-white shadow-xl shadow-blue-950/15 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="w-14 h-14 rounded-2xl bg-[#EA580C] flex items-center justify-center shrink-0 shadow-lg shadow-orange-500/30">
              <UserCheck className="w-7 h-7 text-white" />
            </div>
            <div>
              <h4 className="text-xl font-extrabold text-white mb-1">
                {t.journey.guideCta}
              </h4>
              <p className="text-sm text-slate-200 max-w-xl">
                {t.journey.guideSubtext}
              </p>
            </div>
          </div>

          <button
            onClick={onRequestGuide}
            className="px-6 py-3.5 bg-white text-[#0B2545] hover:bg-orange-50 hover:text-[#EA580C] text-sm font-bold rounded-xl transition-all shadow-md shrink-0 cursor-pointer flex items-center gap-2"
          >
            <span>{t.journey.guideCta}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </section>
  );
};
