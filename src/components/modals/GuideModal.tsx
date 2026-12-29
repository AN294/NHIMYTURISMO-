import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useTranslation } from '../../i18n';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Languages,
  LogIn,
  MapPin,
  MessageCircle,
  Send,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import type {
  GuideRequestDoc,
  GuideRequestLanguage,
  GuideRequestResponseDoc,
} from '../../types';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProvinceId?: string;
  onOpenChatWithGuide?: (guide: { id: string; name: string; provinceId: string }) => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({
  isOpen,
  onClose,
  initialProvinceId,
  onOpenChatWithGuide,
}) => {
  const { t, language } = useTranslation();
  const { authUser, touristProfile, signInWithGoogle } = useTouristAuth();

  const [tab, setTab] = useState<'new' | 'mine'>('new');
  const [provinceId, setProvinceId] = useState(initialProvinceId || 'luanda');
  const [preferredDate, setPreferredDate] = useState(() => {
    const d = new Date(Date.now() + 7 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [groupSize, setGroupSize] = useState('2');
  const [reqLanguage, setReqLanguage] = useState<GuideRequestLanguage>(
    language === 'en' ? 'en' : language === 'fr' ? 'fr' : 'pt'
  );
  const [languageOther, setLanguageOther] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [myRequests, setMyRequests] = useState<GuideRequestDoc[]>([]);
  const [responsesByReq, setResponsesByReq] = useState<Record<string, GuideRequestResponseDoc[]>>({});
  const [loadingMine, setLoadingMine] = useState(false);
  const [busyRespKey, setBusyRespKey] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && initialProvinceId) {
      setProvinceId(initialProvinceId);
    }
  }, [isOpen, initialProvinceId]);

  const loadMyRequests = async () => {
    if (!authUser) return;
    setLoadingMine(true);
    try {
      const q = query(
        collection(db, 'guideRequests'),
        where('touristUid', '==', authUser.uid),
        limit(20)
      );
      const snap = await getDocs(q);
      const reqs = snap.docs
        .map((d) => ({ ...(d.data() as Omit<GuideRequestDoc, 'id'>), id: d.id }))
        .sort((a, b) => (b.preferredDate || '').localeCompare(a.preferredDate || ''));
      setMyRequests(reqs);

      const nextMap: Record<string, GuideRequestResponseDoc[]> = {};
      await Promise.all(
        reqs.map(async (r) => {
          const rs = await getDocs(query(collection(db, 'guideRequests', r.id, 'responses'), limit(20)));
          nextMap[r.id] = rs.docs.map((d) => ({
            ...(d.data() as Omit<GuideRequestResponseDoc, 'id'>),
            id: d.id,
          }));
        })
      );
      setResponsesByReq(nextMap);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'guideRequests');
      } catch {
        // Logged via structured helper
      }
      setErrorMsg(copy.errSubmit);
    } finally {
      setLoadingMine(false);
    }
  };

  useEffect(() => {
    if (isOpen && authUser && tab === 'mine') {
      void loadMyRequests();
    }
  }, [isOpen, authUser, tab]);

  if (!isOpen) return null;

  const copy = {
    pt: {
      notBookingBanner:
        'Isto é um pedido de contacto enviado aos guias da província selecionada — não é uma reserva nem um pagamento confirmado.',
      privacyNote:
        'O seu e-mail e telefone nunca são expostos aos guias neste pedido. Só decide iniciar conversa privada quando aceitar um guia.',
      tabNew: 'Novo pedido',
      tabMine: 'Os meus pedidos',
      province: 'Província',
      date: 'Data pretendida',
      people: 'Nº de pessoas (1–50)',
      lang: 'Língua preferida',
      langOther: 'Especifique a língua',
      message: 'O que procura / itinerário desejado',
      submit: 'Enviar pedido aos guias',
      submitting: 'A enviar...',
      loginPromptTitle: 'Inicie sessão como turista para enviar o pedido',
      loginPromptDesc:
        'Mantemos os dados que preencheu. O login permite receber respostas dos guias e escolher com quem conversar sem expor o seu contacto.',
      loginBtn: 'Entrar com Google',
      successCreated:
        'Pedido enviado! Apenas guias ativos desta província conseguem vê-lo. Acompanhe as respostas em "Os meus pedidos".',
      errRequired: 'Preencha todos os campos obrigatórios (data válida, 1–50 pessoas, mensagem).',
      errSubmit: 'Não foi possível enviar o pedido. Tente novamente.',
      emptyMine: 'Ainda não tem pedidos de guia enviados.',
      noResponsesYet: 'Ainda sem respostas de guias desta província.',
      acceptAndChat: 'Aceitar e iniciar conversa',
      acceptedBadge: 'Guia aceite',
      openBadge: 'Aberto',
      cancelledBadge: 'Cancelado',
      closedBadge: 'Fechado',
      cancelReq: 'Cancelar pedido',
      priceEstimate: 'Valor estimado:',
    },
    en: {
      notBookingBanner:
        'This is a contact request sent to guides in the selected province — it is NOT a confirmed booking or payment.',
      privacyNote:
        'Your email and phone number are never shown to guides in this request. You only open private chat after accepting a specific guide.',
      tabNew: 'New request',
      tabMine: 'My requests',
      province: 'Province',
      date: 'Preferred date',
      people: 'Number of people (1–50)',
      lang: 'Preferred language',
      langOther: 'Specify language',
      message: 'What you are looking for / desired itinerary',
      submit: 'Send request to guides',
      submitting: 'Sending...',
      loginPromptTitle: 'Sign in as a tourist to submit your request',
      loginPromptDesc:
        'Your form data is kept safe. Signing in lets you receive guide replies and pick who to chat with without exposing your contact details.',
      loginBtn: 'Sign in with Google',
      successCreated:
        'Request sent! Only active guides in this province can view it. Track replies under "My requests".',
      errRequired: 'Complete all required fields (valid date, 1–50 people, message).',
      errSubmit: 'Could not submit your request. Please try again.',
      emptyMine: 'You have not sent any guide requests yet.',
      noResponsesYet: 'No replies from guides in this province yet.',
      acceptAndChat: 'Accept & start chat',
      acceptedBadge: 'Guide accepted',
      openBadge: 'Open',
      cancelledBadge: 'Cancelled',
      closedBadge: 'Closed',
      cancelReq: 'Cancel request',
      priceEstimate: 'Estimated price:',
    },
    fr: {
      notBookingBanner:
        'Ceci est une demande de contact envoyée aux guides de la province choisie — ce n’est ni une réservation ni un paiement confirmé.',
      privacyNote:
        'Votre e-mail et votre téléphone ne sont jamais exposés aux guides. Vous n’ouvrez un chat privé qu’après avoir accepté un guide précis.',
      tabNew: 'Nouvelle demande',
      tabMine: 'Mes demandes',
      province: 'Province',
      date: 'Date souhaitée',
      people: 'Nombre de personnes (1–50)',
      lang: 'Langue souhaitée',
      langOther: 'Précisez la langue',
      message: 'Ce que vous recherchez / itinéraire souhaité',
      submit: 'Envoyer la demande aux guides',
      submitting: 'Envoi...',
      loginPromptTitle: 'Connectez-vous en tant que touriste pour envoyer',
      loginPromptDesc:
        'Vos données sont conservées. La connexion vous permet de recevoir les réponses des guides sans exposer vos coordonnées.',
      loginBtn: 'Se connecter avec Google',
      successCreated:
        'Demande envoyée ! Seuls les guides actifs de cette province peuvent la voir. Suivez les réponses dans « Mes demandes ».',
      errRequired: 'Remplissez tous les champs requis (date valide, 1–50 personnes, message).',
      errSubmit: 'Impossible d’envoyer la demande. Veuillez réessayer.',
      emptyMine: 'Vous n’avez encore envoyé aucune demande de guide.',
      noResponsesYet: 'Aucune réponse de guides de cette province pour l’instant.',
      acceptAndChat: 'Accepter & ouvrir le chat',
      acceptedBadge: 'Guide accepté',
      openBadge: 'Ouvert',
      cancelledBadge: 'Annulé',
      closedBadge: 'Fermé',
      cancelReq: 'Annuler la demande',
      priceEstimate: 'Tarif estimé :',
    },
  }[language];

  const provinceName = (id: string) => ANGOLA_PROVINCES.find((p) => p.id === id)?.name || id;

  const handleLogin = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle();
    } catch {
      setErrorMsg(copy.errSubmit);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      setErrorMsg(copy.loginPromptTitle);
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsedPeople = Math.round(Number(groupSize));
    const cleanMessage = message.trim().slice(0, 600);
    const cleanLangOther = reqLanguage === 'other' ? languageOther.trim().slice(0, 40) : '';
    const firstNameSource =
      touristProfile?.fullName || authUser.displayName || 'Turista';
    const touristFirstName = firstNameSource.trim().split(/\s+/)[0].slice(0, 60) || 'Turista';

    if (
      !provinceId ||
      !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) ||
      !Number.isFinite(parsedPeople) ||
      parsedPeople < 1 ||
      parsedPeople > 50 ||
      cleanMessage.length < 2
    ) {
      setErrorMsg(copy.errRequired);
      return;
    }

    setSubmitting(true);
    const requestId = `greq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const payload: Record<string, unknown> = {
      touristUid: authUser.uid,
      touristFirstName: touristFirstName.length >= 2 ? touristFirstName : 'Turista',
      provinceId,
      preferredDate,
      groupSize: parsedPeople,
      language: reqLanguage,
      ...(cleanLangOther ? { languageOther: cleanLangOther } : {}),
      message: cleanMessage,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'guideRequests', requestId), payload);
      setMessage('');
      setLanguageOther('');
      setSuccessMsg(copy.successCreated);
      setTab('mine');
      await loadMyRequests();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `guideRequests/${requestId}`);
      } catch {
        // Logged via structured helper
      }
      setErrorMsg(copy.errSubmit);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptGuide = async (reqDoc: GuideRequestDoc, resp: GuideRequestResponseDoc) => {
    if (!authUser) return;
    setBusyRespKey(`${reqDoc.id}_${resp.entityId}`);
    try {
      await updateDoc(doc(db, 'guideRequests', reqDoc.id), {
        touristUid: reqDoc.touristUid,
        touristFirstName: reqDoc.touristFirstName,
        provinceId: reqDoc.provinceId,
        preferredDate: reqDoc.preferredDate,
        groupSize: reqDoc.groupSize,
        language: reqDoc.language,
        ...(reqDoc.languageOther ? { languageOther: reqDoc.languageOther } : {}),
        message: reqDoc.message,
        status: 'accepted',
        acceptedEntityId: resp.entityId,
        createdAt: reqDoc.createdAt,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'guideRequests', reqDoc.id, 'responses', resp.entityId), {
        entityId: resp.entityId,
        entityName: resp.entityName,
        responderUid: resp.responderUid,
        message: resp.message,
        ...(resp.proposedPriceAoa !== undefined ? { proposedPriceAoa: resp.proposedPriceAoa } : {}),
        status: 'accepted',
        createdAt: resp.createdAt,
        updatedAt: serverTimestamp(),
      });
      await loadMyRequests();
      if (onOpenChatWithGuide) {
        onClose();
        onOpenChatWithGuide({
          id: resp.entityId,
          name: resp.entityName,
          provinceId: reqDoc.provinceId,
        });
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `guideRequests/${reqDoc.id}`);
      } catch {
        // Logged via structured helper
      }
      setErrorMsg(copy.errSubmit);
    } finally {
      setBusyRespKey(null);
    }
  };

  const handleCancelRequest = async (reqDoc: GuideRequestDoc) => {
    if (!authUser) return;
    setBusyRespKey(`cancel_${reqDoc.id}`);
    try {
      await updateDoc(doc(db, 'guideRequests', reqDoc.id), {
        touristUid: reqDoc.touristUid,
        touristFirstName: reqDoc.touristFirstName,
        provinceId: reqDoc.provinceId,
        preferredDate: reqDoc.preferredDate,
        groupSize: reqDoc.groupSize,
        language: reqDoc.language,
        ...(reqDoc.languageOther ? { languageOther: reqDoc.languageOther } : {}),
        message: reqDoc.message,
        status: 'cancelled',
        createdAt: reqDoc.createdAt,
        updatedAt: serverTimestamp(),
      });
      await loadMyRequests();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `guideRequests/${reqDoc.id}`);
      } catch {
        // Logged via structured helper
      }
      setErrorMsg(copy.errSubmit);
    } finally {
      setBusyRespKey(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-100 relative my-6 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label={t.common.close}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-[#0B2545]">
              {t.modals.guideModalTitle}
            </h3>
            <p className="text-xs text-slate-500">{t.journey.guideSubtext}</p>
          </div>
        </div>

        {/* Clear non-booking / non-payment notice */}
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-[11px] font-semibold flex items-start gap-2 mb-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{copy.notBookingBanner}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 mb-4">
          <span className="inline-flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
            <Languages className="w-3.5 h-3.5 text-[#EA580C]" />
            {t.ext.modals.guideFluentDesc}
          </span>
          <span className="inline-flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
            <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
            {copy.privacyNote}
          </span>
        </div>

        {authUser && (
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => setTab('new')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                tab === 'new'
                  ? 'bg-[#0B2545] text-white border-[#0B2545]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {copy.tabNew}
            </button>
            <button
              type="button"
              onClick={() => setTab('mine')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                tab === 'mine'
                  ? 'bg-[#0B2545] text-white border-[#0B2545]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {copy.tabMine}
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {tab === 'new' ? (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 text-xs">
            <div className="grid sm:grid-cols-2 gap-3">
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
                <span className="font-bold text-slate-700 inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#EA580C]" />
                  {copy.date} *
                </span>
                <input
                  type="date"
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0B2545] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700 inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#EA580C]" />
                  {copy.people} *
                </span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={groupSize}
                  onChange={(e) => setGroupSize(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0B2545] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700">{copy.lang} *</span>
                <select
                  value={reqLanguage}
                  onChange={(e) => setReqLanguage(e.target.value as GuideRequestLanguage)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:border-[#0B2545] focus:outline-none"
                >
                  <option value="pt">Português</option>
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                  <option value="other">Outra / Other / Autre</option>
                </select>
              </label>
            </div>

            {reqLanguage === 'other' && (
              <label className="block space-y-1">
                <span className="font-bold text-slate-700">{copy.langOther}</span>
                <input
                  type="text"
                  maxLength={40}
                  value={languageOther}
                  onChange={(e) => setLanguageOther(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0B2545] focus:outline-none"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="font-bold text-slate-700">{copy.message} *</span>
              <textarea
                rows={3}
                required
                minLength={2}
                maxLength={600}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0B2545] focus:outline-none resize-none"
              />
            </label>

            {!authUser ? (
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 space-y-2.5">
                <strong className="text-xs text-[#0B2545] block">{copy.loginPromptTitle}</strong>
                <p className="text-[11px] text-slate-700 leading-relaxed">{copy.loginPromptDesc}</p>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void handleLogin()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{signingIn ? '...' : copy.loginBtn}</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  {t.modals.joinClose}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#EA580C] hover:bg-[#c2410c] disabled:bg-slate-300 text-white font-bold rounded-xl cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? copy.submitting : copy.submit}</span>
                </button>
              </div>
            )}
          </form>
        ) : (
          <div className="space-y-3 text-xs">
            {loadingMine ? (
              <p className="text-slate-500 text-center py-6">...</p>
            ) : myRequests.length === 0 ? (
              <p className="text-slate-500 text-center py-6 bg-slate-50 rounded-2xl border border-slate-200">
                {copy.emptyMine}
              </p>
            ) : (
              myRequests.map((reqDoc) => {
                const resps = responsesByReq[reqDoc.id] || [];
                const statusLabel =
                  reqDoc.status === 'accepted'
                    ? copy.acceptedBadge
                    : reqDoc.status === 'cancelled'
                      ? copy.cancelledBadge
                      : reqDoc.status === 'closed'
                        ? copy.closedBadge
                        : copy.openBadge;
                return (
                  <div
                    key={reqDoc.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-[#0B2545]">
                        {provinceName(reqDoc.provinceId)} · {reqDoc.preferredDate} ({reqDoc.groupSize})
                      </strong>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-slate-300 text-slate-700">
                        {statusLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-700">{reqDoc.message}</p>

                    {resps.length === 0 ? (
                      <p className="text-[11px] text-slate-500 italic">{copy.noResponsesYet}</p>
                    ) : (
                      <div className="space-y-2 pt-1">
                        {resps.map((resp) => (
                          <div
                            key={resp.id}
                            className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <strong className="text-[#0B2545]">{resp.entityName}</strong>
                              {resp.proposedPriceAoa !== undefined && resp.proposedPriceAoa > 0 && (
                                <span className="text-[11px] font-bold text-[#EA580C]">
                                  {copy.priceEstimate}{' '}
                                  {resp.proposedPriceAoa.toLocaleString('pt-AO')} Kz
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-700">{resp.message}</p>
                            {reqDoc.status === 'open' && (
                              <button
                                type="button"
                                disabled={busyRespKey === `${reqDoc.id}_${resp.entityId}`}
                                onClick={() => void handleAcceptGuide(reqDoc, resp)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>{copy.acceptAndChat}</span>
                              </button>
                            )}
                            {resp.status === 'accepted' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {copy.acceptedBadge}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {reqDoc.status === 'open' && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={busyRespKey === `cancel_${reqDoc.id}`}
                          onClick={() => void handleCancelRequest(reqDoc)}
                          className="text-[11px] font-bold text-slate-500 hover:text-red-600 cursor-pointer"
                        >
                          {copy.cancelReq}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
