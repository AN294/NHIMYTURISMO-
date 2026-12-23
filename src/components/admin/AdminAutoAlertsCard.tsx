import { useMemo, useState, type FC } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BellRing,
  CheckCircle2,
  MapPinOff,
  MessageSquareWarning,
} from 'lucide-react';
import { AdminAlertKind, AdminAutoAlert } from '../../lib/adminAlerts';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { useTranslation } from '../../i18n';
import { Language } from '../../types';

interface AdminAutoAlertsCardProps {
  alerts: AdminAutoAlert[];
  onJumpToEntity: (entityId: string) => void;
  onJumpToReport: (reportId: string) => void;
}

const COPY: Record<
  Language,
  {
    heading: (n: number) => string;
    criticalCount: (n: number) => string;
    filterAria: string;
    filterAll: (n: number) => string;
    filterBadge: (n: number) => string;
    filterGps: (n: number) => string;
    filterReport: (n: number) => string;
    emptyAll: string;
    emptyFiltered: string;
    expiredAgo: (days: number, ref: string) => string;
    expiresToday: (ref: string) => string;
    expiresIn: (days: number, ref: string) => string;
    staleGps: (days: number) => string;
    staleReport: (ref: string) => string;
    criticalBadge: string;
    openEntity: string;
    openReport: string;
  }
> = {
  pt: {
    heading: (n) => `Alertas Automáticos em Tempo Real (${n})`,
    criticalCount: (n) => `${n} críticos`,
    filterAria: 'Filtrar alertas automáticos',
    filterAll: (n) => `Todos (${n})`,
    filterBadge: (n) => `Selos ≤30d (${n})`,
    filterGps: (n) => `GPS >7d (${n})`,
    filterReport: (n) => `Denúncias >48h (${n})`,
    emptyAll:
      'Nenhum alerta automático ativo neste momento (regras avaliadas sobre dados reais do Firestore).',
    emptyFiltered: 'Nenhum alerta nesta categoria de filtro.',
    expiredAgo: (days, ref) => `Selo expirado há ${days}d (${ref})`,
    expiresToday: (ref) => `Selo expira hoje (${ref})`,
    expiresIn: (days, ref) => `Selo expira em ${days}d (${ref})`,
    staleGps: (days) => `Verificação GPS pendente há ${days} dias`,
    staleReport: (ref) => `Denúncia aberta / em revisão há ${ref}`,
    criticalBadge: 'Crítico',
    openEntity: 'Abrir entidade',
    openReport: 'Abrir denúncia',
  },
  en: {
    heading: (n) => `Real-Time Automatic Alerts (${n})`,
    criticalCount: (n) => `${n} critical`,
    filterAria: 'Filter automatic alerts',
    filterAll: (n) => `All (${n})`,
    filterBadge: (n) => `Badges ≤30d (${n})`,
    filterGps: (n) => `GPS >7d (${n})`,
    filterReport: (n) => `Reports >48h (${n})`,
    emptyAll:
      'No active automatic alerts right now (rules evaluated on live Firestore data).',
    emptyFiltered: 'No alerts in this filter category.',
    expiredAgo: (days, ref) => `Badge expired ${days}d ago (${ref})`,
    expiresToday: (ref) => `Badge expires today (${ref})`,
    expiresIn: (days, ref) => `Badge expires in ${days}d (${ref})`,
    staleGps: (days) => `GPS verification pending for ${days} days`,
    staleReport: (ref) => `Report open / under review for ${ref}`,
    criticalBadge: 'Critical',
    openEntity: 'Open entity',
    openReport: 'Open report',
  },
  fr: {
    heading: (n) => `Alertes Automatiques en Temps Réel (${n})`,
    criticalCount: (n) => `${n} critiques`,
    filterAria: 'Filtrer les alertes automatiques',
    filterAll: (n) => `Toutes (${n})`,
    filterBadge: (n) => `Labels ≤30j (${n})`,
    filterGps: (n) => `GPS >7j (${n})`,
    filterReport: (n) => `Signalements >48h (${n})`,
    emptyAll:
      'Aucune alerte automatique active pour le moment (règles évaluées sur les données réelles de Firestore).',
    emptyFiltered: 'Aucune alerte dans cette catégorie de filtre.',
    expiredAgo: (days, ref) => `Label expiré il y a ${days}j (${ref})`,
    expiresToday: (ref) => `Le label expire aujourd’hui (${ref})`,
    expiresIn: (days, ref) => `Le label expire dans ${days}j (${ref})`,
    staleGps: (days) => `Vérification GPS en attente depuis ${days} jours`,
    staleReport: (ref) => `Signalement ouvert / en cours depuis ${ref}`,
    criticalBadge: 'Critique',
    openEntity: 'Ouvrir l’entité',
    openReport: 'Ouvrir le signalement',
  },
};

