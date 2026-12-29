import React, { useEffect, useState } from 'react';
import { useTranslation, useTranslateError } from '../../i18n';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import { getMissingTouristProfileFields } from '../../lib/chatService';
import { REVIEW_NIGHTS_OPTIONS } from '../../lib/touristProfile';
import { ReviewCriteriaRatings, ReviewNightsOption, TouristBookingDoc } from '../../types';
import { TouristProfileCompletionForm } from '../tourist/TouristProfileCompletionForm';
import { AlertTriangle, CheckCircle2, Star } from 'lucide-react';

interface CriteriaReviewComposerProps {
  eligibleBookings: TouristBookingDoc[];
  onSubmitted?: () => void;
}

export const CriteriaReviewComposer: React.FC<CriteriaReviewComposerProps> = ({
  eligibleBookings,
  onSubmitted,
}) => {
  const { t, language } = useTranslation();
  const translateError = useTranslateError();
  const { touristProfile, submitUsedServiceReview } = useTouristAuth();

  const [selectedBookingId, setSelectedBookingId] = useState<string>(
    eligibleBookings[0]?.id || ''
  );
  const [criteria, setCriteria] = useState<ReviewCriteriaRatings>({
    cleanliness: 5,
    service: 5,
    location: 5,
    value: 5,
  });
  const [placeActuallyExisted, setPlaceActuallyExisted] = useState<boolean | null>(null);
  const [nightsStayed, setNightsStayed] = useState<ReviewNightsOption | ''>('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (eligibleBookings.length === 0) {
      setSelectedBookingId('');
      return;
    }
    if (!eligibleBookings.some((b) => b.id === selectedBookingId)) {
      setSelectedBookingId(eligibleBookings[0].id);
    }
  }, [eligibleBookings, selectedBookingId]);

  if (eligibleBookings.length === 0) {
    return null;
  }

  const missingProfileFields = getMissingTouristProfileFields(touristProfile);
  if (missingProfileFields.length > 0) {
    return (
      <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200">
        <TouristProfileCompletionForm
          missingFields={missingProfileFields}
          contextHint="review"
        />
      </div>
    );
  }

  const activeBooking =
    eligibleBookings.find((b) => b.id === selectedBookingId) || eligibleBookings[0];

  const avgScore = (
    (criteria.cleanliness + criteria.service + criteria.location + criteria.value) /
    4
  ).toFixed(1);

  const criteriaRows: { key: keyof ReviewCriteriaRatings; label: string }[] = [
    { key: 'cleanliness', label: t.ext.reviews.criteriaCleanliness },
    { key: 'service', label: t.ext.reviews.criteriaService },
    { key: 'location', label: t.ext.reviews.criteriaLocation },
    { key: 'value', label: t.ext.reviews.criteriaValue },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBooking || submitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (placeActuallyExisted === null) {
      setErrorMsg(translateError('REVIEW_EXISTENCE_REQUIRED'));
      return;
    }
    if (!nightsStayed) {
      setErrorMsg(translateError('REVIEW_NIGHTS_REQUIRED'));
      return;
    }
    if (comment.trim().length < 3) {
      setErrorMsg(translateError('REVIEW_COMMENT_TOO_SHORT'));
      return;
    }

    setSubmitting(true);
    try {
      await submitUsedServiceReview({
        bookingId: activeBooking.id,
        entityId: activeBooking.entityId,
        entityOwnerUid: activeBooking.entityOwnerUid,
        entityName: activeBooking.entityName,
        serviceName: activeBooking.serviceName,
        stayDate: activeBooking.checkInDate,
        criteriaRatings: criteria,
        comment: comment.trim(),
        placeActuallyExisted,
        nightsStayed,
      });
      setComment('');
      setCriteria({ cleanliness: 5, service: 5, location: 5, value: 5 });
      setPlaceActuallyExisted(null);
      setNightsStayed('');
      setSuccessMsg(t.ext.reviews.verifiedCompletedBookingPill);
      if (onSubmitted) onSubmitted();
    } catch (err) {
      setErrorMsg(translateError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-[#0B2545]">
          {t.ext.reviews.writeReviewTitle}
        </h3>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B2545] text-white font-extrabold tabular-nums">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span>
            {t.ext.reviews.overallScoreLabel}: {avgScore} / 5
          </span>
        </span>
      </div>

      {eligibleBookings.length > 1 ? (
        <div>
          <label className="block font-bold text-slate-700 mb-1">
            {t.ext.reviews.eligibleBookingSelectLabel}
          </label>
          <select
            value={activeBooking.id}
            onChange={(e) => setSelectedBookingId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
          >
            {eligibleBookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.entityName}
                {b.serviceName ? ` — ${b.serviceName}` : ''} ({b.checkInDate})
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="px-3 py-2 rounded-xl bg-white border border-slate-200 font-semibold text-[#0B2545]">
          {activeBooking.entityName}
          {activeBooking.serviceName ? ` · ${activeBooking.serviceName}` : ''} ·{' '}
          <span className="text-slate-500 tabular-nums">{activeBooking.checkInDate}</span>
        </div>
      )}

      {/* Phase 2 Verification Questions (required for new reviews, optional/retrocompatible for old ones) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
          <span className="block font-bold text-[#0B2545]">
            {language === 'en'
              ? 'Did the place actually exist?'
              : language === 'fr'
                ? 'Le lieu existait-il réellement ?'
                : 'O local existia efetivamente?'}{' '}
            *
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPlaceActuallyExisted(true)}
              className={`flex-1 py-2 px-3 rounded-lg font-bold border transition-colors cursor-pointer ${
                placeActuallyExisted === true
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {language === 'en' ? 'Yes' : language === 'fr' ? 'Oui' : 'Sim'}
            </button>
            <button
              type="button"
              onClick={() => setPlaceActuallyExisted(false)}
              className={`flex-1 py-2 px-3 rounded-lg font-bold border transition-colors cursor-pointer ${
                placeActuallyExisted === false
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {language === 'en' ? 'No' : language === 'fr' ? 'Non' : 'Não'}
            </button>
          </div>
          {placeActuallyExisted === false && (
            <p className="text-[11px] font-semibold text-red-700">
              {language === 'en'
                ? 'This report will be flagged for review by the NHIMY team.'
                : language === 'fr'
                  ? 'Ce signalement sera marqué pour vérification par l’équipe NHIMY.'
                  : 'Esta resposta será sinalizada para verificação pela equipa NHIMY.'}
            </p>
          )}
        </div>

        <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
          <label className="block font-bold text-[#0B2545]">
            {language === 'en'
              ? 'How many nights did you stay?'
              : language === 'fr'
                ? 'Combien de nuits êtes-vous resté ?'
                : 'Quantas noites permaneceste?'}{' '}
            *
          </label>
          <div className="flex flex-wrap gap-1.5">
            {REVIEW_NIGHTS_OPTIONS.map((opt) => {
              const active = nightsStayed === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setNightsStayed(opt.value)}
                  className={`flex-1 min-w-[78px] py-2 px-2.5 rounded-lg font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B2545] text-white border-[#0B2545]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt[language]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {criteriaRows.map((row) => (
          <div
            key={row.key}
            className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2"
          >
            <span className="font-bold text-slate-700">{row.label}</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= criteria[row.key];
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() =>
                      setCriteria((prev) => ({
                        ...prev,
                        [row.key]: star,
                      }))
                    }
                    className="p-0.5 cursor-pointer"
                    aria-label={`${row.label}: ${star}`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        active
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 hover:text-amber-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div>
        <textarea
          required
          minLength={3}
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t.ext.reviews.commentPlaceholder}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
        />
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold cursor-pointer disabled:opacity-60"
      >
        {submitting ? t.common.loading : t.ext.reviews.submitCriteriaBtn}
      </button>
    </form>
  );
};

