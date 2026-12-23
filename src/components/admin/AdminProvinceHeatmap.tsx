import { useMemo, useState, type FC } from 'react';
import {
  Building2,
  Filter,
  MapPin,
  Search,
  ShieldCheck,
  Siren,
  TriangleAlert,
} from 'lucide-react';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { NhimyGoogleMap, type NhimyMapPin } from '../gps/NhimyGoogleMap';
import { EntityProfileDoc, Language, ModerationReportDoc, SosAlertDoc } from '../../types';
import { useTranslation } from '../../i18n';

type HeatmapLayer = 'activeEntities' | 'searches' | 'incidentsSos';

interface AdminProvinceHeatmapProps {
  entities: EntityProfileDoc[];
  sosAlerts: SosAlertDoc[];
  moderationReports: ModerationReportDoc[];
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
}

const ANGOLA_MAP_CENTER = { lat: -11.2027, lng: 17.8739 };

const COPY: Record<
  Language,
  {
    eyebrow: string;
    title: string;
    subtitle: (provs: number, active: number, incidents: number) => string;
    layersAria: string;
    layerActive: string;
    layerSearches: string;
    layerIncidents: string;
    mapLabelActive: (active: number, verified: number) => string;
    mapLabelIncidents: (sos: number, reports: number) => string;
    mapLabelNoSearches: string;
    capitalPrefix: string;
    searchesBannerTitle: string;
    searchesBannerBodyBefore: string;
    searchesBannerZero: string;
    searchesBannerBodyAfter: string;
    mapProvinceActive: string;
    mapProvinceIncidents: string;
    mapProvinceSearches: string;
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
    filterBtn: (prov: string) => string;
    matrixTitle: string;
    intensityActive: string;
    intensityIncidents: string;
    intensitySearches: string;
    ariaNoSearches: (prov: string) => string;
    ariaIncidents: (prov: string, n: number) => string;
    ariaActive: (prov: string, n: number) => string;
    naShort: string;
  }