export const AdminAutoAlertsCard: FC<AdminAutoAlertsCardProps> = ({
  alerts,
  onJumpToEntity,
  onJumpToReport,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];
  const [filterKind, setFilterKind] = useState<'all' | AdminAlertKind>('all');

  const counts = useMemo(() => {
    return {
      all: alerts.length,
      badge_expiring: alerts.filter((a) => a.kind === 'badge_expiring').length,
      stale_gps: alerts.filter((a) => a.kind === 'stale_gps').length,
      stale_report: alerts.filter((a) => a.kind === 'stale_report').length,
      critical: alerts.filter((a) => a.severity === 'critical').length,
    };
  }, [alerts]);

  const visibleAlerts = useMemo(() => {
    if (filterKind === 'all') return alerts;
    return alerts.filter((a) => a.kind === filterKind);
  }, [alerts, filterKind]);

  return (
    <div
      id="admin-auto-alerts-section"
      className={`p-4 rounded-2xl border space-y-3 ${
        counts.critical > 0
          ? 'bg-amber-50/80 border-amber-300'
          : counts.all > 0
            ? 'bg-slate-50 border-slate-200'
            : 'bg-emerald-50/70 border-emerald-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BellRing
            className={`w-4 h-4 shrink-0 ${
              counts.critical > 0
                ? 'text-amber-700'
                : counts.all > 0
                  ? 'text-[#0B2545]'
                  : 'text-emerald-700'
            }`}
          />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B2545]">
            {c.heading(counts.all)}
          </h3>
          {counts.critical > 0 && (
            <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-extrabold uppercase">
              {c.criticalCount(counts.critical)}
            </span>
          )}
        </div>

        <div
          role="group"
          aria-label={c.filterAria}
          className="flex flex-wrap items-center gap-1.5 text-[11px]"
        >
          {(
            [
              { key: 'all', label: c.filterAll(counts.all) },
              { key: 'badge_expiring', label: c.filterBadge(counts.badge_expiring) },
              { key: 'stale_gps', label: c.filterGps(counts.stale_gps) },
              { key: 'stale_report', label: c.filterReport(counts.stale_report) },
            ] as const
          ).map((chip) => (
            <button
              key={chip.key}
              type="button"
              aria-pressed={filterKind === chip.key}
              onClick={() => setFilterKind(chip.key)}
              className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer transition-colors ${
                filterKind === chip.key
                  ? 'bg-[#0B2545] text-white border-[#0B2545]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {visibleAlerts.length === 0 ? (
        <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs text-emerald-800 flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{counts.all === 0 ? c.emptyAll : c.emptyFiltered}</span>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {visibleAlerts.map((alert) => {
            const provName = alert.provinceId
              ? ANGOLA_PROVINCES.find((p) => p.id === alert.provinceId)?.name || alert.provinceId
              : null;

            const icon =
              alert.kind === 'badge_expiring' ? (
                <Award className="w-4 h-4 text-amber-600 shrink-0" />
              ) : alert.kind === 'stale_gps' ? (
                <MapPinOff className="w-4 h-4 text-[#EA580C] shrink-0" />
              ) : (
                <MessageSquareWarning className="w-4 h-4 text-rose-600 shrink-0" />
              );

            const refLabel = alert.referenceDateLabel || '—';
            const detailText =
              alert.kind === 'badge_expiring'
                ? alert.daysUntilExpiry !== undefined && alert.daysUntilExpiry < 0
                  ? c.expiredAgo(Math.abs(alert.daysUntilExpiry), refLabel)
                  : alert.daysUntilExpiry === 0
                    ? c.expiresToday(refLabel)
                    : c.expiresIn(alert.daysUntilExpiry ?? 0, refLabel)
                : alert.kind === 'stale_gps'
                  ? c.staleGps(alert.ageDays ?? 0)
                  : c.staleReport(alert.referenceDateLabel || `${alert.ageDays ?? 0}d`);

            return (
              <div
                key={alert.id}
                className="p-3 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="mt-0.5">{icon}</div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <strong className="text-[#0B2545] truncate">{alert.title}</strong>
                      {provName && (
                        <span className="text-[10px] font-semibold text-slate-600">
                          · {provName}
                        </span>
                      )}
                      {alert.severity === 'critical' && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-bold uppercase">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          {c.criticalBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">{detailText}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    alert.targetType === 'entity'
                      ? onJumpToEntity(alert.targetId)
                      : onJumpToReport(alert.targetId)
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span>{alert.targetType === 'entity' ? c.openEntity : c.openReport}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
