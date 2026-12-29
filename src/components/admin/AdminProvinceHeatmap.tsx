import { useMemo, useState, type FC } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  Filter,
  Lock,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Siren,
  Tag,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { NhimyGoogleMap, type NhimyMapPin } from '../gps/NhimyGoogleMap';
import {
  EntityProfileDoc,
  Language,
  ModerationReportDoc,
  SosAlertDoc,
  StatsMonthlyDoc,
} from '../../types';
import { useTranslation } from '../../i18n';
import { isValidPeriodKey } from '../../lib/monthlyClosing';

type HeatmapLayer =
  | 'activeEntities'
  | 'searches'
  | 'incidentsSos'
  | 'completedBookings'
  | 'uniqueTourists'
  | 'declaredServiceUnits'
  | 'topCategory';

const HISTORICAL_LAYERS: HeatmapLayer[] = [
  'completedBookings',
  'uniqueTourists',
  'declaredServiceUnits',
  'topCategory',
];

const CATEGORY_COLORS: Record<string, string> = {
  hoteis: '#0B2545',
  alojamentos: '#0369A1',
  guias: '#047857',
  restaurantes: '#C2410C',
  transportes_experiencias: '#7C3AED',
  saude: '#BE123C',
};

interface AdminProvinceHeatmapProps {
  entities: EntityProfileDoc[];
  sosAlerts: SosAlertDoc[];
  moderationReports: ModerationReportDoc[];
  searchCountsByProvince?: Record<string, number>;
  searchDataLoaded?: boolean;
  isLevel1Or2?: boolean;
  selectedPeriod?: string;
  availablePeriods?: string[];
  onSelectPeriod?: (periodKey: string) => void;
  statsMonthly?: StatsMonthlyDoc | null;
  statsMonthlyLoading?: boolean;
  onJumpToStatsMonthly?: () => void;
  onFilterEntitiesByProvince: (provinceId: string) => void;
}

interface ProvinceStats {
  provinceId: string;
  name: string;
  capital: string;
  lat: number;
  lng: number;
  totalEntities: number;
  activeEntities: number;
  verifiedEntities: number;
  pendingGps: number;
  sosCount: number;
  openSosCount: number;
  reportsCount: number;
  openReportsCount: number;
  incidentsTotal: number;
  searchesCount: number;
  // Historical statsMonthly fields
  completedBookings: number;
  uniqueTourists: number;
  declaredServiceUnits: number;
  systemServiceUnits: number;
  topCategory: string;
  topCategorySearches: number;
  searchesByCategory: Record<string, number>;
}

const ANGOLA_MAP_CENTER = { lat: -11.2027, lng: 17.8739 };

const COPY: Record<
  Language,
  {
    eyebrow: string;
    title: string;
    subtitle: (provs: number, active: number, incidents: number) => string;
    layersAria: string;
    liveGroupLabel: string;
    monthlyGroupLabel: string;
    layerActive: string;
    layerSearches: string;
    layerSearchesLive: string;
    layerIncidents: string;
    layerBookings: string;
    layerTourists: string;
    layerUnits: string;
    layerTopCategory: string;
    mapLabelActive: (active: number, verified: number) => string;
    mapLabelIncidents: (sos: number, reports: number) => string;
    mapLabelNoSearches: string;
    mapLabelSearches: (count: number) => string;
    mapLabelBookings: (count: number, period: string) => string;
    mapLabelTourists: (count: number, period: string) => string;
    mapLabelUnits: (count: number, period: string) => string;
    mapLabelTopCat: (catLabel: string, count: number, period: string) => string;
    mapLabelNoTopCat: (period: string) => string;
    mapLabelInsufficient: (period: string) => string;
    capitalPrefix: string;
    searchesBannerTitle: string;
    searchesBannerBodyBefore: string;
    searchesBannerZero: string;
    searchesBannerBodyAfter: string;
    searchesLiveBanner: (total: number) => string;
    monthlyRestrictedBanner: string;
    monthlyLoadingBanner: string;
    monthlyMissingBanner: (period: string) => string;
    monthlyOutdatedBanner: (period: string) => string;
    monthlyTouristsNote: (period: string) => string;
    monthlyUnitsNote: (period: string) => string;
    monthlyTopCatNote: (period: string) => string;
    monthlyBookingsNote: (period: string) => string;
    recalcCta: string;
    mapProvinceActive: string;
    mapProvinceIncidents: string;
    mapProvinceSearches: string;
    mapProvinceSearchesLive: string;
    mapProvinceBookings: string;
    mapProvinceTourists: string;
    mapProvinceUnits: string;
    mapProvinceTopCat: string;
    panelEyebrow: string;
    activeEntitiesLabel: string;
    ofTotal: (n: number) => string;
    verifiedLabel: string;
    pendingGps: (n: number) => string;
    sosAlertsLabel: string;
    openCount: (n: number) => string;
    reportsLabel: string;
    openReportsCount: (n: number) => string;
    searchesQueriesLabel: string;
    noRealData: string;
    monthlySectionTitle: (period: string) => string;
    monthlySectionMissing: string;
    monthlyBookingsLabel: string;
    monthlyTouristsLabel: string;
    monthlyTouristsSub: string;
    monthlyUnitsLabel: string;
    monthlyUnitsSysSub: (n: number) => string;
    monthlyTopCatLabel: string;
    monthlyTopCatEmpty: string;
    monthlyTopCatBreakdownTitle: string;
    recalcNeededShort: string;
    filterBtn: (prov: string) => string;
    matrixTitle: string;
    intensityActive: string;
    intensityIncidents: string;
    intensitySearches: string;
    intensitySearchesLive: string;
    intensityBookings: string;
    intensityTourists: string;
    intensityUnits: string;
    intensityTopCat: string;
    intensityMissing: string;
    ariaNoSearches: (prov: string) => string;
    ariaSearches: (prov: string, n: number) => string;
    ariaIncidents: (prov: string, n: number) => string;
    ariaActive: (prov: string, n: number) => string;
    ariaHistorical: (prov: string, label: string) => string;
    naShort: string;
    periodSelectorAria: string;
  }