> = {
  pt: {
    eyebrow: 'Mapa de Calor · 21 Províncias de Angola',
    title: 'Atividade real por província',
    subtitle: (provs, active, incidents) =>
      `${provs}/21 províncias com entidades registadas · ${active} ativas · ${incidents} ocorrências/SOS.`,
    layersAria: 'Camadas de atividade do mapa de calor',
    layerActive: 'Entidades ativas',
    layerSearches: 'Pesquisas (N/D)',
    layerIncidents: 'Ocorrências / SOS',
    mapLabelActive: (a, v) => `${a} ativas · ${v} verificadas`,
    mapLabelIncidents: (s, r) => `${s} SOS · ${r} denúncias`,
    mapLabelNoSearches: 'Sem dados reais de pesquisas no Firestore',
    capitalPrefix: 'Capital',
    searchesBannerTitle: 'Pesquisas / consultas: Sem dados reais.',
    searchesBannerBodyBefore:
      'Ainda não existe coleção de histórico de pesquisas de turistas gravada no Firestore, por isso todos os valores permanecem em',
    searchesBannerZero: '0 / Sem dados reais',
    searchesBannerBodyAfter: '(zero estimativas).',
    mapProvinceActive: 'Entidades ativas',
    mapProvinceIncidents: 'Ocorrências / SOS',
    mapProvinceSearches: 'Pesquisas (Sem dados reais)',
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
    filterBtn: (prov) => `Filtrar ${prov} em Entidades`,
    matrixTitle: 'Todas as 21 províncias (clique para selecionar)',
    intensityActive: 'Intensidade: entidades ativas',
    intensityIncidents: 'Intensidade: SOS + denúncias',
    intensitySearches: 'Intensidade: sem dados reais',
    ariaNoSearches: (prov) => `${prov}: sem dados reais de pesquisas`,
    ariaIncidents: (prov, n) => `${prov}: ${n} ocorrências e SOS`,
    ariaActive: (prov, n) => `${prov}: ${n} entidades ativas`,
    naShort: 'N/D',
  },
  en: {
    eyebrow: 'Heatmap · 21 Provinces of Angola',
    title: 'Real activity by province',
    subtitle: (provs, active, incidents) =>
      `${provs}/21 provinces with registered entities · ${active} active · ${incidents} incidents/SOS.`,
    layersAria: 'Heatmap activity layers',
    layerActive: 'Active entities',
    layerSearches: 'Searches (N/A)',
    layerIncidents: 'Incidents / SOS',
    mapLabelActive: (a, v) => `${a} active · ${v} verified`,
    mapLabelIncidents: (s, r) => `${s} SOS · ${r} reports`,
    mapLabelNoSearches: 'No real search data in Firestore',
    capitalPrefix: 'Capital',
    searchesBannerTitle: 'Searches / queries: No real data.',
    searchesBannerBodyBefore:
      'There is no tourist search history collection stored in Firestore yet, so all values remain at',
    searchesBannerZero: '0 / No real data',
    searchesBannerBodyAfter: '(zero estimates).',
    mapProvinceActive: 'Active entities',
    mapProvinceIncidents: 'Incidents / SOS',
    mapProvinceSearches: 'Searches (No real data)',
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
    filterBtn: (prov) => `Filter ${prov} in Entities`,
    matrixTitle: 'All 21 provinces (click to select)',
    intensityActive: 'Intensity: active entities',
    intensityIncidents: 'Intensity: SOS + reports',
    intensitySearches: 'Intensity: no real data',
    ariaNoSearches: (prov) => `${prov}: no real search data`,
    ariaIncidents: (prov, n) => `${prov}: ${n} incidents and SOS`,
    ariaActive: (prov, n) => `${prov}: ${n} active entities`,
    naShort: 'N/A',
  },
  fr: {
    eyebrow: 'Carte Thermique · 21 Provinces d’Angola',
    title: 'Activité réelle par province',
    subtitle: (provs, active, incidents) =>
      `${provs}/21 provinces avec entités enregistrées · ${active} actives · ${incidents} incidents/SOS.`,
    layersAria: 'Couches d’activité de la carte thermique',
    layerActive: 'Entités actives',
    layerSearches: 'Recherches (N/D)',
    layerIncidents: 'Incidents / SOS',
    mapLabelActive: (a, v) => `${a} actives · ${v} vérifiées`,
    mapLabelIncidents: (s, r) => `${s} SOS · ${r} signalements`,
    mapLabelNoSearches: 'Aucune donnée réelle de recherche dans Firestore',
    capitalPrefix: 'Capitale',
    searchesBannerTitle: 'Recherches / requêtes : Aucune donnée réelle.',
    searchesBannerBodyBefore:
      'Aucune collection d’historique de recherches de touristes n’est encore enregistrée dans Firestore ; toutes les valeurs restent donc à',
    searchesBannerZero: '0 / Aucune donnée réelle',
    searchesBannerBodyAfter: '(zéro estimation).',
    mapProvinceActive: 'Entités actives',
    mapProvinceIncidents: 'Incidents / SOS',
    mapProvinceSearches: 'Recherches (Aucune donnée réelle)',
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
    filterBtn: (prov) => `Filtrer ${prov} dans Entités`,
    matrixTitle: 'Les 21 provinces (cliquer pour sélectionner)',
    intensityActive: 'Intensité : entités actives',
    intensityIncidents: 'Intensité : SOS + signalements',
    intensitySearches: 'Intensité : aucune donnée réelle',
    ariaNoSearches: (prov) => `${prov} : aucune donnée réelle de recherche`,
    ariaIncidents: (prov, n) => `${prov} : ${n} incidents et SOS`,
    ariaActive: (prov, n) => `${prov} : ${n} entités actives`,
    naShort: 'N/D',
  },
};

