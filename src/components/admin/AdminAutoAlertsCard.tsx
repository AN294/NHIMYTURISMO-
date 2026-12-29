import { useMemo, useState, type FC } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BellRing,
  CalendarClock,
  CameraOff,
  CheckCircle2,
  FileWarning,
  FileX2,
  MapPinOff,
  MessageSquareWarning,
} from 'lucide-react';
import { AdminAlertKind, AdminAutoAlert } from '../../lib/adminAlerts';
import { getMissingComplianceFieldLabel } from '../../lib/entityCompliance';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { useTranslation } from '../../i18n';
import { Language } from '../../types';

interface AdminAutoAlertsCardProps {
  alerts: AdminAutoAlert[];
  onJumpToEntity: (entityId: string) => void;
  onJumpToReport: (reportId: string) => void;
  expiredReconcilePendingCount?: number;
  onOpenExpiredReconciliationPreview?: () => void;
}

const COPY: Record<
  Language,
  {
    heading: (n: number) => string;
    criticalCount: (n: number) => string;
    filterAria: string;
    filterAll: (n: number) => string;
    filterDocExpiring: (n: number) => string;
    filterMissingCompliance: (n: number) => string;
    filterMonthlyClosing: (n: number) => string;
    filterBadge: (n: number) => string;
    filterGps: (n: number) => string;
    filterReport: (n: number) => string;
    filterMissingPhoto: (n: number) => string;
    emptyAll: string;
    emptyFiltered: string;
    expiredAgo: (days: number, ref: string) => string;
    expiresToday: (ref: string) => string;
    expiresIn: (days: number, ref: string) => string;
    docExpiredAgo: (days: number, ref: string) => string;
    docExpiresToday: (ref: string) => string;
    docExpiresIn: (days: number, ref: string, tier: string) => string;
    missingCompliancePrefix: string;
    staleGps: (days: number) => string;
    staleReport: (ref: string) => string;
    missingDoorPhoto: string;
    monthlyClosingOverdue: (period: string, months: number) => string;
    criticalBadge: string;
    openEntity: string;
    openReport: string;
    reconcileBtn: (n: number) => string;
  }
