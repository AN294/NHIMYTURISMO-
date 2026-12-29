import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  computeMonthlyClosingSuggestion,
  evaluateEntityMonthlyClosingStatus,
  getEffectiveClosingValues,
  getPeriodLabel,
  getPreviousPeriodKey,
  getServiceUnitLabel,
  MonthlyClosingSuggestion,
  submitMonthlyClosingTransactionally,
} from '../../lib/monthlyClosing';
import { EntityMonthlyClosingDoc, EntityProfileDoc, Language } from '../../types';

interface EntityMonthlyClosingCardProps {
  entity: EntityProfileDoc;
  currentUid: string;
  isStaffMember: boolean;
  language: Language;
  onSubmitted?: (closing: EntityMonthlyClosingDoc) => void;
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

export const EntityMonthlyClosingCard: React.FC<EntityMonthlyClosingCardProps> = ({
  entity,
  currentUid,
  isStaffMember,
  language,
  onSubmitted,
}) => {
  const prevPeriodKey = useMemo(() => getPreviousPeriodKey(), []);
  const unitLabel = useMemo(
    () =>
      getServiceUnitLabel(
        entity.category === 'hoteis' || entity.category === 'alojamentos' ? 'nights' : 'services',
        language
      ),
    [entity.category, language]
  );

  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<EntityMonthlyClosingDoc[]>([]);
  const [suggestion, setSuggestion] = useState<MonthlyClosingSuggestion | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [declaredBookings, setDeclaredBookings] = useState('0');
  const [declaredUnits, setDeclaredUnits] = useState('0');
  const [declaredRevenue, setDeclaredRevenue] = useState('');
  const [declaredStaff, setDeclaredStaff] = useState(
    entity.staffCount !== undefined ? String(entity.staffCount) : ''
  );
  const [notes, setNotes] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (isStaffMember) return;
    setLoading(true);
    setLoadError(null);
    try {
      const path = `entities/${entity.id}/monthlyClosings`;
      const qHist = query(collection(db, path), orderBy('periodKey', 'desc'), limit(12));
      const snap = await getDocs(qHist);
      const list = snap.docs.map((d) => d.data() as EntityMonthlyClosingDoc);
      setHistory(list);

      const alreadySubmitted = list.find((c) => c.periodKey === prevPeriodKey);
      if (!alreadySubmitted) {
        const sug = await computeMonthlyClosingSuggestion({
          entityId: entity.id,
          entityOwnerUid: entity.ownerUid,
          category: entity.category,
          periodKey: prevPeriodKey,
        });
        setSuggestion(sug);
        setDeclaredBookings(String(sug.systemCompletedBookingsCount));
        setDeclaredUnits(String(sug.systemServiceUnitsCount));
        setDeclaredStaff(entity.staffCount !== undefined ? String(entity.staffCount) : '0');
      } else {
        setSuggestion(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `entities/${entity.id}/monthlyClosings`);
      setLoadError(
        language === 'en'
          ? 'Could not load monthly closing data right now.'
          : language === 'fr'
            ? 'Impossible de charger les données de clôture mensuelle.'
            : 'Não foi possível carregar os dados do fecho mensal neste momento.'
      );
    } finally {
      setLoading(false);
    }
  }, [entity.id, entity.ownerUid, entity.category, entity.staffCount, isStaffMember, prevPeriodKey, language]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Privacy guard: entity_staff NEVER sees monthly closing financial figures
  if (isStaffMember) {
    return (
      <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 flex items-start gap-3 text-xs text-slate-600">
        <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <div>
          <strong className="text-[#0B2545] block">
            {language === 'en'
              ? 'Monthly Closing (owner only)'
              : language === 'fr'
                ? 'Clôture Mensuelle (propriétaire uniquement)'
                : 'Fecho Mensal (exclusivo do proprietário)'}
          </strong>
          <p className="mt-0.5">
            {language === 'en'
              ? 'Operational team accounts do not have access to declared revenue or monthly closing submissions.'
              : language === 'fr'
                ? 'Les comptes d’équipe opérationnelle n’ont pas accès au chiffre d’affaires déclaré ni à la clôture mensuelle.'
                : 'Contas de equipa operacional (staff) não têm acesso à faturação declarada nem à confirmação do fecho mensal.'}
          </p>
        </div>
      </div>
    );
  }

  const closingForPrev = history.find((c) => c.periodKey === prevPeriodKey) || null;
  const evaluation = evaluateEntityMonthlyClosingStatus(
    entity,
    closingForPrev,
    Date.now(),
    prevPeriodKey
  );
  const periodLabel = getPeriodLabel(prevPeriodKey, language);
  const firstRequiredLabel = getPeriodLabel(evaluation.firstRequiredPeriod, language);

  const divergesFromSuggestion =
    suggestion !== null &&
    (Number(declaredBookings) !== suggestion.systemCompletedBookingsCount ||
      Number(declaredUnits) !== suggestion.systemServiceUnitsCount);

  const handleConfirmSubmit = async () => {
    if (!suggestion) return;
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    const revNum = Number(String(declaredRevenue).replace(/[^\d.,]/g, '').replace(',', '.'));
    if (!Number.isFinite(revNum) || revNum < 0) {
      setSubmitError(
        language === 'en'
          ? 'Enter a valid declared revenue amount (0 or higher).'
          : language === 'fr'
            ? 'Indiquez un chiffre d’affaires déclaré valide (0 ou plus).'
            : 'Indica um valor de faturação declarada válido (0 ou superior).'
      );
      setSubmitting(false);
      return;
    }

    try {
      const saved = await submitMonthlyClosingTransactionally({
        entity,
        submittedByUid: currentUid,
        suggestion,
        declaredCompletedBookingsCount: Number(declaredBookings) || 0,
        declaredServiceUnitsCount: Number(declaredUnits) || 0,
        declaredRevenueAoa: revNum,
        declaredStaffCount: Number(declaredStaff) || 0,
        notes,
      });
      setHistory((prev) => [saved, ...prev.filter((c) => c.periodKey !== saved.periodKey)]);
      setSuggestion(null);
      setConfirmOpen(false);
      setSubmitSuccess(
        language === 'en'
          ? `Monthly closing for ${periodLabel} confirmed and locked.`
          : language === 'fr'
            ? `Clôture mensuelle de ${periodLabel} confirmée et verrouillée.`
            : `Fecho mensal de ${periodLabel} confirmado e bloqueado contra duplicação.`
      );
      onSubmitted?.(saved);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'CLOSING_ALREADY_SUBMITTED') {
        setSubmitError(
          language === 'en'
            ? 'This monthly closing has already been confirmed.'
            : language === 'fr'
              ? 'Cette clôture mensuelle a déjà été confirmée.'
              : 'Este fecho mensal já foi confirmado anteriormente (duplicação bloqueada).'
        );
        void loadData();
      } else {
        setSubmitError(
          language === 'en'
            ? 'Failed to confirm monthly closing. Please try again.'
            : language === 'fr'
              ? 'Impossible de confirmer la clôture mensuelle. Réessayez.'
              : 'Não foi possível confirmar o fecho mensal. Verifica os dados e tenta novamente.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (() => {
    if (closingForPrev) {
      return closingForPrev.submissionWindow === 'overdue' ? (
        <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 font-bold text-[11px] inline-flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />
          <span>{language === 'en' ? 'Submitted (late)' : language === 'fr' ? 'Soumis (en retard)' : 'Confirmado (em atraso)'}</span>
        </span>
      ) : (
        <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px] inline-flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>{language === 'en' ? 'Confirmed on time' : language === 'fr' ? 'Confirmé dans les délais' : 'Confirmado no prazo'}</span>
        </span>
      );
    }
    if (evaluation.status === 'not_required_yet') {
      return (
        <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          <span>
            {language === 'en'
              ? `Mandatory from ${firstRequiredLabel}`
              : language === 'fr'
                ? `Obligatoire dès ${firstRequiredLabel}`
                : `Obrigatório a partir de ${firstRequiredLabel}`}
          </span>
        </span>
      );
    }
    if (evaluation.isWithinWindow) {
      return (
        <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 font-bold text-[11px] inline-flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-blue-700" />
          <span>
            {language === 'en'
              ? 'Open window (days 1–5)'
              : language === 'fr'
                ? 'Fenêtre ouverte (jours 1–5)'
                : 'Janela aberta (dias 1–5)'}
          </span>
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-300 text-rose-800 font-extrabold text-[11px] inline-flex items-center gap-1">
        <AlertTriangle className="w-3.5 h-3.5" />
        <span>
          {evaluation.missingConsecutiveMonths >= 2
            ? language === 'en'
              ? `Overdue (${evaluation.missingConsecutiveMonths} months)`
              : language === 'fr'
                ? `En retard (${evaluation.missingConsecutiveMonths} mois)`
                : `Em atraso (${evaluation.missingConsecutiveMonths} meses seguidos)`
            : language === 'en'
              ? 'Overdue — regularize now'
              : language === 'fr'
                ? 'En retard — régulariser'
                : 'Em atraso — regularizar agora'}
        </span>
      </span>
    );
  })();

  return (
    <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#0B2545]">
            <CalendarCheck className="w-4 h-4 text-[#EA580C]" />
            <h3 className="text-base font-extrabold">
              {language === 'en'
                ? `Monthly Closing — ${periodLabel}`
                : language === 'fr'
                  ? `Clôture Mensuelle — ${periodLabel}`
                  : `Fecho Mensal — ${periodLabel}`}
            </h3>
          </div>
          <p className="text-slate-600 max-w-2xl">
            {language === 'en'
              ? 'Confirm between days 1 and 5 of each month. Values calculated from completed bookings appear as a suggestion; declared revenue is always self-declared (never presented as audited) and kept strictly private.'
              : language === 'fr'
                ? 'À confirmer entre les jours 1 et 5 de chaque mois. Les réservations terminées sont pré-remplies à titre indicatif ; le chiffre d’affaires reste strictement déclaratif (non audité) et confidentiel.'
                : 'Confirma entre os dias 1 e 5 de cada mês. Apenas reservas concluídas entram na sugestão do sistema; a faturação é sempre autodeclarada (nunca apresentada como auditada) e mantida privada (fora do portal público e invisível ao staff).'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {statusBadge}
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer disabled:opacity-50"
            aria-label="Atualizar fecho mensal"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loadError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
          {loadError}
        </div>
      )}
      {submitSuccess && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{submitSuccess}</span>
        </div>
      )}
      {submitError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {closingForPrev ? (
        (() => {
          const eff = getEffectiveClosingValues(closingForPrev);
          return (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#0B2545] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-700" />
                  <span>
                    {language === 'en'
                      ? `Confirmed on ${formatDateShort(closingForPrev.submittedAtMs, language)} (immutable for entity)`
                      : language === 'fr'
                        ? `Confirmé le ${formatDateShort(closingForPrev.submittedAtMs, language)} (verrouillé)`
                        : `Confirmado em ${formatDateShort(closingForPrev.submittedAtMs, language)} (imutável para a entidade)`}
                  </span>
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-200/80 text-slate-700 font-bold text-[10px]">
                  {language === 'en'
                    ? 'Self-declared · not audited'
                    : language === 'fr'
                      ? 'Autodéclaré · non audité'
                      : 'Autodeclarado · não auditado'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <div className="text-[10px] text-slate-500">Reservas concluídas</div>
                  <div className="text-base font-black text-[#0B2545] tabular-nums mt-0.5">
                    {eff.completedBookingsCount}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Sugerido: {closingForPrev.systemCompletedBookingsCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <div className="text-[10px] text-slate-500">Unidades ({unitLabel})</div>
                  <div className="text-base font-black text-[#0B2545] tabular-nums mt-0.5">
                    {eff.serviceUnitsCount}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Sugerido: {closingForPrev.systemServiceUnitsCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <div className="text-[10px] text-slate-500">Faturação declarada</div>
                  <div className="text-base font-black text-[#0B2545] tabular-nums mt-0.5">
                    {formatAoa(eff.revenueAoa, language)}
                  </div>
                  <div className="text-[10px] text-slate-500">Não auditada</div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <div className="text-[10px] text-slate-500">N.º de funcionários</div>
                  <div className="text-base font-black text-[#0B2545] tabular-nums mt-0.5">
                    {eff.staffCount}
                  </div>
                </div>
              </div>

              {eff.isCorrected && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 space-y-1 text-[11px] text-amber-950">
                  <div className="font-extrabold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                    <span>
                      Corrigido administrativamente em {formatDateShort(closingForPrev.correctedAtMs, language)}
                      {closingForPrev.correctedByName ? ` por ${closingForPrev.correctedByName}` : ''}
                    </span>
                  </div>
                  <p>
                    <strong>Original declarado:</strong> {closingForPrev.declaredCompletedBookingsCount} reservas ·{' '}
                    {closingForPrev.declaredServiceUnitsCount} {unitLabel} ·{' '}
                    {formatAoa(closingForPrev.declaredRevenueAoa, language)} · {closingForPrev.declaredStaffCount} func.
                  </p>
                  {closingForPrev.correctionReason && (
                    <p>
                      <strong>Motivo:</strong> {closingForPrev.correctionReason}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })()
      ) : loading && !suggestion ? (
        <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 flex items-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin" />
          <span>A calcular reservas concluídas de {periodLabel}...</span>
        </div>
      ) : (
        <div className="space-y-4">
          {evaluation.status === 'not_required_yet' && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
              Este módulo não penaliza meses anteriores ao lançamento. O primeiro fecho mensal obrigatório desta entidade será{' '}
              <strong>{firstRequiredLabel}</strong> (janela de entrega nos dias 1 a 5 do mês seguinte).
            </div>
          )}

          {suggestion && (
            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-wrap items-center justify-between gap-2 text-[#0B2545]">
              <div className="space-y-0.5">
                <span className="font-extrabold block">
                  Sugestão automática do sistema (apenas reservas concluídas)
                </span>
                <span className="text-[11px] text-slate-700">
                  {suggestion.systemCompletedBookingsCount} reservas concretizadas ·{' '}
                  {suggestion.systemServiceUnitsCount} {unitLabel}
                  {suggestion.truncatedAtLimit ? ' (limite de consulta atingido — revê os valores)' : ''}
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white border border-blue-200 text-blue-900">
                Podes ajustar abaixo
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Reservas concluídas (final)
              </label>
              <input
                type="number"
                min={0}
                max={1000000}
                step={1}
                value={declaredBookings}
                onChange={(e) => setDeclaredBookings(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold tabular-nums"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Total de {unitLabel} (final)
              </label>
              <input
                type="number"
                min={0}
                max={10000000}
                step={1}
                value={declaredUnits}
                onChange={(e) => setDeclaredUnits(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold tabular-nums"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Faturação declarada (Kz) *
              </label>
              <input
                type="number"
                min={0}
                max={1000000000000}
                step={1}
                required
                placeholder="Ex: 1500000"
                value={declaredRevenue}
                onChange={(e) => setDeclaredRevenue(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold tabular-nums"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Autodeclarado · não auditado
              </span>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                N.º de funcionários atual
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                step={1}
                value={declaredStaff}
                onChange={(e) => setDeclaredStaff(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Nota / justificação {divergesFromSuggestion ? '(recomendada por diferença face ao sugerido)' : '(opcional)'}
            </label>
            <input
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: inclui reservas diretas recebidas presencialmente fora do portal."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-slate-500">
              Após confirmar, o fecho fica bloqueado contra edição ou duplicação. Correções posteriores só podem ser feitas pela equipa NHIMY com registo em auditoria.
            </span>
            {!confirmOpen ? (
              <button
                type="button"
                disabled={!suggestion || declaredRevenue.trim() === '' || submitting}
                onClick={() => setConfirmOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#13355f] disabled:opacity-50 text-white font-extrabold cursor-pointer"
              >
                Confirmar Fecho de {periodLabel}
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-300">
                <span className="font-bold text-amber-950 text-[11px]">
                  Confirmas o envio definitivo?
                </span>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleConfirmSubmit()}
                  className="px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#F97316] disabled:opacity-50 text-white font-extrabold cursor-pointer"
                >
                  {submitting ? 'A gravar...' : 'Sim, confirmar e bloquear'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Histórico resumido de fechos já confirmados */}
      {history.length > (closingForPrev ? 1 : 0) && (
        <div className="pt-3 border-t border-slate-200 space-y-2">
          <h4 className="font-extrabold text-[#0B2545] text-[11px] uppercase tracking-wider">
            Histórico de fechos confirmados
          </h4>
          <div className="space-y-1.5">
            {history
              .filter((c) => c.periodKey !== prevPeriodKey)
              .slice(0, 6)
              .map((c) => {
                const eff = getEffectiveClosingValues(c);
                return (
                  <div
                    key={c.periodKey}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="flex items-center gap-2">
                      <strong className="text-[#0B2545]">
                        {getPeriodLabel(c.periodKey, language)}
                      </strong>
                      <span className="text-slate-500">
                        · {eff.completedBookingsCount} reservas · {eff.serviceUnitsCount} {getServiceUnitLabel(c.serviceUnitType, language)} ·{' '}
                        {formatAoa(eff.revenueAoa, language)} · {eff.staffCount} func.
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {eff.isCorrected && (
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                          Corrigido Admin
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          c.submissionWindow === 'overdue'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {c.submissionWindow === 'overdue' ? 'Em atraso' : 'No prazo'}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </section>
  );
};