> = {
  pt: {
    eyebrow: 'Mapa de Calor · 21 Províncias de Angola',
    title: 'Atividade real por província',
    subtitle: (provs, active, incidents) =>
      `${provs}/21 províncias com entidades registadas · ${active} ativas · ${incidents} ocorrências/SOS.`,
    layersAria: 'Camadas de atividade do mapa de calor',
    liveGroupLabel: 'Tempo real',
    monthlyGroupLabel: 'Mensal (statsMonthly)',
    layerActive: 'Entidades ativas',
    layerSearches: 'Pesquisas (N/D)',
    layerSearchesLive: 'Pesquisas anónimas',
    layerIncidents: 'Ocorrências / SOS',
    layerBookings: 'Reservas concluídas',
    layerTourists: 'Turistas (visitada)',
    layerUnits: 'Noites / serviços',
    layerTopCategory: 'Categoria + procurada',
    mapLabelActive: (a, v) => `${a} ativas · ${v} verificadas`,
    mapLabelIncidents: (s, r) => `${s} SOS · ${r} denúncias`,
    mapLabelNoSearches: 'Sem dados reais de pesquisas no Firestore',
    mapLabelSearches: (n) => `${n} pesquisas anónimas`,
    mapLabelBookings: (n, p) => `${n} reservas concluídas (${p})`,
    mapLabelTourists: (n, p) => `${n} turistas distintos (${p})`,
    mapLabelUnits: (n, p) => `${n} noites/serviços (${p})`,
    mapLabelTopCat: (cat, n, p) => `${cat}: ${n} pesquisas (${p})`,
    mapLabelNoTopCat: (p) => `Sem pesquisas por categoria (${p})`,
    mapLabelInsufficient: (p) => `Sem dados suficientes (${p})`,
    capitalPrefix: 'Capital',
    searchesBannerTitle: 'Pesquisas / consultas: Sem dados reais.',
    searchesBannerBodyBefore:
      'Ainda não existe coleção de histórico de pesquisas de turistas gravada no Firestore, por isso todos os valores permanecem em',
    searchesBannerZero: '0 / Sem dados reais',
    searchesBannerBodyAfter: '(zero estimativas).',
    searchesLiveBanner: (total) =>
      `Telemetria anónima ativa (/searchLogs): ${total} pesquisas reais agregadas por província (zero UID, zero e-mail, zero IP).`,
    monthlyRestrictedBanner:
      'As camadas históricas de statsMonthly estão restritas a Administradores Nível 1 e Nível 2.',
    monthlyLoadingBanner: 'A carregar snapshot statsMonthly do período selecionado...',
    monthlyMissingBanner: (p) =>
      `Sem dados suficientes para este período (${p}). Ainda não existe snapshot statsMonthly gravado.`,
    monthlyOutdatedBanner: (p) =>
      `Snapshot ${p} anterior a esta atualização — recalcula statsMonthly em Relatórios para preencher esta camada sem extrapolações.`,
    monthlyTouristsNote: (p) =>
      `Turistas distintos por província VISITADA (via reservas status = completed em ${p}). Origem/nacionalidade fica para o Bloco 2.`,
    monthlyUnitsNote: (p) =>
      `Noites/serviços efetivos declarados ou corrigidos nos fechos mensais de ${p} (sugestão do sistema visível ao lado).`,
    monthlyTopCatNote: (p) =>
      `Categoria mais pesquisada em /searchLogs por província (${p}). Sem extrapolar totais nacionais.`,
    monthlyBookingsNote: (p) =>
      `Apenas reservas com status = completed em statsMonthly/${p}.`,
    recalcCta: 'Ir para statsMonthly',
    mapProvinceActive: 'Entidades ativas',
    mapProvinceIncidents: 'Ocorrências / SOS',
    mapProvinceSearches: 'Pesquisas (Sem dados reais)',
    mapProvinceSearchesLive: 'Pesquisas anónimas',
    mapProvinceBookings: 'Reservas concluídas',
    mapProvinceTourists: 'Turistas distintos',
    mapProvinceUnits: 'Noites / serviços',
    mapProvinceTopCat: 'Categoria mais procurada',
    panelEyebrow: 'Resumo real da província',
    activeEntitiesLabel: 'Entidades ativas',
    ofTotal: (n) => `de ${n} total`,
    verifiedLabel: 'Verificadas',
    pendingGps: (n) => `${n} GPS pendente`,
    sosAlertsLabel: 'Alertas SOS',
    openCount: (n) => `${n} abertos`,
    reportsLabel: 'Denúncias',
    openReportsCount: (n) => `${n} em aberto`,
    searchesQueriesLabel: 'Pesquisas / consultas',
    noRealData: 'Sem dados reais',
    monthlySectionTitle: (p) => `statsMonthly · ${p}`,
    monthlySectionMissing: 'Sem dados suficientes para este período',
    monthlyBookingsLabel: 'Reservas concluídas',
    monthlyTouristsLabel: 'Turistas (província visitada)',
    monthlyTouristsSub: 'Distintos com reserva completed',
    monthlyUnitsLabel: 'Noites / serviços (fechos)',
    monthlyUnitsSysSub: (n) => `Sugerido sistema: ${n}`,
    monthlyTopCatLabel: 'Categoria + procurada',
    monthlyTopCatEmpty: 'Sem pesquisas com categoria',
    monthlyTopCatBreakdownTitle: 'Pesquisas por categoria',
    recalcNeededShort: 'Recalcular snapshot',
    filterBtn: (prov) => `Filtrar ${prov} em Entidades`,
    matrixTitle: 'Todas as 21 províncias (clique para selecionar)',
    intensityActive: 'Intensidade: entidades ativas',
    intensityIncidents: 'Intensidade: SOS + denúncias',
    intensitySearches: 'Intensidade: sem dados reais',
    intensitySearchesLive: 'Intensidade: pesquisas anónimas',
    intensityBookings: 'Intensidade: reservas concluídas',
    intensityTourists: 'Intensidade: turistas distintos',
    intensityUnits: 'Intensidade: noites / serviços',
    intensityTopCat: 'Cor: categoria líder · Nº: pesquisas',
    intensityMissing: 'Sem dados suficientes',
    ariaNoSearches: (prov) => `${prov}: sem dados reais de pesquisas`,
    ariaSearches: (prov, n) => `${prov}: ${n} pesquisas anónimas`,
    ariaIncidents: (prov, n) => `${prov}: ${n} ocorrências e SOS`,
    ariaActive: (prov, n) => `${prov}: ${n} entidades ativas`,
    ariaHistorical: (prov, label) => `${prov}: ${label}`,
    naShort: 'N/D',
    periodSelectorAria: 'Período mensal do mapa de calor',
  },
  en: {
    eyebrow: 'Heatmap · 21 Provinces of Angola',
    title: 'Real activity by province',
    subtitle: (provs, active, incidents) =>
      `${provs}/21 provinces with registered entities · ${active} active · ${incidents} incidents/SOS.`,
    layersAria: 'Heatmap activity layers',
    liveGroupLabel: 'Real-time',
    monthlyGroupLabel: 'Monthly (statsMonthly)',
    layerActive: 'Active entities',
    layerSearches: 'Searches (N/A)',
    layerSearchesLive: 'Anonymous searches',
    layerIncidents: 'Incidents / SOS',
    layerBookings: 'Completed bookings',
    layerTourists: 'Tourists (visited)',
    layerUnits: 'Nights / services',
    layerTopCategory: 'Top category',
    mapLabelActive: (a, v) => `${a} active · ${v} verified`,
    mapLabelIncidents: (s, r) => `${s} SOS · ${r} reports`,
    mapLabelNoSearches: 'No real search data in Firestore',
    mapLabelSearches: (n) => `${n} anonymous searches`,
    mapLabelBookings: (n, p) => `${n} completed bookings (${p})`,
    mapLabelTourists: (n, p) => `${n} distinct tourists (${p})`,
    mapLabelUnits: (n, p) => `${n} nights/services (${p})`,
    mapLabelTopCat: (cat, n, p) => `${cat}: ${n} searches (${p})`,
    mapLabelNoTopCat: (p) => `No category searches (${p})`,
    mapLabelInsufficient: (p) => `Insufficient data (${p})`,
    capitalPrefix: 'Capital',
    searchesBannerTitle: 'Searches / queries: No real data.',
    searchesBannerBodyBefore:
      'There is no tourist search history collection stored in Firestore yet, so all values remain at',
    searchesBannerZero: '0 / No real data',
    searchesBannerBodyAfter: '(zero estimates).',
    searchesLiveBanner: (total) =>
      `Anonymous telemetry active (/searchLogs): ${total} real searches aggregated by province (zero UID, zero email, zero IP).`,
    monthlyRestrictedBanner:
      'Historical statsMonthly layers are restricted to Admin Level 1 and Level 2.',
    monthlyLoadingBanner: 'Loading statsMonthly snapshot for the selected period...',
    monthlyMissingBanner: (p) =>
      `Insufficient data for this period (${p}). No statsMonthly snapshot saved yet.`,
    monthlyOutdatedBanner: (p) =>
      `Snapshot ${p} predates this update — recompute statsMonthly in Reports to populate this layer without extrapolation.`,
    monthlyTouristsNote: (p) =>
      `Distinct tourists by VISITED province (from completed bookings in ${p}). Nationality/origin is planned for Block 2.`,
    monthlyUnitsNote: (p) =>
      `Effective nights/services declared or admin-corrected in ${p} monthly closings (system suggestion shown on the panel).`,
    monthlyTopCatNote: (p) =>
      `Most searched category from /searchLogs per province (${p}). Never extrapolated from national totals.`,
    monthlyBookingsNote: (p) =>
      `Strictly bookings with status = completed in statsMonthly/${p}.`,
    recalcCta: 'Go to statsMonthly',
    mapProvinceActive: 'Active entities',
    mapProvinceIncidents: 'Incidents / SOS',
    mapProvinceSearches: 'Searches (No real data)',
    mapProvinceSearchesLive: 'Anonymous searches',
    mapProvinceBookings: 'Completed bookings',
    mapProvinceTourists: 'Distinct tourists',
    mapProvinceUnits: 'Nights / services',
    mapProvinceTopCat: 'Top searched category',
    panelEyebrow: 'Real province summary',
    activeEntitiesLabel: 'Active entities',
    ofTotal: (n) => `of ${n} total`,
    verifiedLabel: 'Verified',
    pendingGps: (n) => `${n} GPS pending`,
    sosAlertsLabel: 'SOS Alerts',
    openCount: (n) => `${n} open`,
    reportsLabel: 'Reports',
    openReportsCount: (n) => `${n} open`,
    searchesQueriesLabel: 'Searches / queries',
    noRealData: 'No real data',
    monthlySectionTitle: (p) => `statsMonthly · ${p}`,
    monthlySectionMissing: 'Insufficient data for this period',
    monthlyBookingsLabel: 'Completed bookings',
    monthlyTouristsLabel: 'Tourists (visited province)',
    monthlyTouristsSub: 'Distinct with completed booking',
    monthlyUnitsLabel: 'Nights / services (closings)',
    monthlyUnitsSysSub: (n) => `System suggested: ${n}`,
    monthlyTopCatLabel: 'Top searched category',
    monthlyTopCatEmpty: 'No category searches',
    monthlyTopCatBreakdownTitle: 'Searches by category',
    recalcNeededShort: 'Recompute snapshot',
    filterBtn: (prov) => `Filter ${prov} in Entities`,
    matrixTitle: 'All 21 provinces (click to select)',
    intensityActive: 'Intensity: active entities',
    intensityIncidents: 'Intensity: SOS + reports',
    intensitySearches: 'Intensity: no real data',
    intensitySearchesLive: 'Intensity: anonymous searches',
    intensityBookings: 'Intensity: completed bookings',
    intensityTourists: 'Intensity: distinct tourists',
    intensityUnits: 'Intensity: nights / services',
    intensityTopCat: 'Color: leading category · #: searches',
    intensityMissing: 'Insufficient data',
    ariaNoSearches: (prov) => `${prov}: no real search data`,
    ariaSearches: (prov, n) => `${prov}: ${n} anonymous searches`,
    ariaIncidents: (prov, n) => `${prov}: ${n} incidents and SOS`,
    ariaActive: (prov, n) => `${prov}: ${n} active entities`,
    ariaHistorical: (prov, label) => `${prov}: ${label}`,
    naShort: 'N/A',
    periodSelectorAria: 'Heatmap monthly period',
  },
  fr: {
    eyebrow: 'Carte Thermique · 21 Provinces d’Angola',
    title: 'Activité réelle par province',
    subtitle: (provs, active, incidents) =>
      `${provs}/21 provinces avec entités enregistrées · ${active} actives · ${incidents} incidents/SOS.`,
    layersAria: 'Couches d’activité de la carte thermique',
    liveGroupLabel: 'Temps réel',
    monthlyGroupLabel: 'Mensuel (statsMonthly)',
    layerActive: 'Entités actives',
    layerSearches: 'Recherches (N/D)',
    layerSearchesLive: 'Recherches anonymes',
    layerIncidents: 'Incidents / SOS',
    layerBookings: 'Réservations terminées',
    layerTourists: 'Touristes (visitée)',
    layerUnits: 'Nuits / prestations',
    layerTopCategory: 'Catégorie + cherchée',
    mapLabelActive: (a, v) => `${a} actives · ${v} vérifiées`,
    mapLabelIncidents: (s, r) => `${s} SOS · ${r} signalements`,
    mapLabelNoSearches: 'Aucune donnée réelle de recherche dans Firestore',
    mapLabelSearches: (n) => `${n} recherches anonymes`,
    mapLabelBookings: (n, p) => `${n} réservations terminées (${p})`,
    mapLabelTourists: (n, p) => `${n} touristes distincts (${p})`,
    mapLabelUnits: (n, p) => `${n} nuits/prestations (${p})`,
    mapLabelTopCat: (cat, n, p) => `${cat} : ${n} recherches (${p})`,
    mapLabelNoTopCat: (p) => `Aucune recherche par catégorie (${p})`,
    mapLabelInsufficient: (p) => `Données insuffisantes (${p})`,
    capitalPrefix: 'Capitale',
    searchesBannerTitle: 'Recherches / requêtes : Aucune donnée réelle.',
    searchesBannerBodyBefore:
      'Aucune collection d’historique de recherches de touristes n’est encore enregistrée dans Firestore ; toutes les valeurs restent donc à',
    searchesBannerZero: '0 / Aucune donnée réelle',
    searchesBannerBodyAfter: '(zéro estimation).',
    searchesLiveBanner: (total) =>
      `Télémétrie anonyme active (/searchLogs) : ${total} recherches réelles agrégées par province (zéro UID, zéro e-mail, zéro IP).`,
    monthlyRestrictedBanner:
      'Les couches historiques statsMonthly sont réservées aux Administrateurs Niveau 1 et 2.',
    monthlyLoadingBanner: 'Chargement du snapshot statsMonthly pour la période sélectionnée...',
    monthlyMissingBanner: (p) =>
      `Données insuffisantes pour cette période (${p}). Aucun snapshot statsMonthly enregistré.`,
    monthlyOutdatedBanner: (p) =>
      `Snapshot ${p} antérieur à cette mise à jour — recalculez statsMonthly dans Rapports pour remplir cette couche sans extrapolation.`,
    monthlyTouristsNote: (p) =>
      `Touristes distincts par province VISITÉE (via réservations completed en ${p}). Origine/nationalité prévue au Bloc 2.`,
    monthlyUnitsNote: (p) =>
      `Nuits/prestations effectives déclarées ou corrigées dans les clôtures mensuelles de ${p}.`,
    monthlyTopCatNote: (p) =>
      `Catégorie la plus recherchée dans /searchLogs par province (${p}). Jamais extrapolée depuis le national.`,
    monthlyBookingsNote: (p) =>
      `Uniquement les réservations au statut completed dans statsMonthly/${p}.`,
    recalcCta: 'Aller à statsMonthly',
    mapProvinceActive: 'Entités actives',
    mapProvinceIncidents: 'Incidents / SOS',
    mapProvinceSearches: 'Recherches (Aucune donnée réelle)',
    mapProvinceSearchesLive: 'Recherches anonymes',
    mapProvinceBookings: 'Réservations terminées',
    mapProvinceTourists: 'Touristes distincts',
    mapProvinceUnits: 'Nuits / prestations',
    mapProvinceTopCat: 'Catégorie la plus recherchée',
    panelEyebrow: 'Résumé réel de la province',
    activeEntitiesLabel: 'Entités actives',
    ofTotal: (n) => `sur ${n} au total`,
    verifiedLabel: 'Vérifiées',
    pendingGps: (n) => `${n} GPS en attente`,
    sosAlertsLabel: 'Alertes SOS',
    openCount: (n) => `${n} ouvertes`,
    reportsLabel: 'Signalements',
    openReportsCount: (n) => `${n} ouverts`,
    searchesQueriesLabel: 'Recherches / requêtes',
    noRealData: 'Aucune donnée réelle',
    monthlySectionTitle: (p) => `statsMonthly · ${p}`,
    monthlySectionMissing: 'Données insuffisantes pour cette période',
    monthlyBookingsLabel: 'Réservations terminées',
    monthlyTouristsLabel: 'Touristes (province visitée)',
    monthlyTouristsSub: 'Distincts avec réservation completed',
    monthlyUnitsLabel: 'Nuits / prestations (clôtures)',
    monthlyUnitsSysSub: (n) => `Suggéré système : ${n}`,
    monthlyTopCatLabel: 'Catégorie + cherchée',
    monthlyTopCatEmpty: 'Aucune recherche catégorisée',
    monthlyTopCatBreakdownTitle: 'Recherches par catégorie',
    recalcNeededShort: 'Recalculer snapshot',
    filterBtn: (prov) => `Filtrer ${prov} dans Entités`,
    matrixTitle: 'Les 21 provinces (cliquer pour sélectionner)',
    intensityActive: 'Intensité : entités actives',
    intensityIncidents: 'Intensité : SOS + signalements',
    intensitySearches: 'Intensité : aucune donnée réelle',
    intensitySearchesLive: 'Intensité : recherches anonymes',
    intensityBookings: 'Intensité : réservations terminées',
    intensityTourists: 'Intensité : touristes distincts',
    intensityUnits: 'Intensité : nuits / prestations',
    intensityTopCat: 'Couleur : catégorie leader · N° : recherches',
    intensityMissing: 'Données insuffisantes',
    ariaNoSearches: (prov) => `${prov} : aucune donnée réelle de recherche`,
    ariaSearches: (prov, n) => `${prov} : ${n} recherches anonymes`,
    ariaIncidents: (prov, n) => `${prov} : ${n} incidents et SOS`,
    ariaActive: (prov, n) => `${prov} : ${n} entités actives`,
    ariaHistorical: (prov, label) => `${prov} : ${label}`,
    naShort: 'N/D',
    periodSelectorAria: 'Période mensuelle de la carte thermique',
  },
};

