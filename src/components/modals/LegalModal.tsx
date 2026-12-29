import React, { useEffect } from 'react';
import { FileText, ShieldCheck, X } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { Language } from '../../types';

export type LegalTab = 'terms' | 'privacy';

interface LegalModalProps {
  activeTab: LegalTab | null;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
}

interface LegalSection {
  heading: string;
  body: string;
}

interface LegalCopy {
  termsTab: string;
  privacyTab: string;
  termsTitle: string;
  termsIntro: string;
  termsSections: LegalSection[];
  privacyTitle: string;
  privacyIntro: string;
  privacySections: LegalSection[];
  closeBtn: string;
}

const LEGAL_COPY: Record<Language, LegalCopy> = {
  pt: {
    termsTab: 'Termos de Uso',
    privacyTab: 'Política de Privacidade',
    termsTitle: 'Termos de Uso — NHIMY TURISMO',
    termsIntro:
      'O NHIMY TURISMO é um portal informativo e de ligação direta entre viajantes e operadores turísticos em Angola.',
    termsSections: [
      {
        heading: '1. Sem intermediação financeira',
        body: 'O NHIMY TURISMO não cobra comissões sobre reservas através da plataforma nem processa pagamentos entre viajantes e entidades. Todos os pagamentos são combinados e realizados diretamente entre o cliente e a entidade prestadora do serviço, através dos métodos indicados pela própria entidade (por exemplo, Multicaixa Express, TPA, transferência bancária ou pagamento no local).',
      },
      {
        heading: '2. Selo NHIMY Verificado apenas após verificação real',
        body: 'O Selo NHIMY Verificado é atribuído exclusivamente pela equipa NHIMY após verificação real da documentação e da localização (coordenadas GPS de entrada) da entidade em Angola. Perfis que não cumpram os critérios permanecem sem selo ou ocultos da vitrine verificada. Nunca publicamos entidades nem avaliações fictícias.',
      },
      {
        heading: '3. Reservas, alterações e responsabilidade',
        body: 'A confirmação de disponibilidade, preços finais, políticas de cancelamento e execução efetiva do serviço são da responsabilidade direta da entidade contratada. O portal disponibiliza canais de contacto direto e histórico de pedidos para apoiar a transparência entre as partes.',
      },
      {
        heading: '4. Avaliações verificadas',
        body: 'Apenas viajantes com conta verificada e reserva concluída registada no portal podem publicar avaliações públicas. O NHIMY TURISMO reserva-se o direito de moderar denúncias fundamentadas e suspender ou revogar selos em caso de incumprimento comprovado.',
      },
    ],
    privacyTitle: 'Política de Privacidade — NHIMY TURISMO',
    privacyIntro:
      'Respeitamos a sua privacidade e recolhemos apenas os dados estritamente necessários para o funcionamento seguro da plataforma.',
    privacySections: [
      {
        heading: '1. Dados recolhidos',
        body: 'Guardamos apenas os dados fornecidos voluntariamente por si ao criar conta, submeter pedidos de reserva, trocar mensagens com entidades ou acionar o apoio ao viajante/SOS (como nome, e-mail, contacto telefónico quando indicado e histórico operacional).',
      },
      {
        heading: '2. Localização GPS e consentimento',
        body: 'A localização aproximada ou exata do dispositivo só é consultada mediante o seu consentimento explícito no navegador (por exemplo, ao clicar em "Perto de mim" ou ativar o modo GPS no mapa). Pode desativar ou revogar essa permissão a qualquer momento.',
      },
      {
        heading: '3. Proteção e partilha de dados',
        body: 'Os seus dados pessoais não são vendidos nem cedidos a terceiros para fins publicitários. As informações de contacto de uma reserva ou mensagem são partilhadas apenas com a entidade selecionada por si e, em casos de apoio/segurança, com a equipa autorizada do NHIMY TURISMO.',
      },
      {
        heading: '4. Consulta, correção e eliminação',
        body: 'Pode atualizar os dados do seu perfil diretamente na Área do Turista ou no Painel das Entidades. Na Área do Turista (separador Conta), pode também anonimizar e eliminar a sua conta diretamente mediante reautenticação recente, preservando apenas registos legais e agregados anónimos.',
      },
      {
        heading: '5. Tradução automática no chat',
        body: 'Para facilitar a comunicação entre viajantes e entidades em idiomas diferentes (PT/EN/FR), o texto das mensagens do chat pode ser enviado a um serviço externo de tradução automática. Recomendamos que não partilhe dados sensíveis desnecessários (como palavras-passe, dados bancários completos ou documentos pessoais) no texto das mensagens.',
      },
    ],
    closeBtn: 'Fechar',
  },
  en: {
    termsTab: 'Terms of Use',
    privacyTab: 'Privacy Policy',
    termsTitle: 'Terms of Use — NHIMY TURISMO',
    termsIntro:
      'NHIMY TURISMO is an informational discovery portal that connects travelers directly with tourism operators in Angola.',
    termsSections: [
      {
        heading: '1. No financial intermediation',
        body: 'NHIMY TURISMO does not process payments or act as a financial intermediary between travelers and operators. All payments are arranged and completed directly with the service provider using the methods listed by that entity (such as Multicaixa Express, POS/TPA, bank transfer, or payment on arrival).',
      },
      {
        heading: '2. Verified Badge strictly through real verification',
        body: 'The NHIMY Verified Badge is granted only after real verification of the entity documentation and entrance GPS coordinates in Angola by our team. Listings that do not meet these criteria remain unbadged or hidden from the verified showcase. We never publish fictitious listings or reviews.',
      },
      {
        heading: '3. Bookings, changes, and responsibility',
        body: 'Availability confirmation, final pricing, cancellation policies, and service delivery are the direct responsibility of the selected operator. The platform provides direct messaging and booking request logs to support clarity between both parties.',
      },
      {
        heading: '4. Verified reviews',
        body: 'Only verified travelers with a completed booking recorded on the platform can submit public reviews. NHIMY TURISMO may review substantiated moderation reports and suspend or revoke badges when non-compliance is confirmed.',
      },
    ],
    privacyTitle: 'Privacy Policy — NHIMY TURISMO',
    privacyIntro:
      'We respect your privacy and collect only the data strictly required to operate the platform securely.',
    privacySections: [
      {
        heading: '1. Data we collect',
        body: 'We store only the information you voluntarily provide when creating an account, sending booking requests, messaging entities, or using traveler/SOS support (such as name, email, optional phone contact, and operational history).',
      },
      {
        heading: '2. GPS location and consent',
        body: 'Device location is requested only with your explicit browser permission (for example, when clicking "Near me" or enabling live GPS on the map). You may disable or revoke this permission at any time.',
      },
      {
        heading: '3. Data protection and sharing',
        body: 'Your personal data is never sold or shared with third parties for advertising. Booking or messaging details are shared strictly with the operator you choose and, for support or safety requests, with authorized NHIMY TURISMO staff.',
      },
      {
        heading: '4. Access, correction, and deletion',
        body: 'You can update your profile information in the Tourist Area or Entity Panel. Inside the Tourist Area (Account tab), you can also anonymize and delete your own account after recent reauthentication, preserving only legally required and anonymous aggregate records.',
      },
      {
        heading: '5. Automated chat translation',
        body: 'To help travelers and operators communicate across languages (PT/EN/FR), chat message text may be processed by an external automated translation service. Please avoid sharing unnecessary sensitive data (such as passwords, full banking details, or identity documents) inside message text.',
      },
    ],
    closeBtn: 'Close',
  },
  fr: {
    termsTab: 'Conditions d’utilisation',
    privacyTab: 'Politique de confidentialité',
    termsTitle: 'Conditions d’utilisation — NHIMY TURISMO',
    termsIntro:
      'NHIMY TURISMO est un portail d’information et de mise en relation directe entre voyageurs et opérateurs touristiques en Angola.',
    termsSections: [
      {
        heading: '1. Sans intermédiation financière',
        body: 'NHIMY TURISMO ne traite aucun paiement et n’agit pas en tant qu’intermédiaire financier entre les voyageurs et les opérateurs. Tous les paiements sont convenus et effectués directement auprès de l’établissement selon les moyens qu’il indique (Multicaixa Express, TPA, virement bancaire ou paiement sur place).',
      },
      {
        heading: '2. Badge NHIMY Vérifié uniquement après vérification réelle',
        body: 'Le Badge NHIMY Vérifié est attribué exclusivement après vérification réelle des documents et des coordonnées GPS d’entrée de l’établissement en Angola par notre équipe. Les fiches qui ne répondent pas aux critères restent sans badge ou masquées de la vitrine vérifiée. Aucun faux établissement ni avis n’est publié.',
      },
      {
        heading: '3. Réservations, modifications et responsabilité',
        body: 'La confirmation des disponibilités, les tarifs finaux, les conditions d’annulation et l’exécution du service relèvent directement de l’opérateur choisi. La plateforme met à disposition un contact direct et un suivi des demandes pour garantir la transparence.',
      },
      {
        heading: '4. Avis vérifiés',
        body: 'Seuls les voyageurs disposant d’un compte vérifié et d’une réservation terminée sur la plateforme peuvent publier un avis. NHIMY TURISMO se réserve le droit d’examiner tout signalement fondé et de suspendre ou retirer un badge en cas de manquement avéré.',
      },
    ],
    privacyTitle: 'Politique de confidentialité — NHIMY TURISMO',
    privacyIntro:
      'Nous respectons votre vie privée et ne collectons que les données strictement nécessaires au fonctionnement sécurisé de la plateforme.',
    privacySections: [
      {
        heading: '1. Données collectées',
        body: 'Nous conservons uniquement les informations que vous fournissez volontairement lors de la création de compte, des demandes de réservation, de la messagerie ou de l’assistance voyageur/SOS (nom, e-mail, téléphone éventuel et historique opérationnel).',
      },
      {
        heading: '2. Localisation GPS et consentement',
        body: 'La localisation de votre appareil n’est consultée qu’avec votre autorisation explicite dans le navigateur (par exemple en cliquant sur « À proximité » ou en activant le GPS). Vous pouvez désactiver cette autorisation à tout moment.',
      },
      {
        heading: '3. Protection et partage des données',
        body: 'Vos données personnelles ne sont jamais vendues ni cédées à des tiers à des fins publicitaires. Les informations liées à une demande ou un message sont partagées uniquement avec l’établissement choisi et, en cas d’assistance ou de sécurité, avec l’équipe autorisée de NHIMY TURISMO.',
      },
      {
        heading: '4. Accès, rectification et suppression',
        body: 'Vous pouvez mettre à jour vos informations depuis l’Espace Voyageur ou le Panneau Établissement. Dans l’Espace Voyageur (onglet Compte), vous pouvez aussi anonymiser et supprimer directement votre compte après une réauthentification récente, tout en conservant uniquement les registres légaux et agrégats anonymes.',
      },
      {
        heading: '5. Traduction automatique dans le chat',
        body: 'Pour faciliter les échanges entre voyageurs et établissements dans différentes langues (PT/EN/FR), le texte des messages peut être traité par un service externe de traduction automatique. Nous vous recommandons de ne pas partager de données sensibles inutiles (mots de passe, coordonnées bancaires complètes ou documents d’identité) dans vos messages.',
      },
    ],
    closeBtn: 'Fermer',
  },
};

