import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { ExternalLink, Handshake } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  getLocalizedGroupName,
  getLocalizedPartnerDescription,
  hasValidPartnerLogo,
} from '../../lib/partnerHelpers';
import { useTranslation } from '../../i18n';
import { PartnerDoc, PartnerGroupDoc } from '../../types';
import { sanitizeExternalHttpUrl } from '../../lib/urlSafety';

const PARTNERS_CACHE_KEY = 'nhimy_public_partners_cache_v1';
const PARTNERS_CACHE_TTL_MS = 5 * 60 * 1000;
const PARTNERS_REFRESH_EVENT = 'nhimy:refresh-partners';

export function invalidatePartnersCache(): void {
  try {
    localStorage.removeItem(PARTNERS_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PARTNERS_REFRESH_EVENT));
  }
}

export const SponsorsSection: React.FC = () => {
  const { t, language } = useTranslation();
  const [groups, setGroups] = useState<PartnerGroupDoc[]>([]);
  const [partners, setPartners] = useState<PartnerDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});

  const loadPartners = useCallback(async (force = false) => {
    if (!force) {
      try {
        const raw = localStorage.getItem(PARTNERS_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            ts: number;
            groups?: PartnerGroupDoc[];
            partners?: PartnerDoc[];
          };
          if (parsed && Date.now() - parsed.ts < PARTNERS_CACHE_TTL_MS) {
            if (Array.isArray(parsed.groups)) setGroups(parsed.groups);
            if (Array.isArray(parsed.partners)) setPartners(parsed.partners);
            setLoading(false);
            return;
          }
        }
      } catch {
        // ignore parse errors
      }
    }

    try {
      const [grpSnap, partSnap] = await Promise.all([
        getDocs(query(collection(db, 'partnerGroups'), limit(40))),
        getDocs(query(collection(db, 'partners'), where('isActive', '==', true), limit(100))),
      ]);

      const groupList = grpSnap.docs
        .map((d) => ({ ...(d.data() as Omit<PartnerGroupDoc, 'id'>), id: d.id }))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.namePt.localeCompare(b.namePt));
      const partnerList = partSnap.docs
        .map((d) => ({ ...(d.data() as Omit<PartnerDoc, 'id'>), id: d.id }))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));

      setGroups(groupList);
      setPartners(partnerList);
      try {
        localStorage.setItem(
          PARTNERS_CACHE_KEY,
          JSON.stringify({ ts: Date.now(), groups: groupList, partners: partnerList })
        );
      } catch {
        // ignore storage quota
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'partners');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPartners(false);
    const onRefresh = () => {
      void loadPartners(true);
    };
    window.addEventListener(PARTNERS_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(PARTNERS_REFRESH_EVENT, onRefresh);
  }, [loadPartners]);

  const visibleGroups = useMemo(() => {
    const validActivePartners = partners.filter(
      (p) => p.isActive === true && hasValidPartnerLogo(p.logoUrl) && !brokenLogos[p.id]
    );

    return groups
      .map((group) => {
        const groupPartners = validActivePartners
          .filter((p) => p.groupId === group.id)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));
        return {
          group,
          partners: groupPartners,
        };
      })
      .filter((entry) => entry.partners.length > 0);
  }, [groups, partners, brokenLogos]);

  return (
    <section id="sponsors-section" className="py-16 bg-white border-t border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-extrabold uppercase tracking-widest text-slate-400">
            {t.sponsors.badge}
          </span>
          <h3 className="text-xl sm:text-2xl font-bold text-[#0B2545] mt-1 mb-2">
            {t.sponsors.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500">{t.sponsors.subtitle}</p>
        </div>

        {/* Dynamic Multi-Group Partners */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-36 rounded-2xl border border-slate-200/70 bg-slate-50 animate-pulse"
              />
            ))}
          </div>
        ) : visibleGroups.length === 0 ? (
          <div className="max-w-xl mx-auto p-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 text-center space-y-2">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center mx-auto text-[#0B2545]">
              <Handshake className="w-5 h-5 text-[#EA580C]" />
            </div>
            <h4 className="text-sm font-bold text-[#0B2545]">{t.ext.sponsors.emptyTitle}</h4>
            <p className="text-xs text-slate-500">{t.ext.sponsors.emptyDesc}</p>
          </div>
        ) : (
          <div className="space-y-10">
            {visibleGroups.map(({ group, partners: groupPartners }) => {
              const groupTitle = getLocalizedGroupName(group, language);
              return (
                <div key={group.id} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C] shrink-0">
                      {t.ext.sponsors.groupBadgePrefix} · {groupTitle}
                    </span>
                    <div className="h-px flex-1 bg-slate-200/80" />
                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                      {groupPartners.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                    {groupPartners.map((partner) => {
                      const desc = getLocalizedPartnerDescription(partner, language);
                      const safeSiteUrl = sanitizeExternalHttpUrl(partner.websiteUrl);
                      const cardContent = (
                        <>
                          <div className="w-20 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden p-2 shadow-2xs mb-3 group-hover:border-orange-300 transition-colors">
                            <img
                              src={partner.logoUrl}
                              alt={partner.name}
                              width={120}
                              height={96}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenLogos((prev) => ({ ...prev, [partner.id]: true }))
                              }
                              className="max-w-full max-h-full object-contain"
                            />
                          </div>
                          <h4 className="text-xs sm:text-sm font-bold text-[#0B2545] leading-snug">
                            {partner.name}
                          </h4>
                          <span className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                            {desc}
                          </span>
                          {safeSiteUrl && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#EA580C] mt-2 group-hover:underline">
                              <span>{t.ext.sponsors.visitSiteBtn}</span>
                              <ExternalLink className="w-3 h-3" />
                            </span>
                          )}
                        </>
                      );

                      return safeSiteUrl ? (
                        <a
                          key={partner.id}
                          href={safeSiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-5 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 hover:border-orange-200 transition-colors flex flex-col items-center justify-center text-center group"
                        >
                          {cardContent}
                        </a>
                      ) : (
                        <div
                          key={partner.id}
                          className="p-5 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 transition-colors flex flex-col items-center justify-center text-center group"
                        >
                          {cardContent}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
