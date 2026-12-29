import { useEffect, useState, type ReactNode } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { useGps } from './contexts/GpsContext';
import { useTranslation } from './i18n';
import { Navbar } from './components/layout/Navbar';
import { HeroSection } from './components/hero/HeroSection';
import { SearchBar } from './components/search/SearchBar';
import { TouristJourney } from './components/journey/TouristJourney';
import { ProvincesMapSection } from './components/provinces/ProvincesMapSection';
import { CategoriesSection } from './components/categories/CategoriesSection';
import { VerifiedHighlightsSection } from './components/verified/VerifiedHighlightsSection';
import { TestimonialsSection } from './components/testimonials/TestimonialsSection';
import { SponsorsSection } from './components/sponsors/SponsorsSection';
import { Footer } from './components/layout/Footer';

// Province Page View (Tela 2), Entity Page View (Tela 3), Entity Panel (Tela 4), Tourist Area (Tela 5), & Admin Panel (Tela 6)
import { ProvincePageView } from './views/province/ProvincePageView';
import { EntityPageView } from './views/entity/EntityPageView';
import { EntityDashboardView } from './views/entityPanel/EntityDashboardView';
import { TouristDashboardView } from './views/touristArea/TouristDashboardView';
import { AdminDashboardView } from './views/adminPanel/AdminDashboardView';
import { UnifiedLoginView } from './views/auth/UnifiedLoginView';
import { EntityInviteAcceptView } from './views/auth/EntityInviteAcceptView';

// Modals
import { SosModal } from './components/modals/SosModal';
import { JoinEntityModal } from './components/modals/JoinEntityModal';
import { LegalModal, type LegalTab } from './components/modals/LegalModal';
import { GuideModal } from './components/modals/GuideModal';
import { GpsModal } from './components/modals/GpsModal';
import { ChatNoticeModal } from './components/modals/ChatNoticeModal';
import { BookingNoticeModal } from './components/modals/BookingNoticeModal';
import { TEST_ENTITIES_DETAIL } from './data/entityDetailsData';
import { ANGOLA_PROVINCES } from './data/angolaData';
import { recordAnonymousSearch } from './lib/searchTelemetry';
import {
  BookingTargetPayload,
  CategorySlug,
  ChatTargetEntity,
  EntityDetailRecord,
  VerifiedEntity,
} from './types';

function MapsShell({ children }: { children: ReactNode }) {
  const { mapsApiKey, mapsQuotaExceeded, isOnline, forceLowBandwidthMode } = useGps();
  const { language, t } = useTranslation();

  const canUseOnlineMaps = Boolean(
    mapsApiKey && isOnline && !mapsQuotaExceeded && !forceLowBandwidthMode
  );

  const content = (
    <>
      {mapsQuotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-50 border-b border-amber-300 px-4 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2 shadow-sm"
        >
          <span>{t.gps.mapsQuotaBanner}</span>
          <a
            href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold underline text-amber-900 hover:text-amber-700"
          >
            {t.gps.mapsQuotaHowToFix}
          </a>
        </div>
      )}
      {children}
    </>
  );

  if (!canUseOnlineMaps) {
    return content;
  }

  return (
    <APIProvider
      apiKey={mapsApiKey}
      language={language}
      region="AO"
      libraries={['marker', 'routes', 'places']}
    >
      {content}
    </APIProvider>
  );
}

