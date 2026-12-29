import React from 'react';
import { useTranslation } from '../../i18n';
import { useGps } from '../../contexts/GpsContext';
import { AutoTranslatedText } from '../common/AutoTranslatedText';
import { formatAnonymizedName } from '../../lib/privacyLabels';
import { MessageSquareText, ShieldCheck, Star } from 'lucide-react';

export const TestimonialsSection: React.FC = () => {
  const { t, language } = useTranslation();
  const { allPublicReviews } = useGps();
  const latestReviews = allPublicReviews.slice(0, 6);

  return (
    <section className="py-20 bg-slate-50 border-t border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center mb-12">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#EA580C] bg-orange-100/70 px-3 py-1 rounded-full">
            {t.testimonials.badge}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B2545] tracking-tight mt-3 mb-4">
            {t.testimonials.title}
          </h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed text-balance">
            {t.testimonials.subtitle}
          </p>
        </div>

        {/* Real Verified Reviews or Clean Zero State */}
        {latestReviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {latestReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-[#0B2545] truncate">
                        {rev.entityName}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {formatAnonymizedName(rev.touristName, language)} · {rev.stayDate}
                      </p>
                      {rev.serviceName && (
                        <p className="text-[11px] font-semibold text-[#EA580C] truncate mt-0.5">
                          {rev.serviceName}
                        </p>
                      )}
                    </div>
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-extrabold text-[#0B2545] shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{rev.rating.toFixed(1)}</span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-700 leading-relaxed">
                    <AutoTranslatedText text={rev.comment} showOriginalToggle />
                  </div>

                  {rev.replyText && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 space-y-1">
                      <span className="inline-flex items-center gap-1 font-bold text-[#0B2545]">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        {t.ext.reviews.entityReplyBadge}
                      </span>
                      <AutoTranslatedText text={rev.replyText} showOriginalToggle />
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  {rev.criteriaRatings && (
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-slate-600">
                      <span className="px-2 py-0.5 bg-slate-50 rounded border border-slate-200">
                        {t.ext.reviews.criteriaCleanliness}: {rev.criteriaRatings.cleanliness}/5
                      </span>
                      <span className="px-2 py-0.5 bg-slate-50 rounded border border-slate-200">
                        {t.ext.reviews.criteriaService}: {rev.criteriaRatings.service}/5
                      </span>
                      <span className="px-2 py-0.5 bg-slate-50 rounded border border-slate-200">
                        {t.ext.reviews.criteriaLocation}: {rev.criteriaRatings.location}/5
                      </span>
                      <span className="px-2 py-0.5 bg-slate-50 rounded border border-slate-200">
                        {t.ext.reviews.criteriaValue}: {rev.criteriaRatings.value}/5
                      </span>
                    </div>
                  )}
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{t.ext.reviews.verifiedCompletedBookingPill}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-12 text-center shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#0B2545] flex items-center justify-center mx-auto mb-4">
              <MessageSquareText className="w-7 h-7" />
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">
              {t.testimonials.emptyNoticeTitle}
            </h3>

            <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto mb-6">
              {t.testimonials.emptyNoticeDesc}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                {t.ext.testimonials.pillConfirmedBookings}
              </span>
              <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                {t.ext.testimonials.pillBankReceiptVerified}
              </span>
              <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                {t.ext.testimonials.pillZeroManipulated}
              </span>
            </div>

          </div>
        )}

      </div>
    </section>
  );
};