export const AdminProvinceHeatmap: FC<AdminProvinceHeatmapProps> = ({
  entities,
  sosAlerts,
  moderationReports,
  searchCountsByProvince,
  searchDataLoaded = false,
  isLevel1Or2 = false,
  selectedPeriod = '',
  availablePeriods = [],
  onSelectPeriod,
  statsMonthly = null,
  statsMonthlyLoading = false,
  onJumpToStatsMonthly,
  onFilterEntitiesByProvince,
}) => {
  const { language, t } = useTranslation();
  const c = COPY[language];
  const [layer, setLayer] = useState<HeatmapLayer>('activeEntities');
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('luanda');

  const getCategoryLabel = (slug: string): string => {
    switch (slug) {
      case 'hoteis':
        return t.categories.hoteis;
      case 'alojamentos':
        return t.categories.alojamentos;
      case 'guias':
        return t.categories.guias;
      case 'restaurantes':
        return t.categories.restaurantes;
      case 'transportes_experiencias':
        return t.categories.transportes;
      case 'saude':
        return t.categories.saude;
      default:
        return slug || '—';
    }
  };

  // Detect whether optional fields exist on the loaded snapshot (to distinguish old snapshots from genuine zeros)
  const monthlyFieldSupport = useMemo(() => {
    if (!statsMonthly) {
      return {
        hasSnapshot: false,
        hasTourists: false,
        hasUnits: false,
        hasTopCategory: false,
      };
    }
    const buckets = Object.values(statsMonthly.byProvince || {});
    if (buckets.length === 0) {
      return {
        hasSnapshot: true,
        hasTourists: true,
        hasUnits: true,
        hasTopCategory: true,
      };
    }
    return {
      hasSnapshot: true,
      hasTourists: buckets.some((b) => typeof b.uniqueTourists === 'number'),
      hasUnits: buckets.some((b) => typeof b.declaredServiceUnits === 'number'),
      hasTopCategory: buckets.some(
        (b) => b.searchesByCategory !== undefined || typeof b.topCategory === 'string'
      ),
    };
  }, [statsMonthly]);

  const isHistoricalLayer = HISTORICAL_LAYERS.includes(layer);

  const layerDataReady = useMemo(() => {
    if (layer === 'searches') return searchDataLoaded;
    if (layer === 'activeEntities' || layer === 'incidentsSos') return true;
    if (!isLevel1Or2 || !monthlyFieldSupport.hasSnapshot) return false;
    if (layer === 'completedBookings') return true;
    if (layer === 'uniqueTourists') return monthlyFieldSupport.hasTourists;
    if (layer === 'declaredServiceUnits') return monthlyFieldSupport.hasUnits;
    if (layer === 'topCategory') return monthlyFieldSupport.hasTopCategory;
    return false;
  }, [layer, searchDataLoaded, isLevel1Or2, monthlyFieldSupport]);

  const isOutdatedSnapshotForLayer =
    isHistoricalLayer &&
    isLevel1Or2 &&
    monthlyFieldSupport.hasSnapshot &&
    ((layer === 'uniqueTourists' && !monthlyFieldSupport.hasTourists) ||
      (layer === 'declaredServiceUnits' && !monthlyFieldSupport.hasUnits) ||
      (layer === 'topCategory' && !monthlyFieldSupport.hasTopCategory));

  const statsByProvince = useMemo<ProvinceStats[]>(() => {
    const entityProvinceMap = new Map<string, string>();
    for (const ent of entities) {
      entityProvinceMap.set(ent.id, ent.primaryProvinceId);
    }

    const monthlyByProv = statsMonthly?.byProvince || {};

    return ANGOLA_PROVINCES.map((prov) => {
      const provEntities = entities.filter((e) => e.primaryProvinceId === prov.id);
      const activeEntities = provEntities.filter((e) => e.isActive !== false).length;
      const verifiedEntities = provEntities.filter((e) => e.badgeStatus === 'active').length;
      const pendingGps = provEntities.filter(
        (e) => !e.hasValidGps || !e.gpsConfirmedByAdmin
      ).length;

      const provSos = sosAlerts.filter((a) => a.provinceId === prov.id);
      const openSosCount = provSos.filter((a) => a.status !== 'resolved').length;

      const provReports = moderationReports.filter(
        (r) => entityProvinceMap.get(r.targetEntityId) === prov.id
      );
      const openReportsCount = provReports.filter(
        (r) => r.status === 'open' || r.status === 'under_review'
      ).length;

      const mBucket = monthlyByProv[prov.id];

      return {
        provinceId: prov.id,
        name: prov.name,
        capital: prov.capital,
        lat: prov.centerCoordinates.latitude,
        lng: prov.centerCoordinates.longitude,
        totalEntities: provEntities.length,
        activeEntities,
        verifiedEntities,
        pendingGps,
        sosCount: provSos.length,
        openSosCount,
        reportsCount: provReports.length,
        openReportsCount,
        incidentsTotal: provSos.length + provReports.length,
        searchesCount: searchCountsByProvince ? Number(searchCountsByProvince[prov.id] || 0) : 0,
        completedBookings: mBucket ? Number(mBucket.completedBookings || 0) : 0,
        uniqueTourists: mBucket && typeof mBucket.uniqueTourists === 'number' ? mBucket.uniqueTourists : 0,
        declaredServiceUnits:
          mBucket && typeof mBucket.declaredServiceUnits === 'number'
            ? mBucket.declaredServiceUnits
            : 0,
        systemServiceUnits:
          mBucket && typeof mBucket.systemServiceUnits === 'number' ? mBucket.systemServiceUnits : 0,
        topCategory: mBucket && typeof mBucket.topCategory === 'string' ? mBucket.topCategory : '',
        topCategorySearches:
          mBucket && typeof mBucket.topCategorySearches === 'number' ? mBucket.topCategorySearches : 0,
        searchesByCategory:
          mBucket && mBucket.searchesByCategory ? mBucket.searchesByCategory : {},
      };
    });
  }, [entities, sosAlerts, moderationReports, searchCountsByProvince, statsMonthly]);

  const getLayerValue = (s: ProvinceStats): number => {
    switch (layer) {
      case 'activeEntities':
        return s.activeEntities;
      case 'incidentsSos':
        return s.incidentsTotal;
      case 'searches':
        return searchDataLoaded ? s.searchesCount : 0;
      case 'completedBookings':
        return layerDataReady ? s.completedBookings : 0;
      case 'uniqueTourists':
        return layerDataReady ? s.uniqueTourists : 0;
      case 'declaredServiceUnits':
        return layerDataReady ? s.declaredServiceUnits : 0;
      case 'topCategory':
        return layerDataReady ? s.topCategorySearches : 0;
    }
  };

  const maxLayerValue = useMemo(() => {
    if (!layerDataReady) return 0;
    return statsByProvince.reduce((max, s) => {
      const v = getLayerValue(s);
      return v > max ? v : max;
    }, 0);
  }, [statsByProvince, layer, layerDataReady]);

  const defaultLayerColor =
    layer === 'activeEntities'
      ? '#EA580C'
      : layer === 'incidentsSos'
        ? '#DC2626'
        : layer === 'completedBookings'
          ? '#047857'
          : layer === 'uniqueTourists'
            ? '#0369A1'
            : layer === 'declaredServiceUnits'
              ? '#7C3AED'
              : layer === 'topCategory'
                ? '#0B2545'
                : searchDataLoaded
                  ? '#0B2545'
                  : '#64748B';

  const periodTag = statsMonthly?.periodKey || selectedPeriod || '—';

  const mapMarkers = useMemo<NhimyMapPin[]>(() => {
    return statsByProvince.map((s) => {
      const value = getLayerValue(s);
      let label = '';
      let bubbleColor = defaultLayerColor;

      if (layer === 'activeEntities') {
        label = c.mapLabelActive(s.activeEntities, s.verifiedEntities);
      } else if (layer === 'incidentsSos') {
        label = c.mapLabelIncidents(s.sosCount, s.reportsCount);
      } else if (layer === 'searches') {
        label = searchDataLoaded ? c.mapLabelSearches(s.searchesCount) : c.mapLabelNoSearches;
      } else if (!layerDataReady) {
        label = c.mapLabelInsufficient(periodTag);
        bubbleColor = '#64748B';
      } else if (layer === 'completedBookings') {
        label = c.mapLabelBookings(s.completedBookings, periodTag);
      } else if (layer === 'uniqueTourists') {
        label = c.mapLabelTourists(s.uniqueTourists, periodTag);
      } else if (layer === 'declaredServiceUnits') {
        label = c.mapLabelUnits(s.declaredServiceUnits, periodTag);
      } else if (layer === 'topCategory') {
        if (s.topCategory && s.topCategorySearches > 0) {
          label = c.mapLabelTopCat(getCategoryLabel(s.topCategory), s.topCategorySearches, periodTag);
          bubbleColor = CATEGORY_COLORS[s.topCategory] || '#0B2545';
        } else {
          label = c.mapLabelNoTopCat(periodTag);
          bubbleColor = '#64748B';
        }
      }

      return {
        id: s.provinceId,
        name: s.name,
        latitude: s.lat,
        longitude: s.lng,
        referencePoint: `${c.capitalPrefix}: ${s.capital}`,
        heatBubble: {
          value,
          max: maxLayerValue,
          color: bubbleColor,
          label,
          isSelected: selectedProvinceId === s.provinceId,
        },
      };
    });
  }, [
    statsByProvince,
    layer,
    maxLayerValue,
    defaultLayerColor,
    selectedProvinceId,
    searchDataLoaded,
    layerDataReady,
    periodTag,
    c,
    t,
  ]);

  const selectedStats =
    statsByProvince.find((s) => s.provinceId === selectedProvinceId) || statsByProvince[0];

  const layerTotals = useMemo(() => {
    const activeEntities = statsByProvince.reduce((sum, s) => sum + s.activeEntities, 0);
    const incidents = statsByProvince.reduce((sum, s) => sum + s.incidentsTotal, 0);
    const searches = statsByProvince.reduce((sum, s) => sum + s.searchesCount, 0);
    const completedBookings = statsByProvince.reduce((sum, s) => sum + s.completedBookings, 0);
    const declaredServiceUnits = statsByProvince.reduce((sum, s) => sum + s.declaredServiceUnits, 0);
    const provincesWithData = statsByProvince.filter((s) => s.totalEntities > 0).length;
    return {
      activeEntities,
      incidents,
      searches,
      completedBookings,
      declaredServiceUnits,
      provincesWithData,
    };
  }, [statsByProvince]);

  const selectedCategoryEntries = useMemo(() => {
    if (!selectedStats) return [];
    return Object.entries(selectedStats.searchesByCategory || {}).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    );
  }, [selectedStats]);

  const mapProvinceLabel =
    layer === 'activeEntities'
      ? c.mapProvinceActive
      : layer === 'incidentsSos'
        ? c.mapProvinceIncidents
        : layer === 'searches'
          ? searchDataLoaded
            ? c.mapProvinceSearchesLive
            : c.mapProvinceSearches
          : layer === 'completedBookings'
            ? `${c.mapProvinceBookings} (${periodTag})`
            : layer === 'uniqueTourists'
              ? `${c.mapProvinceTourists} (${periodTag})`
              : layer === 'declaredServiceUnits'
                ? `${c.mapProvinceUnits} (${periodTag})`
                : `${c.mapProvinceTopCat} (${periodTag})`;

  const intensityLabel =
    layer === 'activeEntities'
      ? c.intensityActive
      : layer === 'incidentsSos'
        ? c.intensityIncidents
        : layer === 'searches'
          ? searchDataLoaded
            ? c.intensitySearchesLive
            : c.intensitySearches
          : !layerDataReady
            ? c.intensityMissing
            : layer === 'completedBookings'
              ? c.intensityBookings
              : layer === 'uniqueTourists'
                ? c.intensityTourists
                : layer === 'declaredServiceUnits'
                  ? c.intensityUnits
                  : c.intensityTopCat;

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            <span>{c.eyebrow}</span>
          </span>
          <h3 className="text-base font-extrabold text-[#0B2545] mt-0.5">{c.title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {c.subtitle(
              layerTotals.provincesWithData,
              layerTotals.activeEntities,
              layerTotals.incidents
            )}
          </p>
        </div>

        {/* Shared YYYY-MM period selector for monthly layers */}
        {isLevel1Or2 && selectedPeriod && onSelectPeriod && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[10px] font-bold uppercase text-slate-500">
              {c.monthlyGroupLabel}:
            </span>
            {availablePeriods.length > 0 && (
              <select
                aria-label={c.periodSelectorAria}
                value={availablePeriods.includes(selectedPeriod) ? selectedPeriod : ''}
                onChange={(e) => {
                  if (e.target.value && isValidPeriodKey(e.target.value)) {
                    onSelectPeriod(e.target.value);
                  }
                }}
                className="px-2 py-1 rounded-lg border border-slate-300 bg-slate-50 font-semibold text-[#0B2545] cursor-pointer"
              >
                {!availablePeriods.includes(selectedPeriod) && (
                  <option value="">{selectedPeriod}</option>
                )}
                {availablePeriods.map((pk) => (
                  <option key={pk} value={pk}>
                    {pk}
                  </option>
                ))}
              </select>
            )}
            <input
              type="month"
              aria-label={c.periodSelectorAria}
              value={selectedPeriod}
              onChange={(e) => {
                if (isValidPeriodKey(e.target.value)) {
                  onSelectPeriod(e.target.value);
                }
              }}
              className="px-2 py-1 rounded-lg border border-slate-300 bg-white font-semibold text-[#0B2545]"
            />
          </div>
        )}
      </div>

      {/* Layer Controls: 3 Existing Live Layers + 4 Monthly statsMonthly Layers */}
      <div role="group" aria-label={c.layersAria} className="space-y-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
            {c.liveGroupLabel}:
          </span>
          <button
            type="button"
            aria-pressed={layer === 'activeEntities'}
            onClick={() => setLayer('activeEntities')}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              layer === 'activeEntities'
                ? 'bg-[#EA580C] text-white border-[#EA580C]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{c.layerActive}</span>
          </button>

          <button
            type="button"
            aria-pressed={layer === 'searches'}
            onClick={() => setLayer('searches')}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              layer === 'searches'
                ? 'bg-[#0B2545] text-white border-[#0B2545]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {searchDataLoaded ? `${c.layerSearchesLive} (${layerTotals.searches})` : c.layerSearches}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={layer === 'incidentsSos'}
            onClick={() => setLayer('incidentsSos')}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              layer === 'incidentsSos'
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Siren className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{c.layerIncidents}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
            {c.monthlyGroupLabel}:
          </span>
          <button
            type="button"
            aria-pressed={layer === 'completedBookings'}
            onClick={() => setLayer('completedBookings')}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              layer === 'completedBookings'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {c.layerBookings}
              {isLevel1Or2 && monthlyFieldSupport.hasSnapshot ? ` (${layerTotals.completedBookings})` : ''}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={layer === 'uniqueTourists'}
            onClick={() => setLayer('uniqueTourists')}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              layer === 'uniqueTourists'
                ? 'bg-sky-700 text-white border-sky-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{c.layerTourists}</span>
          </button>

          <button
            type="button"
            aria-pressed={layer === 'declaredServiceUnits'}
            onClick={() => setLayer('declaredServiceUnits')}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              layer === 'declaredServiceUnits'
                ? 'bg-violet-700 text-white border-violet-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {c.layerUnits}
              {isLevel1Or2 && monthlyFieldSupport.hasSnapshot && monthlyFieldSupport.hasUnits
                ? ` (${layerTotals.declaredServiceUnits})`
                : ''}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={layer === 'topCategory'}
            onClick={() => setLayer('topCategory')}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              layer === 'topCategory'
                ? 'bg-[#0B2545] text-white border-[#0B2545]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{c.layerTopCategory}</span>
          </button>
        </div>
      </div>

      {/* Searches live layer banner: unchanged behavior */}
      {layer === 'searches' &&
        (searchDataLoaded ? (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#0B2545] flex items-start gap-2">
            <Search className="w-4 h-4 text-[#0B2545] shrink-0 mt-0.5" />
            <span>{c.searchesLiveBanner(layerTotals.searches)}</span>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
            <TriangleAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>{c.searchesBannerTitle}</strong> {c.searchesBannerBodyBefore}{' '}
              <strong>{c.searchesBannerZero}</strong> {c.searchesBannerBodyAfter}
            </span>
          </div>
        ))}

      {/* Historical layers contextual / honest missing-data banners */}
      {isHistoricalLayer &&
        (!isLevel1Or2 ? (
          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
            <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <span>{c.monthlyRestrictedBanner}</span>
          </div>
        ) : statsMonthlyLoading ? (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-[#EA580C] animate-spin shrink-0" />
            <span>{c.monthlyLoadingBanner}</span>
          </div>
        ) : !monthlyFieldSupport.hasSnapshot ? (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-start gap-2">
              <TriangleAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{c.monthlyMissingBanner(periodTag)}</span>
            </span>
            {onJumpToStatsMonthly && (
              <button
                type="button"
                onClick={onJumpToStatsMonthly}
                className="px-3 py-1 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>{c.recalcCta}</span>
                <ArrowRight className="w-3 h-3 text-[#EA580C]" />
              </button>
            )}
          </div>
        ) : isOutdatedSnapshotForLayer ? (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-start gap-2">
              <TriangleAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{c.monthlyOutdatedBanner(periodTag)}</span>
            </span>
            {onJumpToStatsMonthly && (
              <button
                type="button"
                onClick={onJumpToStatsMonthly}
                className="px-3 py-1 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>{c.recalcCta}</span>
                <ArrowRight className="w-3 h-3 text-[#EA580C]" />
              </button>
            )}
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#0B2545] flex items-start gap-2">
            {layer === 'uniqueTourists' ? (
              <Users className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            ) : layer === 'declaredServiceUnits' ? (
              <Moon className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
            ) : layer === 'topCategory' ? (
              <Tag className="w-4 h-4 text-[#0B2545] shrink-0 mt-0.5" />
            ) : (
              <CalendarCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            )}
            <span>
              {layer === 'uniqueTourists'
                ? c.monthlyTouristsNote(periodTag)
                : layer === 'declaredServiceUnits'
                  ? c.monthlyUnitsNote(periodTag)
                  : layer === 'topCategory'
                    ? c.monthlyTopCatNote(periodTag)
                    : c.monthlyBookingsNote(periodTag)}
            </span>
          </div>
        ))}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Reused Angola GPS Map */}
        <div className="lg:col-span-8 min-w-0">
          <NhimyGoogleMap
            center={ANGOLA_MAP_CENTER}
            zoom={5}
            heightStyle="380px"
            markers={mapMarkers}
            selectedMarkerId={selectedProvinceId}
            onSelectMarker={(provId) => setSelectedProvinceId(provId)}
            provinceName={`Angola · ${mapProvinceLabel}`}
          />
        </div>

        {/* Selected Province Real Summary Panel */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3 text-xs">
          {selectedStats && (
            <>
              <div className="space-y-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    {c.panelEyebrow}
                  </span>
                  <h4 className="text-lg font-extrabold text-[#0B2545] mt-0.5">
                    {selectedStats.name}
                  </h4>
                  <p className="text-slate-500">
                    {c.capitalPrefix}: {selectedStats.capital}
                  </p>
                </div>

                {/* Live metrics (unchanged) */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <span className="text-[10px] font-semibold text-slate-500 block">
                      {c.activeEntitiesLabel}
                    </span>
                    <span className="text-lg font-extrabold text-[#EA580C] tabular-nums">
                      {selectedStats.activeEntities}
                    </span>
                    <span className="text-[10px] text-slate-600 block tabular-nums">
                      {c.ofTotal(selectedStats.totalEntities)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <span className="text-[10px] font-semibold text-slate-600 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                      <span>{c.verifiedLabel}</span>
                    </span>
                    <span className="text-lg font-extrabold text-emerald-700 tabular-nums">
                      {selectedStats.verifiedEntities}
                    </span>
                    <span className="text-[10px] text-slate-600 block tabular-nums">
                      {c.pendingGps(selectedStats.pendingGps)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <span className="text-[10px] font-semibold text-slate-600 block">
                      {c.sosAlertsLabel}
                    </span>
                    <span className="text-lg font-extrabold text-rose-700 tabular-nums">
                      {selectedStats.sosCount}
                    </span>
                    <span className="text-[10px] text-slate-600 block tabular-nums">
                      {c.openCount(selectedStats.openSosCount)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <span className="text-[10px] font-semibold text-slate-600 block">
                      {c.reportsLabel}
                    </span>
                    <span className="text-lg font-extrabold text-amber-700 tabular-nums">
                      {selectedStats.reportsCount}
                    </span>
                    <span className="text-[10px] text-slate-600 block tabular-nums">
                      {c.openReportsCount(selectedStats.openReportsCount)}
                    </span>
                  </div>
                </div>

                <div
                  className={`p-2.5 rounded-xl bg-white flex items-center justify-between gap-2 ${
                    searchDataLoaded
                      ? 'border border-slate-200'
                      : 'border border-dashed border-slate-300'
                  }`}
                >
                  <span className="text-[11px] font-semibold text-slate-600">
                    {c.searchesQueriesLabel}
                  </span>
                  {searchDataLoaded ? (
                    <span className="text-sm font-extrabold text-[#0B2545] tabular-nums">
                      {selectedStats.searchesCount}
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-slate-500">{c.noRealData}</span>
                  )}
                </div>

                {/* Historical statsMonthly summary for selected province (L1/L2) */}
                {isLevel1Or2 && (
                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                      {c.monthlySectionTitle(periodTag)}
                    </span>

                    {!monthlyFieldSupport.hasSnapshot ? (
                      <div className="p-2.5 rounded-xl bg-white border border-dashed border-slate-300 text-[11px] text-slate-500 font-semibold">
                        {c.monthlySectionMissing}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2 rounded-xl bg-white border border-slate-200">
                            <span className="text-[10px] font-semibold text-slate-500 block">
                              {c.monthlyBookingsLabel}
                            </span>
                            <span className="text-base font-extrabold text-emerald-700 tabular-nums">
                              {selectedStats.completedBookings}
                            </span>
                          </div>
                          <div className="p-2 rounded-xl bg-white border border-slate-200">
                            <span className="text-[10px] font-semibold text-slate-500 block">
                              {c.monthlyTouristsLabel}
                            </span>
                            {monthlyFieldSupport.hasTourists ? (
                              <>
                                <span className="text-base font-extrabold text-sky-700 tabular-nums">
                                  {selectedStats.uniqueTourists}
                                </span>
                                <span className="text-[9px] text-slate-500 block">
                                  {c.monthlyTouristsSub}
                                </span>
                              </>
                            ) : (
                              <span className="text-[10px] font-bold text-amber-700 block mt-1">
                                {c.recalcNeededShort}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="p-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-semibold text-slate-500 block">
                              {c.monthlyUnitsLabel}
                            </span>
                            {monthlyFieldSupport.hasUnits && (
                              <span className="text-[10px] text-slate-500 tabular-nums">
                                {c.monthlyUnitsSysSub(selectedStats.systemServiceUnits)}
                              </span>
                            )}
                          </div>
                          {monthlyFieldSupport.hasUnits ? (
                            <span className="text-base font-extrabold text-violet-700 tabular-nums">
                              {selectedStats.declaredServiceUnits}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-amber-700">
                              {c.recalcNeededShort}
                            </span>
                          )}
                        </div>

                        <div className="p-2 rounded-xl bg-white border border-slate-200 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-semibold text-slate-500">
                              {c.monthlyTopCatLabel}
                            </span>
                            {!monthlyFieldSupport.hasTopCategory ? (
                              <span className="text-[10px] font-bold text-amber-700">
                                {c.recalcNeededShort}
                              </span>
                            ) : selectedStats.topCategory && selectedStats.topCategorySearches > 0 ? (
                              <span className="text-[11px] font-extrabold text-[#0B2545] tabular-nums">
                                {getCategoryLabel(selectedStats.topCategory)} (
                                {selectedStats.topCategorySearches})
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-500">
                                {c.monthlyTopCatEmpty}
                              </span>
                            )}
                          </div>

                          {monthlyFieldSupport.hasTopCategory &&
                            selectedCategoryEntries.length > 0 && (
                              <div className="pt-1 border-t border-slate-100 space-y-1">
                                <span className="text-[9px] font-bold uppercase text-slate-400 block">
                                  {c.monthlyTopCatBreakdownTitle}
                                </span>
                                {selectedCategoryEntries.slice(0, 4).map(([catSlug, cnt]) => {
                                  const barPct =
                                    selectedStats.topCategorySearches > 0
                                      ? Math.max(
                                          8,
                                          Math.round((cnt / selectedStats.topCategorySearches) * 100)
                                        )
                                      : 0;
                                  return (
                                    <div key={catSlug} className="space-y-0.5">
                                      <div className="flex justify-between text-[10px] text-slate-600 tabular-nums">
                                        <span className="truncate">{getCategoryLabel(catSlug)}</span>
                                        <span className="font-bold text-[#0B2545]">{cnt}</span>
                                      </div>
                                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                        <div
                                          className="h-full rounded-full"
                                          style={{
                                            width: `${barPct}%`,
                                            backgroundColor: CATEGORY_COLORS[catSlug] || '#0B2545',
                                          }}
                                        />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onFilterEntitiesByProvince(selectedStats.provinceId)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>{c.filterBtn(selectedStats.name)}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Compact 21-province clickable heatmap intensity matrix */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 mb-2">
          <span className="font-bold text-slate-600">{c.matrixTitle}</span>
          <span>{intensityLabel}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-1.5">
          {statsByProvince.map((s) => {
            const val = getLayerValue(s);
            const ratio = maxLayerValue > 0 ? val / maxLayerValue : 0;
            const isSelected = selectedProvinceId === s.provinceId;

            let toneClass = 'bg-slate-50 text-slate-600 border-slate-200';
            if (layerDataReady && val > 0) {
              if (layer === 'incidentsSos') {
                toneClass =
                  ratio >= 0.66
                    ? 'bg-rose-600 text-white border-rose-700'
                    : ratio >= 0.33
                      ? 'bg-rose-200 text-rose-950 border-rose-300'
                      : 'bg-rose-50 text-rose-900 border-rose-200';
              } else if (layer === 'searches') {
                toneClass =
                  ratio >= 0.66
                    ? 'bg-[#0B2545] text-white border-[#0B2545]'
                    : ratio >= 0.33
                      ? 'bg-blue-200 text-[#0B2545] border-blue-300'
                      : 'bg-blue-50 text-[#0B2545] border-blue-200';
              } else if (layer === 'completedBookings') {
                toneClass =
                  ratio >= 0.66
                    ? 'bg-emerald-700 text-white border-emerald-800'
                    : ratio >= 0.33
                      ? 'bg-emerald-200 text-emerald-950 border-emerald-300'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-200';
              } else if (layer === 'uniqueTourists') {
                toneClass =
                  ratio >= 0.66
                    ? 'bg-sky-700 text-white border-sky-800'
                    : ratio >= 0.33
                      ? 'bg-sky-200 text-sky-950 border-sky-300'
                      : 'bg-sky-50 text-sky-900 border-sky-200';
              } else if (layer === 'declaredServiceUnits') {
                toneClass =
                  ratio >= 0.66
                    ? 'bg-violet-700 text-white border-violet-800'
                    : ratio >= 0.33
                      ? 'bg-violet-200 text-violet-950 border-violet-300'
                      : 'bg-violet-50 text-violet-900 border-violet-200';
              } else if (layer === 'topCategory') {
                toneClass =
                  ratio >= 0.66
                    ? 'bg-[#0B2545] text-white border-[#0B2545]'
                    : 'bg-slate-100 text-[#0B2545] border-slate-300';
              } else {
                toneClass =
                  ratio >= 0.66
                    ? 'bg-[#EA580C] text-white border-[#C2410C]'
                    : ratio >= 0.33
                      ? 'bg-orange-200 text-orange-950 border-orange-300'
                      : 'bg-orange-50 text-orange-900 border-orange-200';
              }
            }

            const ariaLabel =
              layer === 'searches'
                ? searchDataLoaded
                  ? c.ariaSearches(s.name, s.searchesCount)
                  : c.ariaNoSearches(s.name)
                : layer === 'incidentsSos'
                  ? c.ariaIncidents(s.name, s.incidentsTotal)
                  : layer === 'activeEntities'
                    ? c.ariaActive(s.name, s.activeEntities)
                    : !layerDataReady
                      ? c.ariaHistorical(s.name, c.mapLabelInsufficient(periodTag))
                      : layer === 'topCategory'
                        ? c.ariaHistorical(
                            s.name,
                            s.topCategory && s.topCategorySearches > 0
                              ? `${getCategoryLabel(s.topCategory)} (${s.topCategorySearches})`
                              : c.monthlyTopCatEmpty
                          )
                        : c.ariaHistorical(s.name, String(val));

            return (
              <button
                key={s.provinceId}
                type="button"
                aria-pressed={isSelected}
                aria-label={ariaLabel}
                onClick={() => setSelectedProvinceId(s.provinceId)}
                className={`px-2 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${toneClass} ${
                  isSelected ? 'ring-2 ring-[#0B2545] ring-offset-1' : 'hover:opacity-90'
                }`}
              >
                <span className="block text-[10px] font-bold truncate">{s.name}</span>
                {layer === 'topCategory' && layerDataReady ? (
                  <span className="block text-[10px] font-extrabold tabular-nums truncate">
                    {s.topCategory && s.topCategorySearches > 0
                      ? `${s.topCategorySearches} · ${getCategoryLabel(s.topCategory)}`
                      : '0'}
                  </span>
                ) : (
                  <span className="block text-[11px] font-extrabold tabular-nums">
                    {!layerDataReady ? c.naShort : val}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