> = {
  pt: {
    heading: (n) => `Alertas Automáticos em Tempo Real (${n})`,
    criticalCount: (n) => `${n} críticos`,
    filterAria: 'Filtrar alertas automáticos',
    filterAll: (n) => `Todos (${n})`,
    filterDocExpiring: (n) => `Alvarás ≤30d (${n})`,
    filterMissingCompliance: (n) => `Dados fiscais (${n})`,
    filterMonthlyClosing: (n) => `Fechos mensais (${n})`,
    filterBadge: (n) => `Selos ≤30d (${n})`,
    filterGps: (n) => `GPS >7d (${n})`,
    filterReport: (n) => `Denúncias >48h (${n})`,
    filterMissingPhoto: (n) => `Sem foto porta (${n})`,
    emptyAll:
      'Nenhum alerta automático ativo neste momento (regras avaliadas sobre dados reais do Firestore).',
    emptyFiltered: 'Nenhum alerta nesta categoria de filtro.',
    expiredAgo: (days, ref) => `Selo expirado há ${days}d (${ref})`,
    expiresToday: (ref) => `Selo expira hoje (${ref})`,
    expiresIn: (days, ref) => `Selo expira em ${days}d (${ref})`,
    docExpiredAgo: (days, ref) => `Alvará/SIGTUR expirado há ${days}d (${ref})`,
    docExpiresToday: (ref) => `Alvará/SIGTUR expira hoje (${ref})`,
    docExpiresIn: (days, ref, tier) => `Alvará/SIGTUR expira em ${days}d (${ref}) · janela ${tier}`,
    missingCompliancePrefix: 'Pendência a regularizar (sem despublicar): ',
    staleGps: (days) => `Verificação GPS pendente há ${days} dias`,
    staleReport: (ref) => `Denúncia aberta / em revisão há ${ref}`,
    missingDoorPhoto:
      'Foto real da porta em falta (pendência — entidade mantida sem despublicar automaticamente)',
    monthlyClosingOverdue: (period, months) =>
      months >= 2
        ? `Fecho mensal em atraso há ${months} meses seguidos (ref.: ${period}) — ação manual necessária (suspensão sujeita a revisão)`
        : `Fecho mensal em atraso (ref.: ${period}) — ação manual disponível (ex.: remover destaque)`,
    criticalBadge: 'Crítico',
    openEntity: 'Abrir entidade',
    openReport: 'Abrir denúncia',
    reconcileBtn: (n) => `Rever transição p/ EXPIRED_DOCUMENTS (${n})`,
  },
  en: {
    heading: (n) => `Real-Time Automatic Alerts (${n})`,
    criticalCount: (n) => `${n} critical`,
    filterAria: 'Filter automatic alerts',
    filterAll: (n) => `All (${n})`,
    filterDocExpiring: (n) => `Licenses ≤30d (${n})`,
    filterMissingCompliance: (n) => `Fiscal data (${n})`,
    filterMonthlyClosing: (n) => `Monthly closings (${n})`,
    filterBadge: (n) => `Badges ≤30d (${n})`,
    filterGps: (n) => `GPS >7d (${n})`,
    filterReport: (n) => `Reports >48h (${n})`,
    filterMissingPhoto: (n) => `No door photo (${n})`,
    emptyAll:
      'No active automatic alerts right now (rules evaluated on live Firestore data).',
    emptyFiltered: 'No alerts in this filter category.',
    expiredAgo: (days, ref) => `Badge expired ${days}d ago (${ref})`,
    expiresToday: (ref) => `Badge expires today (${ref})`,
    expiresIn: (days, ref) => `Badge expires in ${days}d (${ref})`,
    docExpiredAgo: (days, ref) => `License/SIGTUR expired ${days}d ago (${ref})`,
    docExpiresToday: (ref) => `License/SIGTUR expires today (${ref})`,
    docExpiresIn: (days, ref, tier) => `License/SIGTUR expires in ${days}d (${ref}) · ${tier} window`,
    missingCompliancePrefix: 'Pending regularization (kept online): ',
    staleGps: (days) => `GPS verification pending for ${days} days`,
    staleReport: (ref) => `Report open / under review for ${ref}`,
    missingDoorPhoto:
      'Real door photo missing (pending item — entity kept intact without auto-unpublishing)',
    monthlyClosingOverdue: (period, months) =>
      months >= 2
        ? `Monthly closing overdue for ${months} consecutive months (ref.: ${period}) — manual review/suspension available`
        : `Monthly closing overdue (ref.: ${period}) — manual action available`,
    criticalBadge: 'Critical',
    openEntity: 'Open entity',
    openReport: 'Open report',
    reconcileBtn: (n) => `Review EXPIRED_DOCUMENTS move (${n})`,
  },
  fr: {
    heading: (n) => `Alertes Automatiques en Temps Réel (${n})`,
    criticalCount: (n) => `${n} critiques`,
    filterAria: 'Filtrer les alertes automatiques',
    filterAll: (n) => `Toutes (${n})`,
    filterDocExpiring: (n) => `Licences ≤30j (${n})`,
    filterMissingCompliance: (n) => `Données fiscales (${n})`,
    filterMonthlyClosing: (n) => `Clôtures mensuelles (${n})`,
    filterBadge: (n) => `Labels ≤30j (${n})`,
    filterGps: (n) => `GPS >7j (${n})`,
    filterReport: (n) => `Signalements >48h (${n})`,
    filterMissingPhoto: (n) => `Sans photo porte (${n})`,
    emptyAll:
      'Aucune alerte automatique active pour le moment (règles évaluées sur les données réelles de Firestore).',
    emptyFiltered: 'Aucune alerte dans cette catégorie de filtre.',
    expiredAgo: (days, ref) => `Label expiré il y a ${days}j (${ref})`,
    expiresToday: (ref) => `Le label expire aujourd’hui (${ref})`,
    expiresIn: (days, ref) => `Le label expire dans ${days}j (${ref})`,
    docExpiredAgo: (days, ref) => `Licence/SIGTUR expirée il y a ${days}j (${ref})`,
    docExpiresToday: (ref) => `La licence/SIGTUR expire aujourd’hui (${ref})`,
    docExpiresIn: (days, ref, tier) => `Licence/SIGTUR expire dans ${days}j (${ref}) · seuil ${tier}`,
    missingCompliancePrefix: 'En attente de régularisation (maintenue) : ',
    staleGps: (days) => `Vérification GPS en attente depuis ${days} jours`,
    staleReport: (ref) => `Signalement ouvert / en cours depuis ${ref}`,
    missingDoorPhoto:
      'Photo réelle de la porte manquante (en attente — entité conservée sans dépublication automatique)',
    monthlyClosingOverdue: (period, months) =>
      months >= 2
        ? `Clôture mensuelle en retard depuis ${months} mois consécutifs (réf. : ${period}) — action manuelle disponible`
        : `Clôture mensuelle en retard (réf. : ${period}) — action manuelle disponible`,
    criticalBadge: 'Critique',
    openEntity: 'Ouvrir l’entité',
    openReport: 'Ouvrir le signalement',
    reconcileBtn: (n) => `Prévisualiser EXPIRED_DOCUMENTS (${n})`,
  },
};

