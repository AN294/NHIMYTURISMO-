import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CornerDownLeft,
  FileSpreadsheet,
  Handshake,
  LayoutDashboard,
  MessageSquareWarning,
  Search,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { normalizeSearchText } from '../../lib/trustScore';
import {
  CategorySlug,
  EntityProfileDoc,
  ModerationReportDoc,
  TouristProfileDoc,
} from '../../types';

export type CommandPaletteTab =
  | 'overview'
  | 'entities'
  | 'verifications'
  | 'moderation'
  | 'reports';

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  isLevel1: boolean;
  entities: EntityProfileDoc[];
  tourists: TouristProfileDoc[];
  reports: ModerationReportDoc[];
  categoryLabels: Record<CategorySlug, string>;
  onSelectTab: (tab: CommandPaletteTab, anchorId?: string) => void;
  onSelectEntity: (entity: EntityProfileDoc) => void;
  onSelectTourist: (tourist: TouristProfileDoc) => void;
  onSelectReport: (report: ModerationReportDoc) => void;
}

interface PaletteItem {
  id: string;
  group: 'tabs' | 'entities' | 'tourists' | 'reports';
  title: string;
  subtitle: string;
  badge?: string;
  searchBlob: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

export const AdminCommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  isLevel1,
  entities,
  tourists,
  reports,
  categoryLabels,
  onSelectTab,
  onSelectEntity,
  onSelectTourist,
  onSelectReport,
}) => {
  const { t, language } = useTranslation();
  const closeLabel = language === 'en' ? 'Close' : language === 'fr' ? 'Fermer' : 'Fechar';
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const items: PaletteItem[] = [
      {
        id: 'tab-overview',
        group: 'tabs',
        title: t.adminPanel.tabOverview,
        subtitle: 'overview',
        icon: LayoutDashboard,
        searchBlob: normalizeSearchText(`${t.adminPanel.tabOverview} overview dashboard inicio kpis`),
        run: () => onSelectTab('overview'),
      },
      {
        id: 'tab-entities',
        group: 'tabs',
        title: t.adminPanel.tabEntities,
        subtitle: 'entities',
        badge: String(entities.length),
        icon: Building2,
        searchBlob: normalizeSearchText(`${t.adminPanel.tabEntities} entities entidades empresas trust score`),
        run: () => onSelectTab('entities'),
      },
      {
        id: 'tab-verifications',
        group: 'tabs',
        title: t.adminPanel.tabVerifications,
        subtitle: 'verifications',
        icon: CheckCircle2,
        searchBlob: normalizeSearchText(`${t.adminPanel.tabVerifications} verifications verificacoes selos gps`),
        run: () => onSelectTab('verifications'),
      },
      {
        id: 'tab-moderation',
        group: 'tabs',
        title: t.adminPanel.tabModeration,
        subtitle: 'moderation',
        badge: String(reports.length),
        icon: MessageSquareWarning,
        searchBlob: normalizeSearchText(`${t.adminPanel.tabModeration} moderation denuncias reports moderacao`),
        run: () => onSelectTab('moderation'),
      },
      {
        id: 'tab-reports',
        group: 'tabs',
        title: t.adminPanel.tabReports,
        subtitle: 'reports',
        icon: FileSpreadsheet,
        searchBlob: normalizeSearchText(`${t.adminPanel.tabReports} reports relatorios export csv json`),
        run: () => onSelectTab('reports'),
      },
      {
        id: 'shortcut-partners',
        group: 'tabs',
        title: t.ext.adminPanel.cmdPartnersShortcut,
        subtitle: 'overview · partners',
        icon: Handshake,
        searchBlob: normalizeSearchText(`${t.ext.adminPanel.cmdPartnersShortcut} parceiros partners`),
        run: () => onSelectTab('overview', 'admin-partners-section'),
      },
    ];

    if (isLevel1) {
      items.push({
        id: 'shortcut-team',
        group: 'tabs',
        title: t.ext.adminPanel.cmdTeamShortcut,
        subtitle: 'overview · level 1',
        icon: ShieldAlert,
        searchBlob: normalizeSearchText(
          `${t.ext.adminPanel.cmdTeamShortcut} team equipa auditoria convites adminInvites 2fa`
        ),
        run: () => onSelectTab('overview', 'admin-level1-section'),
      });
    }

    for (const ent of entities) {
      const provName =
        ANGOLA_PROVINCES.find((p) => p.id === ent.primaryProvinceId)?.name ||
        ent.primaryProvinceId;
      const catLabel = categoryLabels[ent.category] || ent.category;
      items.push({
        id: `entity-${ent.id}`,
        group: 'entities',
        title: ent.name,
        subtitle: [catLabel, provName, ent.municipality, ent.entityEmail].filter(Boolean).join(' · '),
        badge: ent.badgeStatus === 'active' ? t.adminPanel.badgeActive : t.adminPanel.badgePending,
        icon: Building2,
        searchBlob: normalizeSearchText(
          `${ent.name} ${provName} ${ent.primaryProvinceId} ${catLabel} ${ent.category} ${ent.municipality || ''} ${ent.entityEmail || ''}`
        ),
        run: () => onSelectEntity(ent),
      });
    }

    for (const tr of tourists) {
      items.push({
        id: `tourist-${tr.uid}`,
        group: 'tourists',
        title: tr.fullName || tr.uid,
        subtitle: `${tr.country || '—'} · ${tr.uid}`,
        badge: `${tr.visitsCount ?? 0} ${t.ext.adminPanel.totalTouristVisitsSuffix}`,
        icon: User,
        searchBlob: normalizeSearchText(`${tr.fullName || ''} ${tr.country || ''} ${tr.uid}`),
        run: () => onSelectTourist(tr),
      });
    }

    for (const rep of reports) {
      items.push({
        id: `report-${rep.id}`,
        group: 'reports',
        title: rep.targetEntityName || rep.targetEntityId,
        subtitle: `${rep.reporterLabel || '—'} · ${rep.reason}`,
        badge: rep.status,
        icon: MessageSquareWarning,
        searchBlob: normalizeSearchText(
          `${rep.targetEntityName} ${rep.targetEntityId} ${rep.reporterLabel} ${rep.reason} ${rep.status}`
        ),
        run: () => onSelectReport(rep),
      });
    }

    return items;
  }, [entities, tourists, reports, categoryLabels, isLevel1, t, onSelectTab, onSelectEntity, onSelectTourist, onSelectReport]);

  const filteredItems = useMemo(() => {
    const q = normalizeSearchText(query);
    if (!q) {
      // Initial view: all tabs + first 6 entities + first 4 tourists + first 4 reports
      return [
        ...allItems.filter((i) => i.group === 'tabs'),
        ...allItems.filter((i) => i.group === 'entities').slice(0, 6),
        ...allItems.filter((i) => i.group === 'tourists').slice(0, 4),
        ...allItems.filter((i) => i.group === 'reports').slice(0, 4),
      ];
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    return allItems
      .filter((item) => tokens.every((tok) => item.searchBlob.includes(tok)))
      .slice(0, 30);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filteredItems.length === 0
            ? 0
            : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      } else if (e.key === 'Enter') {
        const chosen = filteredItems[activeIndex];
        if (chosen) {
          e.preventDefault();
          chosen.run();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, filteredItems, activeIndex, onClose]);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-palette-idx="${activeIndex}"]`);
    if (el && 'scrollIntoView' in el) {
      (el as HTMLElement).scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  if (!open) return null;

  const groupLabels: Record<PaletteItem['group'], string> = {
    tabs: t.ext.adminPanel.cmdGroupTabs,
    entities: t.ext.adminPanel.cmdGroupEntities,
    tourists: t.ext.adminPanel.cmdGroupTourists,
    reports: t.ext.adminPanel.cmdGroupReports,
  };

  let lastGroup: PaletteItem['group'] | null = null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-[10vh] px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.ext.adminPanel.cmdTitle}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-3">
          <Search className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls="admin-command-palette-listbox"
            aria-autocomplete="list"
            aria-activedescendant={
              filteredItems[activeIndex] ? `palette-opt-${filteredItems[activeIndex].id}` : undefined
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.ext.adminPanel.cmdPlaceholder}
            className="flex-1 text-sm text-[#0B2545] placeholder:text-slate-500 outline-none bg-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            aria-label={closeLabel}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div
          ref={listRef}
          id="admin-command-palette-listbox"
          role="listbox"
          aria-label={t.ext.adminPanel.cmdTitle}
          className="overflow-y-auto flex-1 p-2 space-y-1"
        >
          {filteredItems.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-slate-600" role="status">
              {t.ext.adminPanel.cmdNoResults}
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIndex;
              const showHeader = item.group !== lastGroup;
              lastGroup = item.group;
              return (
                <React.Fragment key={item.id}>
                  {showHeader && (
                    <div
                      role="presentation"
                      className="px-3 pt-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-600"
                    >
                      {groupLabels[item.group]}
                    </div>
                  )}
                  <button
                    id={`palette-opt-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-palette-idx={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      item.run();
                      onClose();
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#0B2545] text-white' : 'text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-[#EA580C]' : 'text-slate-500'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.title}</div>
                        <div
                          className={`text-[11px] truncate ${
                            isSelected ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.badge && (
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            isSelected
                              ? 'bg-white/15 text-orange-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                      {isSelected && <CornerDownLeft className="w-3.5 h-3.5 text-orange-300" />}
                    </div>
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="font-semibold">{t.ext.adminPanel.cmdKeyboardHint}</span>
          <span className="truncate max-w-md">{t.ext.adminPanel.cmdTouristPrivacyNote}</span>
        </div>
      </div>
    </div>
  );
};
