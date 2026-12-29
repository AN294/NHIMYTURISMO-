import React from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { RequiredProfileField } from '../../lib/chatService';

interface TouristProfileIncompleteBannerProps {
  missingFields: RequiredProfileField[];
  onCompleteClick: () => void;
}

export const TouristProfileIncompleteBanner: React.FC<TouristProfileIncompleteBannerProps> = ({
  missingFields,
  onCompleteClick,
}) => {
  const { t, language } = useTranslation();

  if (missingFields.length === 0) return null;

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

  const title =
    language === 'en'
      ? 'Incomplete tourist profile'
      : language === 'fr'
        ? 'Profil touriste incomplet'
        : 'Perfil de turista incompleto';

  const desc =
    language === 'en'
      ? 'You can still browse your history normally. To start a new chat, make a new booking, or submit a new review, please complete the missing required fields:'
      : language === 'fr'
        ? 'Vous pouvez continuer à consulter votre historique normalement. Pour démarrer une nouvelle conversation, réserver ou publier un avis, complétez les champs obligatoires manquants :'
        : 'Podes continuar a consultar todo o teu histórico normalmente. Para iniciar nova conversa, fazer nova reserva ou publicar nova avaliação, completa os campos obrigatórios em falta:';

  const btnLabel =
    language === 'en'
      ? 'Complete profile now'
      : language === 'fr'
        ? 'Compléter maintenant'
        : 'Completar perfil agora';

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="min-w-0 space-y-1">
          <h3 className="text-sm font-extrabold text-[#0B2545]">{title}</h3>
          <p className="text-slate-700 leading-relaxed">{desc}</p>
          <p className="font-bold text-[#EA580C]">
            {t.chat.missingFieldsPrefix}{' '}
            {missingFields.map((f) => fieldLabels[f] || f).join(', ')}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onCompleteClick}
        className="px-4 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span>{btnLabel}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
