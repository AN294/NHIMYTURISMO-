import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  Calendar,
  CheckCircle2,
  Compass,
  Languages,
  RefreshCw,
  Send,
  Users,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useTranslation } from '../../i18n';
import type {
  EntityProfileDoc,
  GuideRequestDoc,
  GuideRequestResponseDoc,
} from '../../types';

interface EntityGuideRequestsCardProps {
  entityProfile: EntityProfileDoc;
  callerUid: string;
  onCountChange?: (count: number) => void;
}

export const EntityGuideRequestsCard: React.FC<EntityGuideRequestsCardProps> = ({
  entityProfile,
  callerUid,
  onCountChange,
}) => {
  const { language } = useTranslation();
  const isEligibleGuide =
    entityProfile.category === 'guias' && entityProfile.isActive !== false;

  const [requests, setRequests] = useState<GuideRequestDoc[]>([]);
  const [myResponses, setMyResponses] = useState<Record<string, GuideRequestResponseDoc>>({});
  const [draftMessages, setDraftMessages] = useState<Record<string, string>>({});
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const copy = {
    pt: {
      eyebrow: 'Pedidos de Guia na Província',
      title: 'Pedidos abertos de turistas',
      desc: 'Apenas vê pedidos abertos da sua província principal. O contacto do turista nunca é exposto até ele aceitar conversar consigo.',
      refresh: 'Atualizar',
      empty: 'Não existem pedidos de guia abertos nesta província neste momento.',
      msgPlaceholder: 'Escreva uma breve proposta ou disponibilidade...',
      pricePlaceholder: 'Estimativa AOA (opcional)',
      sendBtn: 'Enviar resposta',
      sentBadge: 'Resposta enviada',
      acceptedBadge: 'Aceite pelo turista',
      toastSent: 'Resposta enviada ao turista.',
    },
    en: {
      eyebrow: 'Province Guide Requests',
      title: 'Open tourist requests',
      desc: 'You only see open requests for your primary province. Tourist contact details stay hidden until the tourist accepts to chat.',
      refresh: 'Refresh',
      empty: 'No open guide requests in this province right now.',
      msgPlaceholder: 'Write a short proposal or your availability...',
      pricePlaceholder: 'Estimated AOA (optional)',
      sendBtn: 'Send reply',
      sentBadge: 'Reply sent',
      acceptedBadge: 'Accepted by tourist',
      toastSent: 'Reply sent to the tourist.',
    },
    fr: {
      eyebrow: 'Demandes de guide (province)',
      title: 'Demandes ouvertes des touristes',
      desc: 'Vous voyez uniquement les demandes ouvertes de votre province principale. Les coordonnées restent masquées jusqu’à acceptation.',
      refresh: 'Actualiser',
      empty: 'Aucune demande de guide ouverte dans cette province pour le moment.',
      msgPlaceholder: 'Rédigez une brève proposition ou disponibilité...',
      pricePlaceholder: 'Estimation AOA (optionnel)',
      sendBtn: 'Envoyer la réponse',
      sentBadge: 'Réponse envoyée',
      acceptedBadge: 'Accepté par le touriste',
      toastSent: 'Réponse envoyée au touriste.',
    },
  }[language];

  const loadRequests = async () => {
    if (!isEligibleGuide) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, 'guideRequests'),
        where('provinceId', '==', entityProfile.primaryProvinceId),
        where('status', '==', 'open'),
        limit(30)
      );
      const snap = await getDocs(q);
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Omit<GuideRequestDoc, 'id'>), id: d.id }))
        .sort((a, b) => (a.preferredDate || '').localeCompare(b.preferredDate || ''));
      setRequests(list);
      onCountChange?.(list.length);

      // Fetch strictly this guide entity's own response doc per request (never lists other guides' replies)
      const map: Record<string, GuideRequestResponseDoc> = {};
      await Promise.all(
        list.map(async (r) => {
          try {
            const ownSnap = await getDoc(
              doc(db, 'guideRequests', r.id, 'responses', entityProfile.id)
            );
            if (ownSnap.exists()) {
              map[r.id] = {
                ...(ownSnap.data() as Omit<GuideRequestResponseDoc, 'id'>),
                id: ownSnap.id,
              };
            }
          } catch {
            // No response yet
          }
        })
      );
      setMyResponses(map);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'guideRequests');
      } catch {
        // Logged via structured helper
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRequests();
  }, [isEligibleGuide, entityProfile.primaryProvinceId, entityProfile.id]);

  if (!isEligibleGuide) return null;

  const handleReply = async (reqDoc: GuideRequestDoc) => {
    const cleanMsg = (draftMessages[reqDoc.id] || '').trim().slice(0, 600);
    if (cleanMsg.length < 2) return;
    const rawPrice = (draftPrices[reqDoc.id] || '').trim();
    const parsedPrice = rawPrice ? Math.round(Number(rawPrice)) : undefined;
    const validPrice =
      parsedPrice !== undefined && Number.isFinite(parsedPrice) && parsedPrice >= 0 && parsedPrice <= 99_999_999
        ? parsedPrice
        : undefined;

    setBusyId(reqDoc.id);
    setFeedback(null);
    const path = `guideRequests/${reqDoc.id}/responses/${entityProfile.id}`;
    try {
      await setDoc(doc(db, 'guideRequests', reqDoc.id, 'responses', entityProfile.id), {
        entityId: entityProfile.id,
        entityName: entityProfile.name.slice(0, 120),
        responderUid: callerUid,
        message: cleanMsg,
        ...(validPrice !== undefined ? { proposedPriceAoa: validPrice } : {}),
        status: 'sent',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setDraftMessages((prev) => ({ ...prev, [reqDoc.id]: '' }));
      setDraftPrices((prev) => ({ ...prev, [reqDoc.id]: '' }));
      setFeedback(copy.toastSent);
      await loadRequests();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        // Logged via structured helper
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C] flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>{copy.eyebrow}</span>
            {requests.length > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full bg-orange-100 text-[#EA580C] text-[10px] font-extrabold">
                {requests.length}
              </span>
            )}
          </span>
          <h3 className="text-base font-extrabold text-[#0B2545] mt-0.5">{copy.title}</h3>
          <p className="text-slate-500 mt-0.5">{copy.desc}</p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadRequests()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{copy.refresh}</span>
        </button>
      </div>

      {feedback && (
        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {requests.length === 0 ? (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-center">
          {copy.empty}
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => {
            const ownResp = myResponses[r.id];
            return (
              <div
                key={r.id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[#0B2545]">{r.touristFirstName}</strong>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#EA580C]" />
                      {r.preferredDate}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#EA580C]" />
                      {r.groupSize}
                    </span>
                    <span className="inline-flex items-center gap-1 uppercase font-bold">
                      <Languages className="w-3.5 h-3.5 text-slate-500" />
                      {r.language === 'other' ? r.languageOther || 'Other' : r.language}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5">
                  {r.message}
                </p>

                {ownResp ? (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      {ownResp.status === 'accepted' ? copy.acceptedBadge : copy.sentBadge}
                    </span>
                    <span className="text-emerald-900">{ownResp.message}</span>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-[1fr_160px_auto] gap-2 items-center">
                    <input
                      type="text"
                      maxLength={600}
                      placeholder={copy.msgPlaceholder}
                      value={draftMessages[r.id] || ''}
                      onChange={(e) =>
                        setDraftMessages((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white focus:border-[#0B2545] focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      max={99999999}
                      placeholder={copy.pricePlaceholder}
                      value={draftPrices[r.id] || ''}
                      onChange={(e) =>
                        setDraftPrices((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white focus:border-[#0B2545] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={busyId === r.id || (draftMessages[r.id] || '').trim().length < 2}
                      onClick={() => void handleReply(r)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] disabled:bg-slate-300 text-white font-bold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{copy.sendBtn}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