export const AdminAutoAlertsCard: FC<AdminAutoAlertsCardProps> = ({
  alerts,
  onJumpToEntity,
  onJumpToReport,
  expiredReconcilePendingCount = 0,
  onOpenExpiredReconciliationPreview,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];
  const [filterKind, setFilterKind] = useState<'all' | AdminAlertKind>('all');

  const counts = useMemo(() => {
    return {
      all: alerts.length,
      document_expiring: alerts.filter((a) => a.kind === 'document_expiring').length,
      missing_compliance_data: alerts.filter((a) => a.kind === 'missing_compliance_data').length,
      monthly_closing_overdue: alerts.filter((a) => a.kind === 'monthly_closing_overdue').length,
      badge_expiring: alerts.filter((a) => a.kind === 'badge_expiring').length,
      stale_gps: alerts.filter((a) => a.kind === 'stale_gps').length,
      stale_report: alerts.filter((a) => a.kind === 'stale_report').length,
      missing_door_photo: alerts.filter((a) => a.kind === 'missing_door_photo').length,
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
        <div className="flex flex-wrap items-center gap-2">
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
          {expiredReconcilePendingCount > 0 && onOpenExpiredReconciliationPreview && (
            <button
              type="button"
              onClick={onOpenExpiredReconciliationPreview}
              className="px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-[10px] font-extrabold cursor-pointer"
            >
              {c.reconcileBtn(expiredReconcilePendingCount)}
            </button>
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
              { key: 'document_expiring', label: c.filterDocExpiring(counts.document_expiring) },
              { key: 'missing_compliance_data', label: c.filterMissingCompliance(counts.missing_compliance_data) },
              { key: 'monthly_closing_overdue', label: c.filterMonthlyClosing(counts.monthly_closing_overdue) },
              { key: 'missing_door_photo', label: c.filterMissingPhoto(counts.missing_door_photo) },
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
              alert.kind === 'document_expiring' ? (
                <FileWarning
                  className={`w-4 h-4 shrink-0 ${
                    alert.severity === 'critical' ? 'text-rose-600' : 'text-orange-600'
                  }`}
                />
              ) : alert.kind === 'missing_compliance_data' ? (
                <FileX2 className="w-4 h-4 text-amber-600 shrink-0" />
              ) : alert.kind === 'monthly_closing_overdue' ? (
                <CalendarClock
                  className={`w-4 h-4 shrink-0 ${
                    alert.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'
                  }`}
                />
              ) : alert.kind === 'missing_door_photo' ? (
                <CameraOff className="w-4 h-4 text-rose-600 shrink-0" />
              ) : alert.kind === 'badge_expiring' ? (
                <Award className="w-4 h-4 text-amber-600 shrink-0" />
              ) : alert.kind === 'stale_gps' ? (
                <MapPinOff className="w-4 h-4 text-[#EA580C] shrink-0" />
              ) : (
                <MessageSquareWarning className="w-4 h-4 text-rose-600 shrink-0" />
              );

            const refLabel = alert.referenceDateLabel || '—';
            const tierLabel =
              alert.expiryTier === 'd7'
                ? '≤7d'
                : alert.expiryTier === 'd15'
                  ? '≤15d'
                  : alert.expiryTier === 'd30'
                    ? '≤30d'
                    : 'EXPIRED';

            const detailText =
              alert.kind === 'document_expiring'
                ? alert.daysUntilExpiry !== undefined && alert.daysUntilExpiry < 0
                  ? c.docExpiredAgo(Math.abs(alert.daysUntilExpiry), refLabel)
                  : alert.daysUntilExpiry === 0
                    ? c.docExpiresToday(refLabel)
                    : c.docExpiresIn(alert.daysUntilExpiry ?? 0, refLabel, tierLabel)
                : alert.kind === 'missing_compliance_data'
                  ? `${c.missingCompliancePrefix}${(alert.missingComplianceFields || [])
                      .map((f) => getMissingComplianceFieldLabel(f, language))
                      .join(', ')}`
                  : alert.kind === 'monthly_closing_overdue'
                    ? c.monthlyClosingOverdue(
                        alert.closingPeriodKey || refLabel,
                        alert.missingConsecutiveMonths ?? 1
                      )
                    : alert.kind === 'missing_door_photo'
                      ? c.missingDoorPhoto
                    : alert.kind === 'badge_expiring'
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
                      {alert.kind === 'document_expiring' && alert.expiryTier && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            alert.expiryTier === 'expired'
                              ? 'bg-rose-700 text-white'
                              : alert.expiryTier === 'd7'
                                ? 'bg-rose-100 text-rose-800'
                                : alert.expiryTier === 'd15'
                                  ? 'bg-orange-100 text-orange-800'
                                  : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {alert.expiryTier === 'expired'
                            ? language === 'en'
                              ? 'Expired'
                              : language === 'fr'
                                ? 'Expiré'
                                : 'Expirado'
                            : tierLabel}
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
