import React, { useEffect, useState } from 'react';
import { Camera, CheckCircle2, UserCheck } from 'lucide-react';
import { useTranslation, useTranslateError } from '../../i18n';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { compressAvatarImage, RequiredProfileField } from '../../lib/chatService';
import {
  inferNationalitySuggestionFromCountry,
  resolveLegacyCountryFromNationality,
  TOURIST_NATIONALITY_OPTIONS,
  TRAVEL_COMPANION_OPTIONS,
  TRAVELER_TYPE_OPTIONS,
} from '../../lib/touristProfile';
import {
  Language,
  TouristNationalitySlug,
  TouristTravelCompanion,
  TouristTravelerTypeSlug,
} from '../../types';

interface TouristProfileCompletionFormProps {
  missingFields: RequiredProfileField[];
  contextHint?: 'chat' | 'booking' | 'review';
  onCompleted?: () => void;
}

export const TouristProfileCompletionForm: React.FC<TouristProfileCompletionFormProps> = ({
  missingFields,
  contextHint = 'chat',
  onCompleted,
}) => {
  const { t, language } = useTranslation();
  const translateError = useTranslateError();
  const { authUser, touristProfile, createInitialTouristProfile, updateTouristProfile } =
    useTouristAuth();

  const [fullName, setFullName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [prefLang, setPrefLang] = useState<Language>(language);
  const [nationality, setNationality] = useState<TouristNationalitySlug | ''>('');
  const [nationalityOther, setNationalityOther] = useState('');
  const [originProvince, setOriginProvince] = useState('');
  const [originCountry, setOriginCountry] = useState('');
  const [travelerType, setTravelerType] = useState<TouristTravelerTypeSlug[]>([]);
  const [travelCompanion, setTravelCompanion] = useState<TouristTravelCompanion | ''>('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    setFullName(touristProfile?.fullName || authUser?.displayName || '');
    setPhotoUrl(touristProfile?.photoUrl || authUser?.photoURL || '');
    setPrefLang(touristProfile?.preferredLanguage || language);

    if (touristProfile?.nationality) {
      setNationality(touristProfile.nationality);
      setNationalityOther(touristProfile.nationalityOther || '');
      setOriginProvince(touristProfile.originProvince || '');
      setOriginCountry(touristProfile.originCountry || '');
    } else {
      // Sugestão APENAS visual na UI a partir do campo legado `country` (não grava automaticamente)
      const inferred = inferNationalitySuggestionFromCountry(touristProfile?.country);
      setNationality(inferred.nationality);
      setNationalityOther(inferred.nationalityOther);
      setOriginProvince('');
      setOriginCountry(
        inferred.nationality && inferred.nationality !== 'angola'
          ? resolveLegacyCountryFromNationality(inferred.nationality, inferred.nationalityOther)
          : ''
      );
    }

    setTravelerType(touristProfile?.travelerType || []);
    setTravelCompanion(touristProfile?.travelCompanion || '');
    setErrMsg(null);
  }, [touristProfile, authUser, language]);

  const fieldLabels: Record<RequiredProfileField, string> = {
    fullName: t.chat.missingFieldName,
    photoUrl: t.chat.missingFieldPhoto,
    country: t.chat.missingFieldCountry,
    preferredLanguage: t.chat.missingFieldLang,
    nationality:
      language === 'en' ? 'Nationality' : language === 'fr' ? 'Nationalité' : 'Nacionalidade',
    nationalityOther:
      language === 'en'
        ? 'Country (other nationality)'
        : language === 'fr'
          ? 'Pays (autre nationalité)'
          : 'País da nacionalidade',
  };

  const titleByContext = {
    chat: t.chat.completeProfileGateTitle,
    booking:
      language === 'en'
        ? 'Complete your profile to book'
        : language === 'fr'
          ? 'Complétez votre profil pour réserver'
          : 'Completa o teu perfil para reservar',
    review:
      language === 'en'
        ? 'Complete your profile to submit a review'
        : language === 'fr'
          ? 'Complétez votre profil pour publier un avis'
          : 'Completa o teu perfil para avaliar',
  }[contextHint];

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setErrMsg(null);
    try {
      const compressed = await compressAvatarImage(file);
      setPhotoUrl(compressed);
    } catch {
      setErrMsg(t.errors.invalidImageFile);
    } finally {
      setPhotoBusy(false);
    }
  };

  const toggleTravelerType = (slug: TouristTravelerTypeSlug) => {
    setTravelerType((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    if (fullName.trim().length < 2) {
      setErrMsg(t.chat.completeProfileGateDesc);
      return;
    }
    if (!nationality) {
      setErrMsg(translateError('NATIONALITY_REQUIRED'));
      return;
    }
    if (nationality === 'outro' && nationalityOther.trim().length < 2) {
      setErrMsg(translateError('NATIONALITY_OTHER_REQUIRED'));
      return;
    }
    if (photoUrl.trim().length < 5) {
      setErrMsg(t.chat.completeProfileGateDesc);
      return;
    }

    setSaving(true);
    try {
      const resolvedOriginCountry =
        nationality === 'angola'
          ? ''
          : originCountry.trim() || resolveLegacyCountryFromNationality(nationality, nationalityOther);

      if (!touristProfile) {
        await createInitialTouristProfile({
          fullName: fullName.trim(),
          photoUrl: photoUrl.trim(),
          nationality,
          nationalityOther: nationality === 'outro' ? nationalityOther.trim() : '',
          originProvince: nationality === 'angola' ? originProvince : '',
          originCountry: resolvedOriginCountry,
          travelerType,
          travelCompanion,
          preferredLanguage: prefLang,
          gpsSharingEnabled: false,
        });
      } else {
        await updateTouristProfile({
          fullName: fullName.trim(),
          photoUrl: photoUrl.trim(),
          nationality,
          nationalityOther: nationality === 'outro' ? nationalityOther.trim() : '',
          originProvince: nationality === 'angola' ? originProvince : '',
          originCountry: resolvedOriginCountry,
          travelerType,
          travelCompanion,
          preferredLanguage: prefLang,
        });
      }
      if (onCompleted) onCompleted();
    } catch (err) {
      setErrMsg(translateError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-xs">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
          <UserCheck className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-sm sm:text-base font-extrabold text-[#0B2545]">{titleByContext}</h4>
          <p className="text-slate-600 mt-1 leading-relaxed">{t.chat.completeProfileGateDesc}</p>
          {missingFields.length > 0 && (
            <p className="mt-1.5 font-bold text-[#EA580C]">
              {t.chat.missingFieldsPrefix}{' '}
              {missingFields.map((f) => fieldLabels[f] || f).join(', ')}
            </p>
          )}
        </div>
      </div>

      {errMsg && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
          {errMsg}
        </div>
      )}

      <div>
        <label className="block font-bold text-slate-700 mb-1">
          {t.touristArea.fullNameLabel} *
        </label>
        <input
          type="text"
          required
          minLength={2}
          maxLength={120}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-bold text-slate-700 mb-1">
            {language === 'en' ? 'Nationality' : language === 'fr' ? 'Nationalité' : 'Nacionalidade'}{' '}
            *
          </label>
          <select
            required
            value={nationality}
            onChange={(e) => {
              const next = e.target.value as TouristNationalitySlug | '';
              setNationality(next);
              if (next === 'angola') {
                setOriginCountry('');
              } else if (next && next !== 'outro') {
                setOriginProvince('');
                setOriginCountry(resolveLegacyCountryFromNationality(next, ''));
              } else {
                setOriginProvince('');
              }
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="">
              {language === 'en'
                ? 'Select nationality...'
                : language === 'fr'
                  ? 'Choisir la nationalité...'
                  : 'Selecionar nacionalidade...'}
            </option>
            {TOURIST_NATIONALITY_OPTIONS.map((opt) => (
              <option key={opt.slug} value={opt.slug}>
                {opt[language]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">
            {t.touristArea.preferredLangLabel} *
          </label>
          <select
            value={prefLang}
            onChange={(e) => setPrefLang(e.target.value as Language)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="pt">Português</option>
            <option value="en">English</option>
            <option value="fr">Français</option>
          </select>
        </div>
      </div>

      {nationality === 'outro' && (
        <div>
          <label className="block font-bold text-slate-700 mb-1">
            {language === 'en'
              ? 'Specify your country of nationality'
              : language === 'fr'
                ? 'Précisez votre pays de nationalité'
                : 'Especifica o país da tua nacionalidade'}{' '}
            *
          </label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={nationalityOther}
            onChange={(e) => {
              const v = e.target.value;
              setNationalityOther(v);
              if (!originCountry.trim()) setOriginCountry(v);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
          />
        </div>
      )}

      {nationality === 'angola' && (
        <div>
          <label className="block font-bold text-slate-700 mb-1">
            {language === 'en'
              ? 'Province of origin (optional)'
              : language === 'fr'
                ? 'Province d’origine (optionnel)'
                : 'Província de origem (opcional)'}
          </label>
          <select
            value={originProvince}
            onChange={(e) => setOriginProvince(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="">—</option>
            {ANGOLA_PROVINCES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {nationality && nationality !== 'angola' && (
        <div>
          <label className="block font-bold text-slate-700 mb-1">
            {language === 'en'
              ? 'Country of origin (optional)'
              : language === 'fr'
                ? 'Pays d’origine (optionnel)'
                : 'País de origem (opcional)'}
          </label>
          <input
            type="text"
            maxLength={80}
            value={originCountry}
            onChange={(e) => setOriginCountry(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
          />
        </div>
      )}

      <div className="space-y-2">
        <label className="block font-bold text-slate-700">
          {t.touristArea.photoUrlLabel} *
        </label>
        <div className="flex flex-wrap items-center gap-3">
          {photoUrl && (
            <img
              src={photoUrl}
              alt={fullName}
              className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
            />
          )}
          <label className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B2545] font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Camera className="w-4 h-4 text-[#EA580C]" />
            <span>{photoBusy ? t.chat.uploadingPhoto : t.chat.uploadAvatarBtn}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </label>
          {photoUrl.trim().length >= 5 && (
            <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t.chat.photoReadyBadge}</span>
            </span>
          )}
        </div>
        <input
          type="text"
          maxLength={120000}
          value={photoUrl}
          onChange={(e) => setPhotoUrl(e.target.value)}
          placeholder="https://..."
          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
        />
      </div>

      <div className="space-y-2 pt-1 border-t border-slate-100">
        <label className="block font-bold text-slate-700">
          {language === 'en'
            ? 'Travel preferences (optional)'
            : language === 'fr'
              ? 'Types de tourisme (optionnel)'
              : 'Tipo de turismo (opcional)'}
        </label>
        <div className="flex flex-wrap gap-1.5">
          {TRAVELER_TYPE_OPTIONS.map((opt) => {
            const active = travelerType.includes(opt.slug);
            return (
              <button
                key={opt.slug}
                type="button"
                onClick={() => toggleTravelerType(opt.slug)}
                className={`px-3 py-1.5 rounded-lg border font-bold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0B2545] text-white border-[#0B2545]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {opt[language]}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block font-bold text-slate-700 mb-1">
          {language === 'en'
            ? 'Who do you travel with? (optional)'
            : language === 'fr'
              ? 'Avec qui voyagez-vous ? (optionnel)'
              : 'Com quem viajas? (opcional)'}
        </label>
        <select
          value={travelCompanion}
          onChange={(e) => setTravelCompanion(e.target.value as TouristTravelCompanion | '')}
          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="">—</option>
          {TRAVEL_COMPANION_OPTIONS.map((opt) => (
            <option key={opt.slug} value={opt.slug}>
              {opt[language]}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        disabled={saving || photoBusy}
        className="w-full py-3 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white font-bold text-xs sm:text-sm cursor-pointer disabled:opacity-60"
      >
        {saving ? t.common.loading : t.chat.completeNowBtn}
      </button>
    </form>
  );
};
