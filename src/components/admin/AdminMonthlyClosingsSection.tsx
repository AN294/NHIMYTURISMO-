import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Pencil,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import {
  evaluateEntityMonthlyClosingStatus,
  getEffectiveClosingValues,
  getPeriodLabel,
  getPreviousPeriodKey,
  getServiceUnitLabel,
  MONTHLY_CLOSING_LAUNCH_PERIOD,
  shiftPeriodKey,
} from '../../lib/monthlyClosing';
import {
  EntityMonthlyClosingDoc,
  EntityProfileDoc,
  Language,
  MonthlyClosingTrackingStatus,
} from '../../types';

interface AdminMonthlyClosingsSectionProps {
  entities: EntityProfileDoc[];
  language: Language;
  onJumpToEntity: (entityId: string) => void;
  onToast: (msg: string) => void;
  onError: (err: unknown) => void;
}

const formatAoa = (value: number, lang: Language): string => {
  const locale = lang === 'en' ? 'en-GB' : lang === 'fr' ? 'fr-FR' : 'pt-PT';
  return `${Math.round(value || 0).toLocaleString(locale)} Kz`;
};

const formatDateShort = (ms: number | undefined, lang: Language): string => {
  if (!ms) return '—';
  const locale = lang === 'en' ? 'en-GB' : lang === 'fr' ? 'fr-FR' : 'pt-PT';
  return new Date(ms).toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

type FilterKey =
  | 'all'
  | 'overdue_2m_plus'
  | 'overdue_1m'
  | 'pending'
  | 'confirmed'
  | 'not_required_yet';

export const AdminMonthlyClosingsSection: React.FC<AdminMonthlyClosingsSectionProps> = ({
  entities,
  language,
  onJumpToEntity,
  onToast,
  onError,
}) => {
  const {
    adminMember,
    fetchMonthlyClosingsByPeriod,
    correctEntityMonthlyClosing,
    setEntityBadge,
    toggleEntityActive,
  } = useAdminAuth();

  const canAccessFinancial = Boolean(adminMember && adminMember.level <= 2);

  const periodOptions = useMemo(() => {
    const prev = getPreviousPeriodKey();
    const list: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      list.push(shiftPeriodKey(prev, -i));
    }
    return list;
  }, []);

  const [selectedPeriod, setSelectedPeriod] = useState(periodOptions[0]);
  const [closingsByEntityId, setClosingsByEntityId] = useState<
    Record<string, EntityMonthlyClosingDoc>
  >({});
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');

  // Auditable correction modal state
  const [correctionTarget, setCorrectionTarget] = useState<EntityMonthlyClosingDoc | null>(null);
  const [corrBookings, setCorrBookings] = useState('0');
  const [corrUnits, setCorrUnits] = useState('0');
  const [corrRevenue, setCorrRevenue] = useState('0');
  const [corrStaff, setCorrStaff] = useState('0');
  const [corrReason, setCorrReason] = useState('');
  const [savingCorrection, setSavingCorrection] = useState(false);

  // Manual consequence confirmation state
  const [actionConfirm, setActionConfirm] = useState<{
    entity: EntityProfileDoc;
    kind: 'expire_badge' | 'suspend';
  } | null>(null);
  const [runningAction, setRunningAction] = useState(false);

  const loadClosings = useCallback(async () => {
    if (!canAccessFinancial) return;
    setLoading(true);
    try {
      const list = await fetchMonthlyClosingsByPeriod(selectedPeriod);
      const map: Record<string, EntityMonthlyClosingDoc> = {};
      for (const item of list) {
        map[item.entityId] = item;
      }
      setClosingsByEntityId(map);
    } catch (err) {
      onError(err);
    } finally {
      setLoading(false);
    }
  }, [canAccessFinancial, fetchMonthlyClosingsByPeriod, selectedPeriod, onError]);

  useEffect(() => {
    void loadClosings();
  }, [loadClosings]);

  const rows = useMemo(() => {
    const nowMs = Date.now();
    return entities
      .filter((ent) => ent.verificationStage !== 'rejected')
      .map((ent) => {
        const closing = closingsByEntityId[ent.id] || null;
        const evaluation = evaluateEntityMonthlyClosingStatus(ent, closing, nowMs, selectedPeriod);
        return { entity: ent, closing, evaluation };
      })
      .sort((a, b) => {
        const rank: Record<MonthlyClosingTrackingStatus, number> = {
          overdue_2m_plus: 0,
          overdue_1m: 1,
          pending: 2,
          confirmed_overdue: 3,
          confirmed_on_time: 4,
          not_required_yet: 5,
        };
        if (rank[a.evaluation.status] !== rank[b.evaluation.status]) {
          return rank[a.evaluation.status] - rank[b.evaluation.status];
        }
        return a.entity.name.localeCompare(b.entity.name);
      });
  }, [entities, closingsByEntityId, selectedPeriod]);

  const counts = useMemo(() => {
    return {
      all: rows.length,
      overdue_2m_plus: rows.filter((r) => r.evaluation.status === 'overdue_2m_plus').length,
      overdue_1m: rows.filter((r) => r.evaluation.status === 'overdue_1m').length,
      pending: rows.filter((r) => r.evaluation.status === 'pending').length,
      confirmed: rows.filter(
        (r) =>
          r.evaluation.status === 'confirmed_on_time' ||
          r.evaluation.status === 'confirmed_overdue'
      ).length,
      not_required_yet: rows.filter((r) => r.evaluation.status === 'not_required_yet').length,
    };
  }, [rows]);

  const visibleRows = useMemo(() => {
    if (filter === 'all') return rows;
    if (filter === 'confirmed') {
      return rows.filter(
        (r) =>
          r.evaluation.status === 'confirmed_on_time' ||
          r.evaluation.status === 'confirmed_overdue'
      );
    }
    return rows.filter((r) => r.evaluation.status === filter);
  }, [rows, filter]);

  const openCorrection = (closing: EntityMonthlyClosingDoc) => {
    const eff = getEffectiveClosingValues(closing);
    setCorrectionTarget(closing);
    setCorrBookings(String(eff.completedBookingsCount));
    setCorrUnits(String(eff.serviceUnitsCount));
    setCorrRevenue(String(eff.revenueAoa));
    setCorrStaff(String(eff.staffCount));
    setCorrReason('');
  };

  const handleSaveCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionTarget) return;
    if (corrReason.trim().length < 10) {
      onError(new Error('Indica um motivo obrigatório com pelo menos 10 caracteres.'));
      return;
    }
    setSavingCorrection(true);
    try {
      const updated = await correctEntityMonthlyClosing({
        entityId: correctionTarget.entityId,
        periodKey: correctionTarget.periodKey,
        correctedCompletedBookingsCount: Number(corrBookings) || 0,
        correctedServiceUnitsCount: Number(corrUnits) || 0,
        correctedRevenueAoa: Number(corrRevenue) || 0,
        correctedStaffCount: Number(corrStaff) || 0,
        correctionReason: corrReason.trim(),
      });
      setClosingsByEntityId((prev) => ({
        ...prev,
        [updated.entityId]: updated,
      }));
      setCorrectionTarget(null);
      onToast(
        `Correção administrativa registada em ${updated.entityName} (${updated.periodKey}) com histórico original preservado.`
      );
    } catch (err) {
      onError(err);
    } finally {
      setSavingCorrection(false);
    }
  };

  const handleExecuteConsequence = async () => {
    if (!actionConfirm) return;
    setRunningAction(true);
    try {
      if (actionConfirm.kind === 'expire_badge') {
        await setEntityBadge(actionConfirm.entity.id, 'expired', '');
        onToast(`Destaque removido (selo expirado) manualmente para ${actionConfirm.entity.name}.`);
      } else {
        await toggleEntityActive(actionConfirm.entity.id, false);
        onToast(`Entidade ${actionConfirm.entity.name} movida manualmente para SUSPENDED.`);
      }
      setActionConfirm(null);
    } catch (err) {
      onError(err);
    } finally {
      setRunningAction(false);
    }
  };

  if (!canAccessFinancial) {
    return null;
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[#0B2545]">
            <CalendarClock className="w-4 h-4 text-[#EA580C]" />
            <h3 className="text-base font-extrabold">
              Fechos Mensais das Entidades — Acompanhamento (Nível 1 e 2)
            </h3>
          </div>
          <p className="text-slate-500 mt-0.5 max-w-2xl">
            Corte retroativo ativo desde{' '}
            <strong>{getPeriodLabel(MONTHLY_CLOSING_LAUNCH_PERIOD, language)}</strong>. Toda a
            faturação exibida é <strong>autodeclarada (não auditada)</strong>. Consequências por
            incumprimento são sempre <strong>manuais</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            aria-label="Selecionar mês do fecho"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-[#0B2545]"
          >
            {periodOptions.map((pk) => (
              <option key={pk} value={pk}>
                {getPeriodLabel(pk, language)} ({pk})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadClosings()}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer disabled:opacity-50"
            aria-label="Recarregar fechos mensais"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {(
          [
            { key: 'all', label: `Todas (${counts.all})` },
            { key: 'overdue_2m_plus', label: `Em atraso 2m+ (${counts.overdue_2m_plus})` },
            { key: 'overdue_1m', label: `Em atraso 1m (${counts.overdue_1m})` },
            { key: 'pending', label: `Pendentes (${counts.pending})` },
            { key: 'confirmed', label: `Confirmados (${counts.confirmed})` },
            { key: 'not_required_yet', label: `Não exigível ainda (${counts.not_required_yet})` },
          ] as { key: FilterKey; label: string }[]
        ).map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={() => setFilter(chip.key)}
            className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
              filter === chip.key
                ? 'bg-[#0B2545] text-white border-[#0B2545]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Table/List */}
      {visibleRows.length === 0 ? (
        <p className="text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200">
          Nenhuma entidade neste filtro para {getPeriodLabel(selectedPeriod, language)}.
        </p>
      ) : (
        <div className="space-y-2.5 max-h-[30rem] overflow-y-auto pr-1">
          {visibleRows.map(({ entity, closing, evaluation }) => {
            const provName =
              ANGOLA_PROVINCES.find((p) => p.id === entity.primaryProvinceId)?.name ||
              entity.primaryProvinceId;
            const eff = closing ? getEffectiveClosingValues(closing) : null;
            const unitLabel = closing
              ? getServiceUnitLabel(closing.serviceUnitType, language)
              : entity.category === 'hoteis' || entity.category === 'alojamentos'
                ? 'noites'
                : 'serviços';

            return (
              <div
                key={entity.id}
                className={`p-4 rounded-xl border space-y-2.5 ${
                  evaluation.status === 'overdue_2m_plus'
                    ? 'bg-rose-50 border-rose-300'
                    : evaluation.status === 'overdue_1m'
                      ? 'bg-amber-50/80 border-amber-300'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <strong className="text-[#0B2545] truncate">{entity.name}</strong>
                    <span className="text-slate-500">· {provName}</span>
                    {entity.isActive === false && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-white text-[10px] font-bold">
                        SUSPENDED
                      </span>
                    )}
                    {entity.badgeStatus === 'expired' && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-200 text-amber-950 text-[10px] font-bold">
                        Sem destaque
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {evaluation.status === 'confirmed_on_time' && (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Confirmado no prazo
                      </span>
                    )}
                    {evaluation.status === 'confirmed_overdue' && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Confirmado em atraso
                      </span>
                    )}
                    {evaluation.status === 'pending' && (
                      <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-bold text-[10px] inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Pendente (janela dias 1–5)
                      </span>
                    )}
                    {evaluation.status === 'overdue_1m' && (
                      <span className="px-2 py-0.5 rounded bg-amber-600 text-white font-extrabold text-[10px] inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Em atraso (1.º mês)
                      </span>
                    )}
                    {evaluation.status === 'overdue_2m_plus' && (
                      <span className="px-2 py-0.5 rounded bg-rose-700 text-white font-extrabold text-[10px] inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Em atraso ({evaluation.missingConsecutiveMonths} meses seguidos)
                      </span>
                    )}
                    {evaluation.status === 'not_required_yet' && (
                      <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold text-[10px]">
                        Não exigível ainda (início {evaluation.firstRequiredPeriod})
                      </span>
                    )}
                  </div>
                </div>

                {closing && eff && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                        <div className="text-[10px] text-slate-500">Reservas concluídas</div>
                        <div className="font-extrabold text-[#0B2545] tabular-nums">
                          {eff.completedBookingsCount}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Sugerido: {closing.systemCompletedBookingsCount}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                        <div className="text-[10px] text-slate-500">Unidades ({unitLabel})</div>
                        <div className="font-extrabold text-[#0B2545] tabular-nums">
                          {eff.serviceUnitsCount}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Sugerido: {closing.systemServiceUnitsCount}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                        <div className="text-[10px] text-slate-500">Faturação (Kz)</div>
                        <div className="font-extrabold text-[#0B2545] tabular-nums">
                          {formatAoa(eff.revenueAoa, language)}
                        </div>
                        <div className="text-[10px] text-amber-800 font-bold">
                          Autodeclarado · não auditado
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                        <div className="text-[10px] text-slate-500">N.º de funcionários</div>
                        <div className="font-extrabold text-[#0B2545] tabular-nums">
                          {eff.staffCount}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Enviado: {formatDateShort(closing.submittedAtMs, language)}
                        </div>
                      </div>
                    </div>

                    {closing.notes && (
                      <p className="text-[11px] text-slate-700">
                        <strong>Nota da entidade:</strong> {closing.notes}
                      </p>
                    )}

                    {eff.isCorrected && (
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-[11px] text-amber-950 space-y-0.5">
                        <div className="font-extrabold flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                          <span>
                            Corrigido pelo Admin (#{closing.correctionCount || 1}) em{' '}
                            {formatDateShort(closing.correctedAtMs, language)} por{' '}
                            {closing.correctedByName || 'Admin'}
                          </span>
                        </div>
                        <p>
                          <strong>Valor original preservado:</strong>{' '}
                          {closing.declaredCompletedBookingsCount} reservas ·{' '}
                          {closing.declaredServiceUnitsCount} {unitLabel} ·{' '}
                          {formatAoa(closing.declaredRevenueAoa, language)} ·{' '}
                          {closing.declaredStaffCount} func.
                        </p>
                        {closing.correctionReason && (
                          <p>
                            <strong>Motivo:</strong> {closing.correctionReason}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onJumpToEntity(entity.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[#0B2545] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" /> Abrir entidade
                  </button>

                  {closing && (
                    <button
                      type="button"
                      onClick={() => openCorrection(closing)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#13355f] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" /> Corrigir (auditável)
                    </button>
                  )}

                  {evaluation.requiresAttention && entity.badgeStatus === 'active' && (
                    <button
                      type="button"
                      onClick={() => setActionConfirm({ entity, kind: 'expire_badge' })}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Award className="w-3 h-3" /> Remover destaque (manual)
                    </button>
                  )}

                  {evaluation.status === 'overdue_2m_plus' && entity.isActive !== false && (
                    <button
                      type="button"
                      onClick={() => setActionConfirm({ entity, kind: 'suspend' })}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Ban className="w-3 h-3" /> Suspender entidade (manual)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Manual consequence confirmation */}
      {actionConfirm && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => !runningAction && setActionConfirm(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h4 className="text-sm font-extrabold text-[#0B2545]">
                {actionConfirm.kind === 'expire_badge'
                  ? 'Confirmar remoção de destaque (manual)'
                  : 'Confirmar suspensão da entidade (manual)'}
              </h4>
              <button
                type="button"
                onClick={() => setActionConfirm(null)}
                className="p-1 rounded hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-700">
              {actionConfirm.kind === 'expire_badge'
                ? `Vais expirar manualmente o selo/destaque de "${actionConfirm.entity.name}" por incumprimento do fecho mensal. Esta ação fica registada em auditoria.`
                : `Vais mover manualmente "${actionConfirm.entity.name}" para SUSPENDED (isActive = false) por 2+ meses seguidos sem fecho mensal, sujeita a revisão. Esta ação fica registada em auditoria.`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={runningAction}
                onClick={() => setActionConfirm(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 font-bold text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={runningAction}
                onClick={() => void handleExecuteConsequence()}
                className={`px-3.5 py-2 rounded-xl text-white font-extrabold cursor-pointer disabled:opacity-50 ${
                  actionConfirm.kind === 'expire_badge'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-rose-700 hover:bg-rose-800'
                }`}
              >
                {runningAction ? 'A aplicar...' : 'Confirmar ação'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Auditable Admin Correction (preserves original declared values forever) */}
      {correctionTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => !savingCorrection && setCorrectionTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveCorrection}
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-[#0B2545]">
                  Correção administrativa auditável
                </h4>
                <p className="text-[11px] text-slate-600">
                  {correctionTarget.entityName} · {getPeriodLabel(correctionTarget.periodKey, language)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCorrectionTarget(null)}
                className="p-1 rounded hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700">
              <strong>Original declarado pela entidade (nunca será apagado):</strong>{' '}
              {correctionTarget.declaredCompletedBookingsCount} reservas ·{' '}
              {correctionTarget.declaredServiceUnitsCount}{' '}
              {getServiceUnitLabel(correctionTarget.serviceUnitType, language)} ·{' '}
              {formatAoa(correctionTarget.declaredRevenueAoa, language)} ·{' '}
              {correctionTarget.declaredStaffCount} func.
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reservas (corrigido)
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  required
                  value={corrBookings}
                  onChange={(e) => setCorrBookings(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {getServiceUnitLabel(correctionTarget.serviceUnitType, language)} (corrigido)
                </label>
                <input
                  type="number"
                  min={0}
                  max={10000000}
                  required
                  value={corrUnits}
                  onChange={(e) => setCorrUnits(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Faturação declarada (Kz, corrigido)
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000000000000}
                  required
                  value={corrRevenue}
                  onChange={(e) => setCorrRevenue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Funcionários (corrigido)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  required
                  value={corrStaff}
                  onChange={(e) => setCorrStaff(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Motivo obrigatório da correção (mín. 10 caracteres) *
              </label>
              <textarea
                required
                minLength={10}
                maxLength={500}
                rows={3}
                value={corrReason}
                onChange={(e) => setCorrReason(e.target.value)}
                placeholder="Ex.: entidade reportou erro de digitação num zero extra na faturação; comprovado por e-mail oficial."
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={savingCorrection}
                onClick={() => setCorrectionTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 font-bold text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingCorrection || corrReason.trim().length < 10}
                className="px-3.5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#13355f] text-white font-extrabold cursor-pointer disabled:opacity-50"
              >
                {savingCorrection ? 'A registar...' : 'Guardar correção em auditoria'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