export default function App() {
  const { t } = useTranslation();
  const { publicMapEntities } = useGps();
  // Navigation view state: 'home', 'province', 'entity', 'entity-panel', 'tourist-area', 'admin-panel', or 'login'
  const [currentView, setCurrentView] = useState<
    | 'home'
    | 'province'
    | 'entity'
    | 'entity-panel'
    | 'tourist-area'
    | 'admin-panel'
    | 'login'
    | 'entity-invite'
  >(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('view') === 'entity-invite' && params.get('token')) {
        return 'entity-invite';
      }
      if (params.get('view') === 'login') return 'login';
      if (params.get('view') === 'admin' || params.get('invite')) return 'admin-panel';
      const prov = params.get('province');
      if (prov && ANGOLA_PROVINCES.some((p) => p.id === prov)) return 'province';
    }
    return 'home';
  });
  const [entityInviteToken] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('token') || '';
    }
    return '';
  });
  const [activeProvinceId, setActiveProvinceId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const prov = new URLSearchParams(window.location.search).get('province');
      if (prov && ANGOLA_PROVINCES.some((p) => p.id === prov)) return prov;
    }
    return 'namibe';
  });
  const [searchProvinceId, setSearchProvinceId] = useState<string>('');
  const [selectedSearchDate, setSelectedSearchDate] = useState<string>('');
  const [provinceInitialCategory, setProvinceInitialCategory] = useState<string>('all');
  const [highlightCategoryFilter, setHighlightCategoryFilter] = useState<CategorySlug | 'all'>('all');
  const [activeEntityId, setActiveEntityId] = useState<string>('hotel-praia-morena');
  const [previewEntityOverride, setPreviewEntityOverride] = useState<EntityDetailRecord | null>(null);

  // Modal states
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalTab | null>(() => {
    if (typeof window !== 'undefined') {
      if (window.location.hash === '#terms') return 'terms';
      if (window.location.hash === '#privacy') return 'privacy';
    }
    return null;
  });
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [gpsModalOpen, setGpsModalOpen] = useState(false);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  // Active selected entity or GPS coordinate state
  const [selectedEntityForModal, setSelectedEntityForModal] = useState<VerifiedEntity | null>(null);
  const [chatTarget, setChatTarget] = useState<ChatTargetEntity | null>(null);
  const [bookingTarget, setBookingTarget] = useState<BookingTargetPayload | null>(null);

  useEffect(() => {
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${window.location.pathname}`;
    const ogImageUrl = `${origin}/og-image.jpg`;

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const setMeta = (selector: string, attr: 'property' | 'name', key: string, content: string) => {
      let tag = document.querySelector<HTMLMetaElement>(selector);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.content = content;
    };

    setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMeta('meta[property="og:image"]', 'property', 'og:image', ogImageUrl);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', ogImageUrl);
  }, []);

  const scrollToSection = (sectionId: string) => {
    if (currentView !== 'home') {
      setCurrentView('home');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return;
    }

    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSearch = (params: { provinceId: string; categorySlug: string; date: string }) => {
    void recordAnonymousSearch({
      provinceId: params.provinceId,
      categorySlug: params.categorySlug,
    });
    setSelectedSearchDate(params.date || '');
    setSearchProvinceId(params.provinceId || '');
    if (params.provinceId) {
      setActiveProvinceId(params.provinceId);
      setProvinceInitialCategory(params.categorySlug || 'all');
      setCurrentView('province');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (params.categorySlug) {
      setHighlightCategoryFilter(params.categorySlug as CategorySlug);
      scrollToSection('verified-section');
    } else {
      scrollToSection('categories-section');
    }
  };

  const handleSelectCategory = (slug: CategorySlug) => {
    setHighlightCategoryFilter(slug);
    scrollToSection('verified-section');
  };

  const handleSelectProvinceOnHome = (provinceId: string) => {
    setActiveProvinceId(provinceId);
  };

  const handleOpenProvincePage = (provinceId: string) => {
    setActiveProvinceId(provinceId);
    setProvinceInitialCategory('all');
    setCurrentView('province');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEntityPage = (entityId: string) => {
    setPreviewEntityOverride(null);
    setActiveEntityId(entityId);
    setCurrentView('entity');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEntityPanel = () => {
    setPreviewEntityOverride(null);
    setCurrentView('entity-panel');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTouristArea = () => {
    setPreviewEntityOverride(null);
    setCurrentView('tourist-area');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAdminPanel = () => {
    setPreviewEntityOverride(null);
    setCurrentView('admin-panel');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGps = (details?: { title: string; lat: number; lng: number; ref: string }) => {
    if (details) {
      setSelectedEntityForModal({
        id: 'gps-spot',
        name: details.title,
        category: 'hoteis',
        province: activeProvinceId,
        municipality: details.ref,
        referencePoint: details.ref,
        entrancePhotoUrl: '',
        verifiedBadge: true,
        rating: 0,
        reviewsCount: 0,
        priceEstimateAoa: 0,
        priceUnitKey: '',
        hasGps: true,
        latitude: details.lat,
        longitude: details.lng,
      });
    } else {
      setSelectedEntityForModal(null);
    }
    setGpsModalOpen(true);
  };

  const handleOpenChat = (target?: string | ChatTargetEntity) => {
    if (target && typeof target === 'object') {
      setChatTarget(target);
      setSelectedEntityForModal(null);
    } else if (typeof target === 'string' && target.trim()) {
      const provName =
        ANGOLA_PROVINCES.find((p) => p.id === activeProvinceId)?.name || activeProvinceId;
      const isSupport =
        target === 'nhimy-support-desk' || target === 'Equipa de Apoio NHIMY';
      const slug = isSupport
        ? 'nhimy-support-desk'
        : target.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      setChatTarget({
        id: slug,
        name: isSupport ? t.ext.sos.centralTeamLabel : target,
        category: 'guias',
        photoUrl: '',
        provinceName: isSupport ? 'Angola' : provName,
        ownerUid: isSupport ? 'nhimy_team_support' : undefined,
      });
      setSelectedEntityForModal(null);
    }
    setChatModalOpen(true);
  };

  const handleOpenBooking = (
    targetOrName: string | BookingTargetPayload,
    category: CategorySlug = 'hoteis'
  ) => {
    if (typeof targetOrName === 'string') {
      setBookingTarget({ entityName: targetOrName, category });
    } else {
      setBookingTarget(targetOrName);
    }
    setBookingModalOpen(true);
  };

  return (
    <MapsShell>
      <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans selection:bg-orange-100 selection:text-[#EA580C]">
        
        {/* Top Navbar */}
        <Navbar
          onOpenAuth={() => {
            setPreviewEntityOverride(null);
            setCurrentView('login');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenJoin={() => setJoinModalOpen(true)}
          onOpenEntityPanel={handleOpenEntityPanel}
          onOpenTouristArea={handleOpenTouristArea}
          onOpenAdminPanel={handleOpenAdminPanel}
          onScrollToSection={(sectionId) => {
            if (currentView !== 'home') {
              setCurrentView('home');
              setTimeout(() => scrollToSection(sectionId), 100);
            } else {
              scrollToSection(sectionId);
            }
          }}
        />

        {/* View Routing: Tela 1 (Home) vs Tela 2 (Página de Província) */}
        {currentView === 'home' ? (
          <main className="flex-1">
            {/* b) Capa (Hero) */}
            <HeroSection
              onExploreClick={() => scrollToSection('search-section')}
            />

            {/* c) Barra de Pesquisa */}
            <SearchBar
              onSearch={handleSearch}
              onOpenGpsMap={() => handleOpenGps()}
              selectedProvinceId={searchProvinceId}
              selectedDate={selectedSearchDate}
              onSelectProvince={(prov) => {
                setSearchProvinceId(prov);
                if (prov) {
                  setActiveProvinceId(prov);
                }
              }}
            />
            {/* d) Linha do Turista (4 Passos) */}
            <TouristJourney
              onRequestGuide={() => setGuideModalOpen(true)}
            />

            {/* f) As 6 Categorias (Atalhos Visuais) */}
            <CategoriesSection
              onSelectCategory={handleSelectCategory}
            />

            {/* e) Mapa e Lista das 21 Províncias de Angola */}
            <div className="relative">
              <ProvincesMapSection
                onSelectProvince={(provId) => {
                  handleSelectProvinceOnHome(provId);
                }}
                onExploreProvince={handleOpenProvincePage}
                selectedProvinceId={activeProvinceId}
              />
            </div>

            {/* g) Destaques com Selo NHIMY Verificado */}
            <VerifiedHighlightsSection
              selectedCategoryFilter={highlightCategoryFilter}
              onClearCategoryFilter={() => setHighlightCategoryFilter('all')}
              onOpenGps={(ent) => handleOpenGps({ title: ent.name, lat: ent.latitude, lng: ent.longitude, ref: ent.referencePoint })}
              onOpenChat={(ent) =>
                handleOpenChat({
                  id: ent.id,
                  name: ent.name,
                  category: ent.category,
                  photoUrl: ent.entrancePhotoUrl,
                  provinceName: ent.province,
                })
              }
              onOpenEntity={handleOpenEntityPage}
            />

            {/* h) O que os Turistas Dizem */}
            <TestimonialsSection />

            {/* i) Patrocinadores Oficiais */}
            <SponsorsSection />
          </main>
        ) : currentView === 'province' ? (
          <main className="flex-1">
            {/* Tela 2: Página de Província Completa */}
            <ProvincePageView
              provinceId={activeProvinceId}
              initialCategory={provinceInitialCategory}
              initialDate={selectedSearchDate}
              onDateFilterChange={setSelectedSearchDate}
              onBackToHome={() => {
                setCurrentView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSelectProvince={(newProvId) => {
                setActiveProvinceId(newProvId);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onRequestGuide={() => setGuideModalOpen(true)}
              onOpenGps={handleOpenGps}
              onOpenChat={handleOpenChat}
              onOpenBooking={handleOpenBooking}
              onOpenEntity={handleOpenEntityPage}
            />
          </main>
        ) : currentView === 'entity' ? (
          <main className="flex-1">
            {/* Tela 3: Página da Entidade */}
            <EntityPageView
              entityId={activeEntityId}
              customEntity={previewEntityOverride}
              initialDate={selectedSearchDate}
              onSelectEntity={(newEntityId) => {
                setPreviewEntityOverride(null);
                setActiveEntityId(newEntityId);
              }}
              onBackToProvince={(provId) => {
                setPreviewEntityOverride(null);
                handleOpenProvincePage(provId);
              }}
              onBackToHome={() => {
                setPreviewEntityOverride(null);
                setCurrentView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onBackToEntityPanel={
                previewEntityOverride ? () => handleOpenEntityPanel() : undefined
              }
              onOpenGps={handleOpenGps}
              onOpenChat={handleOpenChat}
              onOpenBooking={handleOpenBooking}
              onOpenSos={() => setSosModalOpen(true)}
              onOpenTouristArea={handleOpenTouristArea}
            />
          </main>
        ) : currentView === 'entity-panel' ? (
          <main className="flex-1">
            {/* Tela 4: Painel Privado da Entidade */}
            <EntityDashboardView
              onBackToHome={() => {
                setCurrentView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onPreviewPublicPage={(entityDetail) => {
                setPreviewEntityOverride(entityDetail);
                setActiveEntityId(entityDetail.id);
                setCurrentView('entity');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </main>
        ) : currentView === 'tourist-area' ? (
          <main className="flex-1">
            {/* Tela 5: Perfil do Turista e Linha do Turista */}
            <TouristDashboardView
              onBackToHome={() => {
                setCurrentView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenEntity={handleOpenEntityPage}
              onOpenSos={() => setSosModalOpen(true)}
            />
          </main>
        ) : currentView === 'login' ? (
          <main className="flex-1">
            {/* Ponto de Entrada Único com Reconhecimento Automático */}
            <UnifiedLoginView
              onBackToHome={() => {
                setCurrentView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onAuthenticatedRole={(role) => {
                if (role === 'admin') {
                  handleOpenAdminPanel();
                } else if (role === 'entity') {
                  handleOpenEntityPanel();
                } else {
                  handleOpenTouristArea();
                }
              }}
            />
          </main>
        ) : currentView === 'entity-invite' ? (
          <main className="flex-1">
            <EntityInviteAcceptView
              token={entityInviteToken}
              onBackToHome={() => {
                setCurrentView('home');
                window.history.replaceState({}, '', window.location.pathname);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onGoToEntityPanel={() => {
                window.history.replaceState({}, '', window.location.pathname);
                handleOpenEntityPanel();
              }}
            />
          </main>
        ) : (
          <main className="flex-1">
            {/* Tela 6: Painel Administrativo NHIMY */}
            <AdminDashboardView
              onBackToHome={() => {
                setCurrentView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </main>
        )}

        {/* j) Rodapé Institucional + Botão SOS Permanente */}
        <Footer
          onOpenJoin={() => setJoinModalOpen(true)}
          onOpenSos={() => setSosModalOpen(true)}
          onOpenLegal={(tab) => setLegalModalTab(tab)}
        />

        {/* Modals */}
        <SosModal
          isOpen={sosModalOpen}
          onClose={() => setSosModalOpen(false)}
          onOpenChatSupport={() => handleOpenChat('Equipa de Apoio NHIMY')}
          onOpenChat={handleOpenChat}
          onOpenEntity={handleOpenEntityPage}
          onOpenGps={handleOpenGps}
          defaultTargetEntity={
            currentView === 'entity'
              ? (() => {
                  const testMatch =
                    previewEntityOverride ||
                    TEST_ENTITIES_DETAIL.find((item) => item.id === activeEntityId);
                  if (testMatch) {
                    return {
                      id: testMatch.id,
                      name: testMatch.name,
                      ownerUid: testMatch.ownerUid,
                    };
                  }
                  const liveMatch = publicMapEntities.find((item) => item.id === activeEntityId);
                  return liveMatch
                    ? { id: liveMatch.id, name: liveMatch.name, ownerUid: liveMatch.ownerUid }
                    : { id: activeEntityId, name: activeEntityId };
                })()
              : null
          }
        />

        <JoinEntityModal
          isOpen={joinModalOpen}
          onClose={() => setJoinModalOpen(false)}
        />

        <LegalModal
          activeTab={legalModalTab}
          onChangeTab={setLegalModalTab}
          onClose={() => setLegalModalTab(null)}
        />

        <GuideModal
          isOpen={guideModalOpen}
          onClose={() => setGuideModalOpen(false)}
          initialProvinceId={currentView === 'province' ? activeProvinceId : undefined}
          onOpenChatWithGuide={(guide) =>
            handleOpenChat({
              id: guide.id,
              name: guide.name,
              category: 'guias',
              photoUrl: '',
              provinceName:
                ANGOLA_PROVINCES.find((p) => p.id === guide.provinceId)?.name ||
                guide.provinceId,
            })
          }
        />

        <GpsModal
          isOpen={gpsModalOpen}
          onClose={() => {
            setGpsModalOpen(false);
            setSelectedEntityForModal(null);
          }}
          entity={selectedEntityForModal}
        />

        <ChatNoticeModal
          isOpen={chatModalOpen}
          onClose={() => {
            setChatModalOpen(false);
            setSelectedEntityForModal(null);
            setChatTarget(null);
          }}
          entity={selectedEntityForModal}
          chatTarget={chatTarget}
          onOpenTouristArea={handleOpenTouristArea}
        />

        <BookingNoticeModal
          isOpen={bookingModalOpen}
          onClose={() => {
            setBookingModalOpen(false);
            setBookingTarget(null);
          }}
          target={bookingTarget}
          onOpenChat={handleOpenChat}
          onOpenTouristArea={handleOpenTouristArea}
        />

      </div>
    </MapsShell>
  );
}