export const LegalModal: React.FC<LegalModalProps> = ({ activeTab, onChangeTab, onClose }) => {
  const { language } = useTranslation();

  useEffect(() => {
    if (!activeTab) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, onClose]);

  if (!activeTab) return null;

  const copy = LEGAL_COPY[language] || LEGAL_COPY.pt;
  const isTerms = activeTab === 'terms';
  const title = isTerms ? copy.termsTitle : copy.privacyTitle;
  const intro = isTerms ? copy.termsIntro : copy.privacyIntro;
  const sections = isTerms ? copy.termsSections : copy.privacySections;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 bg-[#0B2545] text-white flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              {isTerms ? (
                <FileText className="w-5 h-5 text-orange-400" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              )}
            </div>
            <h2 id="legal-modal-title" className="text-lg sm:text-xl font-extrabold leading-tight">
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeBtn}
            className="p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4 pb-3 border-b border-slate-200 bg-slate-50 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onChangeTab('terms')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#EA580C] ${
              isTerms
                ? 'bg-[#0B2545] text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {copy.termsTab}
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('privacy')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#EA580C] ${
              !isTerms
                ? 'bg-[#0B2545] text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {copy.privacyTab}
          </button>
        </div>

        <div className="px-6 py-5 overflow-y-auto space-y-5 text-slate-700">
          <p className="text-sm leading-relaxed font-medium text-slate-800">{intro}</p>

          {sections.map((section) => (
            <section key={section.heading} className="space-y-1.5">
              <h3 className="text-sm font-bold text-[#0B2545]">{section.heading}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{section.body}</p>
            </section>
          ))}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
          >
            {copy.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
