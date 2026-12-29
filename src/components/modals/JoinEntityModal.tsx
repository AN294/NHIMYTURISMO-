import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useTranslation } from '../../i18n';
import { ShieldCheck, FileCheck, MapPin, Award, X, CheckCircle2, Send, AlertTriangle } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import type { CategorySlug } from '../../types';

interface JoinEntityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: CategorySlug; pt: string; en: string; fr: string }> = [
  { value: 'hoteis', pt: 'Hotéis', en: 'Hotels', fr: 'Hôtels' },
  { value: 'alojamentos', pt: 'Alojamentos', en: 'Lodges & Guesthouses', fr: 'Hébergements' },
  { value: 'guias', pt: 'Guias turísticos', en: 'Tour Guides', fr: 'Guides touristiques' },
  { value: 'restaurantes', pt: 'Restaurantes', en: 'Restaurants', fr: 'Restaurants' },
  { value: 'transportes_experiencias', pt: 'Transportes e Experiências', en: 'Transport & Experiences', fr: 'Transports & Expériences' },
  { value: 'saude', pt: 'Saúde', en: 'Health', fr: 'Santé' },
];

export const JoinEntityModal: React.FC<JoinEntityModalProps> = ({ isOpen, onClose }) => {
  const { t, language } = useTranslation();

  const [entityName, setEntityName] = useState('');
  const [category, setCategory] = useState<CategorySlug>('hoteis');
  const [provinceId, setProvinceId] = useState('luanda');
  const [municipality, setMunicipality] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [message, setMessage] = useState('');
  // Lightweight anti-bot honeypot (never persisted to Firestore)
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const copy = {
    pt: {
      formHeading: 'Submeter candidatura de entidade',
      notice:
        'A candidatura é enviada para análise da equipa NHIMY. A entidade nunca fica pública automaticamente antes da verificação documental e GPS.',
      entityName: 'Nome da entidade',
      category: 'Categoria',
      province: 'Província',
      municipality: 'Município',
      contactName: 'Nome do responsável',
      contactEmail: 'E-mail de contacto',
      contactPhone: 'Telefone / WhatsApp',
      message: 'Mensagem / breve apresentação (opcional)',
      submit: 'Enviar candidatura',
      submitting: 'A enviar...',
      successTitle: 'Candidatura recebida',
      successBody:
        'Obrigado! A equipa NHIMY vai analisar os dados e, se aprovada, enviará um convite oficial de uso único (72h) para ativar o seu painel.',
      errRequired: 'Preencha todos os campos obrigatórios com valores válidos.',
      errEmail: 'Indique um endereço de e-mail válido.',
      errSubmit: 'Não foi possível enviar a candidatura neste momento. Tente novamente.',
    },
    en: {
      formHeading: 'Submit entity application',
      notice:
        'Your application is reviewed by the NHIMY team. No entity becomes publicly visible automatically before document and GPS verification.',
      entityName: 'Entity name',
      category: 'Category',
      province: 'Province',
      municipality: 'Municipality',
      contactName: 'Responsible person name',
      contactEmail: 'Contact email',
      contactPhone: 'Phone / WhatsApp',
      message: 'Message / short overview (optional)',
      submit: 'Submit application',
      submitting: 'Submitting...',
      successTitle: 'Application received',
      successBody:
        'Thank you! The NHIMY team will review your details and, if approved, send a single-use 72h invite link to activate your dashboard.',
      errRequired: 'Please complete all required fields with valid values.',
      errEmail: 'Please provide a valid email address.',
      errSubmit: 'Could not submit your application right now. Please try again.',
    },
    fr: {
      formHeading: 'Soumettre une candidature d’entité',
      notice:
        'La candidature est examinée par l’équipe NHIMY. Aucune entité ne devient publique automatiquement avant la vérification documentaire et GPS.',
      entityName: 'Nom de l’entité',
      category: 'Catégorie',
      province: 'Province',
      municipality: 'Municipalité',
      contactName: 'Nom du responsable',
      contactEmail: 'E-mail de contact',
      contactPhone: 'Téléphone / WhatsApp',
      message: 'Message / brève présentation (optionnel)',
      submit: 'Envoyer la candidature',
      submitting: 'Envoi...',
      successTitle: 'Candidature reçue',
      successBody:
        'Merci ! L’équipe NHIMY examinera vos informations et, en cas d’approbation, enverra une invitation officielle à usage unique (72h).',
      errRequired: 'Veuillez remplir tous les champs obligatoires avec des valeurs valides.',
      errEmail: 'Veuillez saisir une adresse e-mail valide.',
      errSubmit: 'Impossible d’envoyer la candidature pour le moment. Réessayez.',
    },
  }[language];

  const resetAndClose = () => {
    setErrorMsg(null);
    setSubmitted(false);
    setEntityName('');
    setMunicipality('');
    setContactName('');
    setContactEmail('');
    setContactPhone('');
    setMessage('');
    setHoneypot('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    // Anti-bot honeypot: silently abort without writing to Firestore
    if (honeypot.trim().length > 0) {
      setSubmitted(true);
      return;
    }

    const cleanName = entityName.trim().slice(0, 120);
    const cleanMunicipality = municipality.trim().slice(0, 80);
    const cleanContact = contactName.trim().slice(0, 120);
    const cleanEmail = contactEmail.trim().toLowerCase().slice(0, 160);
    const cleanPhone = contactPhone.trim().slice(0, 40);
    const cleanMessage = message.trim().slice(0, 800);

    if (
      cleanName.length < 2 ||
      cleanMunicipality.length < 2 ||
      cleanContact.length < 2 ||
      cleanPhone.length < 6 ||
      !provinceId
    ) {
      setErrorMsg(copy.errRequired);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg(copy.errEmail);
      return;
    }

    setSubmitting(true);
    const applicationId = `app_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const path = `entityApplications/${applicationId}`;
    try {
      await setDoc(doc(db, 'entityApplications', applicationId), {
        entityName: cleanName,
        category,
        provinceId,
        municipality: cleanMunicipality,
        contactName: cleanContact,
        contactEmail: cleanEmail,
        contactPhone: cleanPhone,
        message: cleanMessage,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubmitted(true);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        // Logged via structured helper
      }
      setErrorMsg(copy.errSubmit);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto"
      onClick={resetAndClose}
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative my-6 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={resetAndClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label={t.common.close}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-[#0B2545]">
              {t.modals.joinTitle}
            </h3>
            <p className="text-xs text-slate-500">
              {t.footer.howVerificationWorks}
            </p>
          </div>
        </div>

        {/* 3 concise verification steps */}
        <div className="grid sm:grid-cols-3 gap-2.5 mb-5">
          <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
            <FileCheck className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
            <span className="font-semibold text-slate-800">{t.modals.joinStep1}</span>
          </div>
          <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
            <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
            <span className="font-semibold text-slate-800">{t.modals.joinStep2}</span>
          </div>
          <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
            <Award className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span className="font-semibold text-slate-800">{t.modals.joinStep3}</span>
          </div>
        </div>

        {submitted ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h4 className="text-base font-extrabold text-emerald-950">{copy.successTitle}</h4>
            <p className="text-xs text-emerald-900 leading-relaxed max-w-md mx-auto">
              {copy.successBody}
            </p>
            <button
              onClick={resetAndClose}
              className="mt-2 px-6 py-2.5 bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              {t.modals.joinClose}
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-xs">
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-950 text-[11px] leading-relaxed">
              <strong className="block mb-0.5">{copy.formHeading}</strong>
              {copy.notice}
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Honeypot field hidden from users */}
            <div className="hidden" aria-hidden="true">
              <label>
                Website
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-bold text-slate-700">{copy.entityName} *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={entityName}
                  onChange={(e) => setEntityName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0B2545] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700">{copy.category} *</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CategorySlug)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:border-[#0B2545] focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt[language]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700">{copy.province} *</span>
                <select
                  value={provinceId}
                  onChange={(e) => setProvinceId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:border-[#0B2545] focus:outline-none"
                >
                  {ANGOLA_PROVINCES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700">{copy.municipality} *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0B2545] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700">{copy.contactName} *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0B2545] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700">{copy.contactPhone} *</span>
                <input
                  type="tel"
                  required
                  minLength={6}
                  maxLength={40}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0B2545] focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-bold text-slate-700">{copy.contactEmail} *</span>
              <input
                type="email"
                required
                minLength={5}
                maxLength={160}
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0B2545] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="font-bold text-slate-700">{copy.message}</span>
              <textarea
                rows={3}
                maxLength={800}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0B2545] focus:outline-none resize-none"
              />
            </label>

            <div className="bg-slate-100 rounded-xl px-3.5 py-2 text-[11px] text-slate-600">
              <strong>{t.ext.modals.joinCommercialContactLabel}</strong> parceiros@nhimyturismo.ao
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
              >
                {t.modals.joinClose}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#EA580C] hover:bg-[#c2410c] disabled:bg-slate-300 text-white font-bold rounded-xl transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? copy.submitting : copy.submit}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
