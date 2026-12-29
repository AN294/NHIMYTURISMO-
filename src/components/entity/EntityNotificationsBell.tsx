import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  CalendarCheck,
  CheckCheck,
  MapPin,
  Star,
  X,
} from 'lucide-react';
import type { EntityNotificationItem } from '../../lib/entityFaseCHelpers';
import { useTranslation } from '../../i18n';
import type { Language } from '../../types';

interface EntityNotificationsBellProps {
  notifications: EntityNotificationItem[];
  readIds: string[];
  isStaffMember: boolean;
  onMarkRead: (id: string) => void;
  onMarkAllRead: (ids: string[]) => void;
  onNavigateToTab: (tab: EntityNotificationItem['targetTab']) => void;
}

const COPY: Record<
  Language,
  {
    ariaBell: (unread: number) => string;
    dialogAria: string;
    title: (n: number) => string;
    unreadLabel: (n: number) => string;
    allUpToDate: string;
    staffScope: string;
    markAll: string;
    closeAria: string;
    empty: string;
    unreadDotAria: string;
    markRead: string;
    openAction: string;
  }
> = {
  pt: {
    ariaBell: (u) => `Notificações${u > 0 ? ` (${u} não lidas)` : ''}`,
    dialogAria: 'Centro de notificações',
    title: (n) => `Notificações (${n})`,
    unreadLabel: (n) => `${n} não lida(s)`,
    allUpToDate: 'Tudo atualizado',
    staffScope: ' · Âmbito operacional',
    markAll: 'Marcar todas',
    closeAria: 'Fechar notificações',
    empty: 'Nenhuma notificação real registada neste momento.',
    unreadDotAria: 'Não lida',
    markRead: 'Marcar lida',
    openAction: 'Abrir →',
  },
  en: {
    ariaBell: (u) => `Notifications${u > 0 ? ` (${u} unread)` : ''}`,
    dialogAria: 'Notifications center',
    title: (n) => `Notifications (${n})`,
    unreadLabel: (n) => `${n} unread`,
    allUpToDate: 'All caught up',
    staffScope: ' · Operational scope',
    markAll: 'Mark all read',
    closeAria: 'Close notifications',
    empty: 'No real notifications recorded right now.',
    unreadDotAria: 'Unread',
    markRead: 'Mark read',
    openAction: 'Open →',
  },
  fr: {
    ariaBell: (u) => `Notifications${u > 0 ? ` (${u} non lues)` : ''}`,
    dialogAria: 'Centre de notifications',
    title: (n) => `Notifications (${n})`,
    unreadLabel: (n) => `${n} non lue(s)`,
    allUpToDate: 'Tout est à jour',
    staffScope: ' · Périmètre opérationnel',
    markAll: 'Tout marquer lu',
    closeAria: 'Fermer les notifications',
    empty: 'Aucune notification réelle enregistrée pour le moment.',
    unreadDotAria: 'Non lue',
    markRead: 'Marquer lue',
    openAction: 'Ouvrir →',
  },
};

export const EntityNotificationsBell: React.FC<EntityNotificationsBellProps> = ({
  notifications,
  readIds,
  isStaffMember,
  onMarkRead,
  onMarkAllRead,
  onNavigateToTab,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const bellBtnRef = useRef<HTMLButtonElement>(null);

  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const unreadItems = useMemo(
    () => notifications.filter((item) => !readSet.has(item.id)),
    [notifications, readSet]
  );
  const unreadCount = unreadItems.length;

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        bellBtnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const renderIcon = (item: EntityNotificationItem) => {
    switch (item.kind) {
      case 'badge_active':
      case 'badge_expiring':
      case 'badge_expired':
        return (
          <Award
            className={`w-4 h-4 shrink-0 ${
              item.severity === 'danger'
                ? 'text-rose-600'
                : item.severity === 'warning'
                  ? 'text-amber-600'
                  : 'text-emerald-600'
            }`}
          />
        );
      case 'gps_confirmed':
      case 'gps_invalid':
        return (
          <MapPin
            className={`w-4 h-4 shrink-0 ${
              item.severity === 'success' ? 'text-emerald-600' : 'text-amber-600'
            }`}
          />
        );
      case 'booking_new':
        return <CalendarCheck className="w-4 h-4 shrink-0 text-[#EA580C]" />;
      case 'review_new':
        return <Star className="w-4 h-4 shrink-0 text-amber-500 fill-amber-400" />;
      case 'guide_request':
        return <Bell className="w-4 h-4 shrink-0 text-[#0B2545]" />;
      default:
        return <AlertTriangle className="w-4 h-4 shrink-0 text-slate-500" />;
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={bellBtnRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={c.ariaBell(unreadCount)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls="entity-notifications-dialog"
        className="relative px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center gap-1.5 cursor-pointer transition-colors"
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-black flex items-center justify-center tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          id="entity-notifications-dialog"
          role="dialog"
          aria-label={c.dialogAria}
          className="fixed inset-x-3 top-24 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden"
        >
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-extrabold text-[#0B2545] uppercase tracking-wider">
                {c.title(notifications.length)}
              </h3>
              <p className="text-[11px] text-slate-500">
                {unreadCount > 0 ? c.unreadLabel(unreadCount) : c.allUpToDate}
                {isStaffMember ? c.staffScope : ''}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => onMarkAllRead(notifications.map((n) => n.id))}
                  className="px-2.5 py-1 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-3 h-3" />
                  <span>{c.markAll}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={c.closeAria}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">{c.empty}</div>
            ) : (
              notifications.map((item) => {
                const isRead = readSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 text-xs transition-colors ${
                      isRead ? 'bg-white' : 'bg-orange-50/50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5">{renderIcon(item)}</div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (!isRead) onMarkRead(item.id);
                              onNavigateToTab(item.targetTab);
                              setOpen(false);
                            }}
                            className="text-left font-extrabold text-[#0B2545] hover:text-[#EA580C] cursor-pointer leading-snug"
                          >
                            {item.title}
                          </button>
                          {!isRead && (
                            <span
                              className="w-2 h-2 rounded-full bg-[#EA580C] shrink-0 mt-1"
                              aria-label={c.unreadDotAria}
                            />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed break-words">
                          {item.message}
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px]">
                          <span className="text-slate-600 font-semibold tabular-nums">
                            {item.timestampLabel}
                          </span>
                          <div className="flex items-center gap-2">
                            {!isRead && (
                              <button
                                type="button"
                                onClick={() => onMarkRead(item.id)}
                                className="font-bold text-slate-600 hover:text-[#0B2545] cursor-pointer"
                              >
                                {c.markRead}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (!isRead) onMarkRead(item.id);
                                onNavigateToTab(item.targetTab);
                                setOpen(false);
                              }}
                              className="font-bold text-[#EA580C] hover:underline cursor-pointer"
                            >
                              {c.openAction}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
