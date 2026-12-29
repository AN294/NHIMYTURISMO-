import React, { useEffect, useMemo, useRef, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useTranslation, useTranslateError } from '../../i18n';
import {
  formatWaitingDuration,
  markConversationSeen,
  processChatAttachment,
  ProcessedAttachment,
  retryMessageTranslation,
  sendDirectMessage,
  SLOW_REPLY_THRESHOLD_MS,
} from '../../lib/chatService';
import { sanitizeAttachmentDataUrl } from '../../lib/urlSafety';
import { formatAnonymizedName } from '../../lib/privacyLabels';
import {
  DirectConversationDoc,
  DirectMessageDoc,
  Language,
} from '../../types';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  Download,
  FileText,
  Globe2,
  Languages,
  Paperclip,
  RefreshCw,
  Send,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';

interface ChatConversationWorkspaceProps {
  role: 'tourist' | 'entity';
  conversations: DirectConversationDoc[];
  currentUid: string;
  readingLang: Language;
  selectedConversationId?: string | null;
  onSelectConversation?: (convId: string) => void;
  preselectedConversation?: DirectConversationDoc | null;
  compact?: boolean;
  readOnly?: boolean;
  readOnlyNotice?: string;
}

const formatClock = (ms: number): string => {
  if (!ms || ms <= 0) return '';
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

export const ChatConversationWorkspace: React.FC<ChatConversationWorkspaceProps> = ({
  role,
  conversations,
  currentUid,
  readingLang,
  selectedConversationId,
  onSelectConversation,
  preselectedConversation,
  compact = false,
  readOnly = false,
  readOnlyNotice,
}) => {
  const { t } = useTranslation();
  const translateError = useTranslateError();

  // Merge preselectedConversation if not yet emitted by snapshot
  const mergedConversations = useMemo(() => {
    const map = new Map<string, DirectConversationDoc>();
    if (preselectedConversation) {
      map.set(preselectedConversation.id, preselectedConversation);
    }
    for (const c of conversations) {
      map.set(c.id, c);
    }
    return Array.from(map.values()).sort(
      (a, b) => (b.lastMessageAtMs || 0) - (a.lastMessageAtMs || 0)
    );
  }, [conversations, preselectedConversation]);

  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    preselectedConversation?.id || selectedConversationId || mergedConversations[0]?.id || null
  );
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(compact || preselectedConversation));

  useEffect(() => {
    if (selectedConversationId) {
      setInternalSelectedId(selectedConversationId);
      setMobileShowThread(true);
    }
  }, [selectedConversationId]);

  useEffect(() => {
    if (preselectedConversation?.id) {
      setInternalSelectedId(preselectedConversation.id);
      setMobileShowThread(true);
    }
  }, [preselectedConversation?.id]);

  useEffect(() => {
    if (!internalSelectedId && mergedConversations.length > 0) {
      setInternalSelectedId(mergedConversations[0].id);
    }
  }, [internalSelectedId, mergedConversations]);

  const activeConv =
    mergedConversations.find((c) => c.id === internalSelectedId) ||
    preselectedConversation ||
    mergedConversations[0] ||
    null;

  const [messages, setMessages] = useState<DirectMessageDoc[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState<ProcessedAttachment | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [retryingMsgId, setRetryingMsgId] = useState<string | null>(null);
  const [showOriginalMap, setShowOriginalMap] = useState<Record<string, boolean>>({});
  const [lightboxImage, setLightboxImage] = useState<{ src: string; name: string } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Refresh waiting-duration clock every 30s
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Subscribe to real-time messages for active conversation
  useEffect(() => {
    if (!activeConv?.id) {
      setMessages([]);
      return;
    }
    setLoadingMessages(true);
    const q = query(
      collection(db, 'conversations', activeConv.id, 'messages'),
      orderBy('createdAtMs', 'desc'),
      limit(120)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map(
          (d) => ({ ...(d.data() as Omit<DirectMessageDoc, 'id'>), id: d.id })
        );
        list.reverse();
        setMessages(list);
        setLoadingMessages(false);
      },
      () => {
        setLoadingMessages(false);
      }
    );
    return () => unsub();
  }, [activeConv?.id]);

  // Mark unseen incoming messages as seen
  useEffect(() => {
    if (readOnly || !activeConv || messages.length === 0) return;
    void markConversationSeen(activeConv, messages, role);
  }, [activeConv, messages, role, readOnly]);

  // Scroll to newest message when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, activeConv?.id]);

  const handleSelectThread = (convId: string) => {
    setInternalSelectedId(convId);
    setMobileShowThread(true);
    setSendError(null);
    onSelectConversation?.(convId);
  };

  const handlePickAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAttachmentError(null);
    try {
      const processed = await processChatAttachment(file);
      setPendingAttachment(processed);
    } catch (err) {
      const code = err instanceof Error ? err.message : String(err);
      if (code === 'PDF_TOO_LARGE' || code === 'IMAGE_TOO_LARGE') {
        setAttachmentError(translateError(err));
      } else {
        setAttachmentError(t.chat.attachLimitHint);
      }
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !activeConv || sending) return;
    if (!draftText.trim() && !pendingAttachment) return;

    setSending(true);
    setSendError(null);
    try {
      await sendDirectMessage({
        conversation: activeConv,
        senderRole: role,
        senderUid: currentUid,
        text: draftText,
        senderLang: readingLang,
        attachment: pendingAttachment,
      });
      setDraftText('');
      setPendingAttachment(null);
      setAttachmentError(null);
    } catch (err) {
      setSendError(translateError(err));
    } finally {
      setSending(false);
    }
  };

  const handleRetryTranslation = async (msg: DirectMessageDoc) => {
    if (!activeConv) return;
    setRetryingMsgId(msg.id);
    try {
      await retryMessageTranslation(activeConv.id, msg, msg.originalLang || readingLang);
    } finally {
      setRetryingMsgId(null);
    }
  };

  const renderConversationSidebar = () => (
    <div
      className={`border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70 flex flex-col ${
        compact ? 'hidden' : mobileShowThread ? 'hidden lg:flex lg:w-72 xl:w-80 shrink-0' : 'flex w-full lg:w-72 xl:w-80 shrink-0'
      }`}
    >
      <div className="p-3.5 border-b border-slate-200 bg-white flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#0B2545] uppercase tracking-wider">
          {t.chat.backToListBtn} ({mergedConversations.length})
        </span>
        <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
          <Languages className="w-3.5 h-3.5" />
          <span>PT/EN/FR</span>
        </span>
      </div>

      <div className="divide-y divide-slate-200/70 overflow-y-auto max-h-[520px]">
        {mergedConversations.map((conv) => {
          const isSelected = activeConv?.id === conv.id;
          const unread = role === 'tourist' ? conv.unreadForTourist : conv.unreadForEntity;
          const isWaitingSlow =
            role === 'entity' &&
            conv.awaitingEntityReplySinceMs > 0 &&
            nowMs - conv.awaitingEntityReplySinceMs >= SLOW_REPLY_THRESHOLD_MS;

          const title =
            role === 'tourist'
              ? conv.entityName
              : formatAnonymizedName(conv.touristName, readingLang);
          const avatarUrl = role === 'tourist' ? conv.entityPhotoUrl : conv.touristPhotoUrl;
          const subtitle =
            role === 'tourist'
              ? `${conv.entityProvinceName}`
              : `${conv.touristCountry} · ${conv.touristLanguage.toUpperCase()} · ${conv.touristVisitsCount} ${t.chat.visitsBadgeLabel}`;

          return (
            <button
              key={conv.id}
              type="button"
              onClick={() => handleSelectThread(conv.id)}
              className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 cursor-pointer ${
                isSelected ? 'bg-orange-50/80 border-l-4 border-l-[#EA580C]' : 'hover:bg-white'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserCheck className="w-5 h-5 text-slate-500" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-extrabold text-[#0B2545] truncate">{title}</h4>
                  {conv.lastMessageAtMs > 0 && (
                    <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                      {formatClock(conv.lastMessageAtMs)}
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 truncate mt-0.5">{subtitle}</p>

                <div className="flex items-center justify-between gap-2 mt-1">
                  <p className="text-xs text-slate-700 truncate">
                    {conv.lastMessagePreview || t.chat.emptyMessagesHint}
                  </p>
                  {unread > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums shrink-0">
                      {unread}
                    </span>
                  )}
                </div>

                {role === 'entity' && conv.awaitingEntityReplySinceMs > 0 && (
                  <div
                    className={`mt-1.5 text-[10px] font-bold flex items-center gap-1 tabular-nums ${
                      isWaitingSlow ? 'text-rose-700' : 'text-amber-700'
                    }`}
                  >
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>
                      {t.chat.awaitingReplyLabel}{' '}
                      {formatWaitingDuration(conv.awaitingEntityReplySinceMs, nowMs)}
                    </span>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  if (mergedConversations.length === 0 && !activeConv) {
    return (
      <div className="p-10 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
        {role === 'tourist' ? t.touristArea.conversationsEmpty : t.entityPanel.messagesEmpty}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col lg:flex-row min-h-[460px]">
      {renderConversationSidebar()}

      {/* Active Conversation Thread */}
      <div
        className={`flex-1 flex flex-col min-w-0 ${
          !compact && !mobileShowThread ? 'hidden lg:flex' : 'flex'
        }`}
      >
        {!activeConv ? (
          <div className="flex-1 flex items-center justify-center p-8 text-xs text-slate-500">
            {t.chat.selectThreadHint}
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {!compact && (
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="lg:hidden p-2 rounded-lg border border-slate-200 bg-white text-slate-700 cursor-pointer"
                    aria-label={t.chat.backToListBtn}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}

                <div className="w-10 h-10 rounded-xl bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                  {(role === 'tourist' ? activeConv.entityPhotoUrl : activeConv.touristPhotoUrl) ? (
                    <img
                      src={
                        role === 'tourist'
                          ? activeConv.entityPhotoUrl
                          : activeConv.touristPhotoUrl
                      }
                      alt={
                        role === 'tourist'
                          ? activeConv.entityName
                          : formatAnonymizedName(activeConv.touristName, readingLang)
                      }
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserCheck className="w-5 h-5 text-slate-500" />
                  )}
                </div>

                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-[#0B2545] truncate">
                    {role === 'tourist'
                      ? activeConv.entityName
                      : formatAnonymizedName(activeConv.touristName, readingLang)}
                  </h3>
                  {role === 'entity' ? (
                    // Strictly the 5 allowed tourist fields ONLY
                    <p className="text-[11px] text-slate-600 flex flex-wrap items-center gap-1.5">
                      <span>{activeConv.touristCountry}</span>
                      <span>·</span>
                      <span className="font-bold uppercase">{activeConv.touristLanguage}</span>
                      <span>·</span>
                      <span className="tabular-nums font-semibold">
                        {activeConv.touristVisitsCount} {t.chat.visitsBadgeLabel}
                      </span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-600 truncate">
                      {activeConv.entityProvinceName}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center gap-1.5">
                  <Globe2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.chat.autoTranslateActive}</span>
                </span>
              </div>
            </div>

            {/* Privacy / Non-custody info bar */}
            <div className="px-4 py-2 bg-blue-50/70 border-b border-blue-100 text-[11px] text-[#0B2545] flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
              <span>
                {role === 'tourist' ? t.chat.privacyBadgeEntity : t.entityPanel.messagesPhaseNotice}
              </span>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40 max-h-[380px] sm:max-h-[420px]">
              {loadingMessages ? (
                <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-[#EA580C]" />
                  <span>NHIMY Chat...</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500 max-w-sm mx-auto">
                  {t.chat.emptyMessagesHint}
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderRole === role;
                  const showOrig = Boolean(showOriginalMap[msg.id]);
                  const translatedForReader = msg.translations?.[readingLang] || '';
                  const hasTranslation =
                    msg.translationStatus === 'translated' && Boolean(translatedForReader.trim());
                  const displayedText =
                    showOrig || !hasTranslation ? msg.originalText : translatedForReader;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-xs sm:text-sm space-y-2 shadow-2xs ${
                          isMine
                            ? 'bg-[#0B2545] text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm'
                        }`}
                      >
                        {/* Message Body */}
                        {displayedText && (
                          <p className="whitespace-pre-wrap leading-relaxed break-words">
                            {displayedText}
                          </p>
                        )}

                        {/* Attachment (Comprovativo) */}
                        {(() => {
                          const safeAttachmentUrl = sanitizeAttachmentDataUrl(msg.attachmentDataUrl);
                          if (!safeAttachmentUrl) return null;
                          return (
                            <div
                              className={`rounded-xl p-2.5 border ${
                                isMine
                                  ? 'bg-white/10 border-white/20'
                                  : 'bg-slate-50 border-slate-200'
                              } space-y-2`}
                            >
                              {msg.attachmentMimeType !== 'application/pdf' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLightboxImage({
                                      src: safeAttachmentUrl,
                                      name: msg.attachmentName || 'comprovativo',
                                    })
                                  }
                                  className="block w-full overflow-hidden rounded-lg cursor-pointer"
                                >
                                  <img
                                    src={safeAttachmentUrl}
                                    alt={msg.attachmentName || t.chat.attachedLabel}
                                    className="max-h-48 w-auto rounded-lg object-contain mx-auto"
                                  />
                                </button>
                              )}

                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="flex items-center gap-1.5 font-semibold truncate">
                                  <FileText className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                                  <span className="truncate">
                                    {msg.attachmentName || t.chat.attachedLabel}
                                  </span>
                                </span>

                                <a
                                  href={safeAttachmentUrl}
                                  download={msg.attachmentName || 'comprovativo'}
                                  className={`inline-flex items-center gap-1 font-bold underline shrink-0 ${
                                    isMine ? 'text-orange-300' : 'text-[#EA580C]'
                                  }`}
                                >
                                  <Download className="w-3 h-3" />
                                  <span>{t.chat.downloadReceiptBtn}</span>
                                </a>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Translation Badge / Original Toggle / Retry Error */}
                        {msg.originalText && msg.translationStatus === 'translated' && (
                          <div
                            className={`flex flex-wrap items-center justify-between gap-2 pt-1 border-t text-[10px] ${
                              isMine
                                ? 'border-white/15 text-slate-300'
                                : 'border-slate-100 text-slate-500'
                            }`}
                          >
                            <span>
                              {msg.originalLang.toUpperCase()} → {readingLang.toUpperCase()}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setShowOriginalMap((prev) => ({
                                  ...prev,
                                  [msg.id]: !prev[msg.id],
                                }))
                              }
                              className={`font-bold underline cursor-pointer ${
                                isMine ? 'text-orange-300' : 'text-[#0B2545]'
                              }`}
                            >
                              {showOrig ? t.chat.translatedToggle : t.chat.originalToggle}
                            </button>
                          </div>
                        )}

                        {msg.originalText && msg.translationStatus === 'error' && (
                          <div
                            className={`p-2 rounded-lg text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                              isMine
                                ? 'bg-amber-950/60 border border-amber-400/40 text-amber-200'
                                : 'bg-amber-50 border border-amber-200 text-amber-900'
                            }`}
                          >
                            <span className="flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {t.chat.translationErrorBadge}
                                {msg.translationError ? `: ${msg.translationError}` : ''}
                              </span>
                            </span>
                            <button
                              type="button"
                              disabled={retryingMsgId === msg.id}
                              onClick={() => void handleRetryTranslation(msg)}
                              className="font-bold underline cursor-pointer disabled:opacity-60"
                            >
                              {retryingMsgId === msg.id ? '...' : t.chat.retryTranslateBtn}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Timestamp & Read Receipt */}
                      <div className="mt-1 px-1 flex items-center gap-1.5 text-[10px] text-slate-400 tabular-nums">
                        <span>{formatClock(msg.createdAtMs)}</span>
                        {isMine && (
                          <span className="inline-flex items-center gap-0.5">
                            {msg.seenByRecipient ? (
                              <>
                                <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-700 font-semibold">
                                  {t.chat.seenLabel}{' '}
                                  {msg.seenAtMs ? formatClock(msg.seenAtMs) : ''}
                                </span>
                              </>
                            ) : (
                              <Check className="w-3 h-3 text-slate-400" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            {readOnly ? (
              <div className="p-3.5 sm:p-4 border-t border-amber-200 bg-amber-50/80 text-xs text-amber-950 flex items-center gap-2 font-medium">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  {readOnlyNotice ||
                    'Modo de leitura: completa os campos obrigatórios do perfil acima para enviar novas mensagens.'}
                </span>
              </div>
            ) : (
            <form
              onSubmit={handleSend}
              className="p-3 sm:p-4 border-t border-slate-200 bg-white space-y-2.5"
            >
              {role === 'tourist' && (
                <p className="text-[11px] text-slate-500">{t.chat.touristRoleNote}</p>
              )}

              {pendingAttachment && (
                <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 font-semibold text-[#0B2545] truncate">
                    <FileText className="w-4 h-4 text-[#EA580C] shrink-0" />
                    <span className="truncate">{pendingAttachment.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingAttachment(null)}
                    className="p-1 rounded-lg hover:bg-orange-100 text-slate-600 cursor-pointer"
                    aria-label={t.ext.chat.removeAttachmentAria}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {(attachmentError || sendError) && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{attachmentError || sendError}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                {role === 'tourist' && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handlePickAttachment}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      title={`${t.chat.attachReceiptLabel} (${t.chat.attachLimitHint})`}
                      className="h-11 px-3 rounded-xl border border-slate-200 hover:border-orange-300 hover:bg-orange-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Paperclip className="w-4 h-4 text-[#EA580C]" />
                      <span className="hidden sm:inline">{t.chat.attachReceiptLabel}</span>
                    </button>
                  </>
                )}

                <input
                  type="text"
                  maxLength={2000}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={t.chat.messagePlaceholder}
                  className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />

                <button
                  type="submit"
                  disabled={sending || (!draftText.trim() && !pendingAttachment)}
                  className="h-11 px-4 sm:px-5 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {sending ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">
                    {sending ? t.chat.sendingBtn : t.chat.sendBtn}
                  </span>
                </button>
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>
                  {t.chat.yourWritingLangLabel}: {readingLang.toUpperCase()}
                </span>
                {role === 'tourist' && <span>{t.chat.attachLimitHint}</span>}
              </div>
            </form>
            )}
          </>
        )}
      </div>

      {/* In-app image lightbox for receipt inspection */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="bg-white rounded-2xl p-4 max-w-2xl w-full space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-[#0B2545] truncate">
                {lightboxImage.name}
              </span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.name}
              className="max-h-[75vh] w-auto mx-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
