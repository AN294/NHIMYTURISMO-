import React, { useEffect, useState } from 'react';
import { useTranslation, useTranslateError } from '../../i18n';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import {
  getMissingTouristProfileFields,
  getOrCreateDirectConversation,
} from '../../lib/chatService';
import {
  ChatTargetEntity,
  DirectConversationDoc,
  VerifiedEntity,
} from '../../types';
import { ChatConversationWorkspace } from '../chat/ChatConversationWorkspace';
import { TouristProfileCompletionForm } from '../tourist/TouristProfileCompletionForm';
import {
  AlertTriangle,
  Lock,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';

interface ChatNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  entity?: VerifiedEntity | null;
  chatTarget?: ChatTargetEntity | null;
  onOpenTouristArea?: () => void;
}

export const ChatNoticeModal: React.FC<ChatNoticeModalProps> = ({
  isOpen,
  onClose,
  entity,
  chatTarget,
  onOpenTouristArea,
}) => {
  const { t, language } = useTranslation();
  const translateError = useTranslateError();
  const {
    authUser,
    userAccount,
    touristProfile,
    conversations,
    roleMismatchError,
  } = useTouristAuth();

  const resolvedTarget: ChatTargetEntity | null =
    chatTarget ||
    (entity
      ? {
          id: entity.id,
          name: entity.name,
          category: entity.category,
          photoUrl: entity.entrancePhotoUrl,
          provinceName: entity.province,
        }
      : null);

  const [activeConv, setActiveConv] = useState<DirectConversationDoc | null>(null);
  const [openingThread, setOpeningThread] = useState(false);
  const [threadError, setThreadError] = useState<string | null>(null);

  const isVerifiedTourist = Boolean(
    authUser &&
      authUser.emailVerified &&
      !roleMismatchError &&
      userAccount?.role === 'tourist'
  );

  const missingFields = isVerifiedTourist
    ? getMissingTouristProfileFields(touristProfile)
    : [];

  useEffect(() => {
    if (!isOpen) {
      setActiveConv(null);
      setThreadError(null);
    }
  }, [isOpen]);

  // Automatically open or create thread once tourist profile is complete
  useEffect(() => {
    if (!isOpen || !isVerifiedTourist || !touristProfile || missingFields.length > 0 || !resolvedTarget) {
      return;
    }

    let cancelled = false;
    setOpeningThread(true);
    setThreadError(null);

    void getOrCreateDirectConversation({
      touristProfile,
      targetEntity: resolvedTarget,
    })
      .then((conv) => {
        if (!cancelled) {
          setActiveConv(conv);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setThreadError(translateError(err));
        }
      })
      .finally(() => {
        if (!cancelled) setOpeningThread(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    isVerifiedTourist,
    touristProfile,
    missingFields.length,
    resolvedTarget?.id,
    resolvedTarget?.name,
  ]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`bg-white rounded-3xl w-full shadow-2xl border border-slate-100 relative overflow-hidden ${
          isVerifiedTourist && missingFields.length === 0 ? 'max-w-2xl' : 'max-w-md'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 bg-[#0B2545] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4 text-[#EA580C]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold truncate">
                {resolvedTarget?.name || t.chat.modalTitle}
              </h3>
              <p className="text-[11px] text-slate-300 truncate">
                {resolvedTarget?.provinceName || t.chat.autoTranslateActive}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 max-h-[82vh] overflow-y-auto">
          {/* GATE A: Not logged in as verified tourist */}
          {!isVerifiedTourist ? (
            <div className="text-center space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-lg font-extrabold text-[#0B2545]">
                  {t.chat.loginRequiredTitle}
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {t.chat.loginRequiredDesc}
                </p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs text-slate-600 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{t.chat.privacyBadgeEntity}</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                {onOpenTouristArea && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenTouristArea();
                    }}
                    className="flex-1 py-3 px-4 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold cursor-pointer"
                  >
                    {t.chat.openTouristAreaBtn}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="py-3 px-4 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  {t.nav.backToHome}
                </button>
              </div>
            </div>
          ) : missingFields.length > 0 ? (
            /* GATE B: Tourist Profile Incomplete (requires name, photo, country, language, controlled nationality) */
            <TouristProfileCompletionForm missingFields={missingFields} contextHint="chat" />
          ) : openingThread && !activeConv ? (
            <div className="py-14 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-[#EA580C]" />
              <span>NHIMY Chat...</span>
            </div>
          ) : threadError ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{threadError}</span>
            </div>
          ) : (
            /* GATE C: Complete Tourist Profile -> Live Bidirectional Translated Chat */
            <ChatConversationWorkspace
              role="tourist"
              compact
              conversations={conversations}
              preselectedConversation={activeConv}
              selectedConversationId={activeConv?.id}
              currentUid={touristProfile!.uid}
              readingLang={touristProfile!.preferredLanguage || language}
            />
          )}
        </div>
      </div>
    </div>
  );
};
