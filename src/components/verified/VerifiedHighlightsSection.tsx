import React, { useState } from 'react';
import { useTranslation } from '../../i18n';
import { getLocalizedProvince, getLocalizedSampleVerified } from '../../i18n/angolaTranslations';
import { useGps } from '../../contexts/GpsContext';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import { ANGOLA_PROVINCES, SAMPLE_VERIFIED_PREVIEW } from '../../data/angolaData';
import { CategorySlug, VerifiedEntity } from '../../types';
import { ShieldCheck, MapPin, MessageSquare, Star, Eye, ShieldAlert, X } from 'lucide-react';

interface VerifiedHighlightsSectionProps {
  onOpenGps: (entity: VerifiedEntity) => void;
  onOpenChat: (entity: VerifiedEntity) => void;
  onOpenEntity?: (entityId: string) => void;
  selectedCategoryFilter?: CategorySlug | 'all';
  onClearCategoryFilter?: () => void;
}

export const VerifiedHighlightsSection: React.FC<VerifiedHighlightsSectionProps> = ({
  onOpenGps,
  onOpenChat,
  onOpenEntity,
  selectedCategoryFilter = 'all',
  onClearCategoryFilter,
}) => {
  const { language, t } = useTranslation();
  const { publicMapEntities, getEntityReviewStats } = useGps();
  const { authUser: adminAuthUser, adminMember } = useAdminAuth();
  const isAdminSignedIn = Boolean(
    adminAuthUser && adminAuthUser.emailVerified && adminMember && !adminMember.isBlocked
  );
  const numberLocale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';

  // Real database verified entities from Firestore publicEntities
  const realDatabaseEntities: VerifiedEntity[] = publicMapEntities
    .filter((e) => e.isFirestoreBacked && e.verifiedBadge && e.isActive)
    .map((ent) => {
      const rawProv = ANGOLA_PROVINCES.find(
        (p) =>
          p.id.toLowerCase() === ent.primaryProvinceId.toLowerCase() ||
          p.name.toLowerCase() === ent.primaryProvinceId.toLowerCase()
      );
      const provName = rawProv ? getLocalizedProvince(rawProv, language).name : ent.primaryProvinceId;
      const stats = getEntityReviewStats(ent.id);
      const priceUnitKey =
        ent.category === 'hoteis' || ent.category === 'alojamentos'
          ? t.ext.verified.unitPerNight
          : ent.category === 'saude'
            ? ent.healthSubcategory === 'ambulancia'
              ? t.ext.health.unitPerCall
              : t.ext.health.unitPerService
            : t.ext.verified.unitPerPerson;

      return {
        id: ent.id,
        name: ent.name,
        category: ent.category,
        province: provName,
        municipality: ent.municipality || rawProv?.capital || provName,
        referencePoint: ent.referencePoint || '',
        entrancePhotoUrl:
          ent.entrancePhotoUrl ||
          rawProv?.imageUrl ||
          '/images/namibe_angola_desert_coast_1794501542090.jpg',
        verifiedBadge: ent.verifiedBadge,
        rating: stats.averageRating,
        reviewsCount: stats.count,
        priceEstimateAoa: ent.basePriceAoa || 0,
        priceUnitKey,
        hasGps: ent.hasValidGps,
        latitude: ent.latitude,
        longitude: ent.longitude,
        ownerUid: ent.ownerUid,
        avgResponseMinutes: ent.avgResponseMinutes,
        responseCount: ent.responseCount,
      };
    });

  // Demo preview mode is strictly reserved for authenticated administrators
  const [showPreview, setShowPreview] = useState(false);
  const effectiveShowPreview = isAdminSignedIn && showPreview;

  const baseEntities = effectiveShowPreview
    ? SAMPLE_VERIFIED_PREVIEW.map((item) => getLocalizedSampleVerified(item, language))
    : realDatabaseEntities;

  const displayedEntities =
    selectedCategoryFilter === 'all'
      ? baseEntities
      : baseEntities.filter((e) => e.category === selectedCategoryFilter);

  const filterLabel =
    selectedCategoryFilter === 'hoteis'
      ? t.categories.hoteis
      : selectedCategoryFilter === 'alojamentos'
        ? t.categories.alojamentos
        : selectedCategoryFilter === 'guias'
          ? t.categories.guias
          : selectedCategoryFilter === 'restaurantes'
            ? t.categories.restaurantes
            : selectedCategoryFilter === 'saude'
              ? t.categories.saude
              : selectedCategoryFilter === 'transportes_experiencias'
                ? t.categories.transportes
                : null;

  return (
    <section id="verified-section" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#EA580C] bg-orange-100/70 px-3 py-1 rounded-full flex items-center gap-1.5 w-fit">
              <ShieldCheck className="w-3.5 h-3.5 text-[#EA580C]" />
              {t.verified.badge}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B2545] tracking-tight mt-3 mb-2">
              {t.verified.title}
            </h2>
            <p className="text-slate-600 max-w-2xl text-base sm:text-lg">
              {t.verified.subtitle}
            </p>
          </div>

          {/* Toggle to inspect verified card preview */}
          <div className="flex flex-wrap items-center gap-3">
            {filterLabel && onClearCategoryFilter && (
              <button
                onClick={onClearCategoryFilter}
                className="px-3.5 py-2 rounded-xl border border-orange-300 bg-orange-50 hover:bg-orange-100 text-xs font-bold text-[#EA580C] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>{filterLabel}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {isAdminSignedIn && (
              <button
                type="button"
                onClick={() => setShowPreview((prev) => !prev)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Eye className="w-4 h-4 text-[#EA580C]" />
                <span>
                  {effectiveShowPreview ? t.ext.verified.hidePreview : t.verified.previewBadgeToggle}
                </span>
              </button>
            )}

            {onOpenEntity && (realDatabaseEntities.length > 0 || effectiveShowPreview) && (
              <button
                type="button"
                onClick={() =>
                  onOpenEntity(realDatabaseEntities[0]?.id || 'hotel-praia-morena')
                }
                className="px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>
                  {t.entityPage.viewEntityBtn}:{' '}
                  {realDatabaseEntities[0]?.name || 'Hotel Praia Morena'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Real Database Content or Elegant Empty State */}
        {displayedEntities.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-10 sm:p-14 text-center max-w-3xl mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center mx-auto mb-5 shadow-sm">
              <ShieldAlert className="w-8 h-8" />
            </div>
            
            <h3 className="text-2xl font-bold text-[#0B2545] mb-3">
              {t.verified.emptyTitle}
            </h3>
            
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl mx-auto mb-6">
              {t.verified.emptyDesc}
            </p>

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-xs flex-wrap justify-center">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{t.ext.verified.nonNegotiableRuleTitle}</span>
              {isAdminSignedIn && (
                <>
                  <span className="text-slate-400">·</span>
                  <button
                    type="button"
                    onClick={() => setShowPreview(true)}
                    className="text-[#EA580C] hover:underline font-bold cursor-pointer"
                  >
                    {t.ext.verified.clickToPreviewCards}
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {effectiveShowPreview && (
              <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-3 text-xs text-amber-800 flex items-center justify-between">
                <span>{t.ext.verified.demoWarningText}</span>
                <button
                  type="button"
                  onClick={() => setShowPreview(false)}
                  className="font-bold underline ml-4 cursor-pointer shrink-0"
                >
                  {t.ext.verified.backToRealEmptyState}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {displayedEntities.map((entity) => (
                <div
                  key={entity.id}
                  className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col justify-between group"
                >
                  <div>
                    {/* Image Container with Verified Badge Overlay */}
                    <div className="relative aspect-4/3 w-full bg-slate-100 overflow-hidden">
                      <img
                        src={entity.entrancePhotoUrl}
                        alt={entity.name}
                        width={800}
                        height={600}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      
                      {/* Selo NHIMY VERIFICADO */}
                      <div className="absolute top-3 left-3 bg-[#0B2545]/90 backdrop-blur-md text-white text-xs font-extrabold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-md border border-white/20">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>{t.verified.verifiedBadgeLabel}</span>
                      </div>

                      {/* Category Tag */}
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md text-slate-800 text-[11px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">
                        {entity.province}
                      </div>

                      {/* Verified Door GPS Badge */}
                      <div className="absolute bottom-3 left-3 bg-emerald-900/80 backdrop-blur-md text-emerald-100 text-[11px] font-semibold px-2.5 py-1 rounded-md flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-400" />
                        <span>{t.verified.doorGpsVerified}</span>
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <h4 className="text-lg font-bold text-slate-900 group-hover:text-[#EA580C] transition-colors">
                          {entity.name}
                        </h4>
                        
                        {/* Rating */}
                        <div className="flex items-center gap-1 text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{entity.rating.toFixed(1)}</span>
                          <span className="text-slate-400">({entity.reviewsCount})</span>
                        </div>
                      </div>

                      {/* Location & Reference Point */}
                      <div className="text-xs text-slate-500 mb-3 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mt-0.5" />
                        <span>
                          <strong>{entity.municipality}, {entity.province}</strong> — {entity.referencePoint}
                        </span>
                      </div>

                      {/* Price in Kwanzas (Kz) */}
                      <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between">
                        <span className="text-xs text-slate-500">
                          {t.verified.fromPrice}
                        </span>
                        <div className="text-right">
                          <span className="text-base font-extrabold text-[#0B2545] tabular-nums">
                            {entity.priceEstimateAoa.toLocaleString(numberLocale)} Kz
                          </span>
                          <span className="text-xs text-slate-500 ml-1">
                            / {entity.priceUnitKey}
                          </span>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Actions: GPS, Chat & Ver Página */}
                  <div className="p-5 pt-0 space-y-2.5">
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => onOpenGps(entity)}
                        className="w-full py-2.5 px-3 rounded-xl border border-slate-200 hover:border-orange-300 hover:bg-orange-50/50 text-slate-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>{t.verified.viewGps}</span>
                      </button>

                      <button
                        onClick={() => onOpenChat(entity)}
                        className="w-full py-2.5 px-3 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-orange-400" />
                        <span>{t.verified.contactBtn}</span>
                      </button>
                    </div>
                    {onOpenEntity && (
                      <button
                        onClick={() => {
                          if (!effectiveShowPreview) {
                            onOpenEntity(entity.id);
                            return;
                          }
                          const targetId =
                            entity.category === 'alojamentos'
                              ? 'casa-caotinha-benguela'
                              : entity.category === 'guias'
                                ? 'guia-mateus-benguela'
                                : entity.category === 'restaurantes'
                                  ? 'rest-sabor-restinga'
                                  : entity.category === 'transportes_experiencias'
                                    ? 'transp-costa-sul'
                                    : entity.category === 'saude'
                                      ? 'saude-clinica-namibe'
                                      : 'hotel-praia-morena';
                          onOpenEntity(targetId);
                        }}
                        className="w-full py-2 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#EA580C] border border-orange-200 text-xs font-bold transition-colors cursor-pointer"
                      >
                        {t.entityPage.viewEntityBtn}
                      </button>
                    )}
                  </div>

                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </section>
  );
};