export const AdminProvinceHeatmap: FC<AdminProvinceHeatmapProps> = ({
  entities,
  sosAlerts,
  moderationReports,
  onFilterEntitiesByProvince,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];
  const [layer, setLayer] = useState<HeatmapLayer>('activeEntities');
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('luanda');

  const statsByProvince = useMemo<ProvinceStats[]>(() => {
    const entityProvinceMap = new Map<string, string>();
    for (const ent of entities) {
      entityProvinceMap.set(ent.id, ent.primaryProvinceId);
    }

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
      };
    });
  }, [entities, sosAlerts, moderationReports]);

  const maxLayerValue = useMemo(() => {
    if (layer === 'searches') return 0;
    return statsByProvince.reduce((max, s) => {
      const v = layer === 'activeEntities' ? s.activeEntities : s.incidentsTotal;
      return v > max ? v : max;
    }, 0);
  }, [statsByProvince, layer]);

  const layerColor =
    layer === 'activeEntities' ? '#EA580C' : layer === 'incidentsSos' ? '#DC2626' : '#64748B';

  const mapMarkers = useMemo<NhimyMapPin[]>(() => {
    return statsByProvince.map((s) => {
      const value =
        layer === 'activeEntities'
          ? s.activeEntities
          : layer === 'incidentsSos'
            ? s.incidentsTotal
            : 0;
      const label =
        layer === 'activeEntities'
          ? c.mapLabelActive(s.activeEntities, s.verifiedEntities)
          : layer === 'incidentsSos'
            ? c.mapLabelIncidents(s.sosCount, s.reportsCount)
            : c.mapLabelNoSearches;

      return {
        id: s.provinceId,
        name: s.name,
        latitude: s.lat,
        longitude: s.lng,
        referencePoint: `${c.capitalPrefix}: ${s.capital}`,
        heatBubble: {
          value,
          max: maxLayerValue,
          color: layerColor,
          label,
          isSelected: selectedProvinceId === s.provinceId,
        },
      };
    });
  }, [statsByProvince, layer, maxLayerValue, layerColor, selectedProvinceId, c]);

  const selectedStats =
    statsByProvince.find((s) => s.provinceId === selectedProvinceId) || statsByProvince[0];

  const layerTotals = useMemo(() => {
    const activeEntities = statsByProvince.reduce((sum, s) => sum + s.activeEntities, 0);
    const incidents = statsByProvince.reduce((sum, s) => sum + s.incidentsTotal, 0);
    const provincesWithData = statsByProvince.filter((s) => s.totalEntities > 0).length;
    return { activeEntities, incidents, provincesWithData };
  }, [statsByProvince]);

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

        {/* Selectable real layers */}
        <div
          role="group"
          aria-label={c.layersAria}
          className="flex flex-wrap items-center gap-1.5 text-xs"
        >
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
            <span>{c.layerSearches}</span>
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
      </div>

      {/* Explicit zero-fiction banner for searches layer */}
      {layer === 'searches' && (
        <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
          <TriangleAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong>{c.searchesBannerTitle}</strong> {c.searchesBannerBodyBefore}{' '}
            <strong>{c.searchesBannerZero}</strong> {c.searchesBannerBodyAfter}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Reused Angola GPS Map */}
        <div className="lg:col-span-8 min-w-0">
          <NhimyGoogleMap
            center={ANGOLA_MAP_CENTER}
            zoom={5}
            heightStyle="360px"
            markers={mapMarkers}
            selectedMarkerId={selectedProvinceId}
            onSelectMarker={(provId) => setSelectedProvinceId(provId)}
            provinceName={`Angola · ${
              layer === 'activeEntities'
                ? c.mapProvinceActive
                : layer === 'incidentsSos'
                  ? c.mapProvinceIncidents
                  : c.mapProvinceSearches
            }`}
          />
        </div>

        {/* Selected Province Real Summary Panel */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-4 text-xs">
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

                <div className="p-2.5 rounded-xl bg-white border border-dashed border-slate-300 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-600">
                    {c.searchesQueriesLabel}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">{c.noRealData}</span>
                </div>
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
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
          <span className="font-bold text-slate-600">{c.matrixTitle}</span>
          <span>
            {layer === 'activeEntities'
              ? c.intensityActive
              : layer === 'incidentsSos'
                ? c.intensityIncidents
                : c.intensitySearches}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-1.5">
          {statsByProvince.map((s) => {
            const val =
              layer === 'activeEntities'
                ? s.activeEntities
                : layer === 'incidentsSos'
                  ? s.incidentsTotal
                  : 0;
            const ratio = maxLayerValue > 0 ? val / maxLayerValue : 0;
            const isSelected = selectedProvinceId === s.provinceId;
            const toneClass =
              val === 0
                ? 'bg-slate-50 text-slate-600 border-slate-200'
                : layer === 'incidentsSos'
                  ? ratio >= 0.66
                    ? 'bg-rose-600 text-white border-rose-700'
                    : ratio >= 0.33
                      ? 'bg-rose-200 text-rose-950 border-rose-300'
                      : 'bg-rose-50 text-rose-900 border-rose-200'
                  : ratio >= 0.66
                    ? 'bg-[#EA580C] text-white border-[#C2410C]'
                    : ratio >= 0.33
                      ? 'bg-orange-200 text-orange-950 border-orange-300'
                      : 'bg-orange-50 text-orange-900 border-orange-200';
            return (
              <button
                key={s.provinceId}
                type="button"
                aria-pressed={isSelected}
                aria-label={
                  layer === 'searches'
                    ? c.ariaNoSearches(s.name)
                    : layer === 'incidentsSos'
                      ? c.ariaIncidents(s.name, s.incidentsTotal)
                      : c.ariaActive(s.name, s.activeEntities)
                }
                onClick={() => setSelectedProvinceId(s.provinceId)}
                className={`px-2 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${toneClass} ${
                  isSelected ? 'ring-2 ring-[#0B2545] ring-offset-1' : 'hover:opacity-90'
                }`}
              >
                <span className="block text-[10px] font-bold truncate">{s.name}</span>
                <span className="block text-[11px] font-extrabold tabular-nums">
                  {layer === 'searches' ? c.naShort : val}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
