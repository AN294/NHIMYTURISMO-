import React, { useState } from 'react';
import { useEntityAuth } from '../../contexts/EntityAuthContext';
import { useTranslation } from '../../i18n';
import {
  computePromotionPrice,
  formatPromotionRuleSummary,
  MAX_PROMOTION_APPLY_DAYS,
} from '../../lib/entityFaseCHelpers';
import type {
  EntityPromotionDoc,
  Language,
  PromotionAvailabilityRule,
  PromotionKind,
  PromotionPriceRuleType,
} from '../../types';
import {
  AlertTriangle,
  CalendarRange,
  CheckCircle2,
  Pencil,
  Play,
  Plus,
  Tag,
  Trash2,
} from 'lucide-react';

interface PromotionsSeasonalitySectionProps {
  onCalendarUpdated: (msg: string) => void;
}

const LOCALE_MAP: Record<Language, string> = {
  pt: 'pt-AO',
  en: 'en-US',
  fr: 'fr-FR',
};

const KIND_LABELS: Record<Language, Record<PromotionKind, string>> = {
  pt: {
    promo: 'Promoção',
    season: 'Temporada',
    holiday: 'Feriado / Data Especial',
  },
  en: {
    promo: 'Promotion',
    season: 'Season',
    holiday: 'Holiday / Special Date',
  },
  fr: {
    promo: 'Promotion',
    season: 'Saison',
    holiday: 'Jour férié / Date spéciale',
  },
};

const AVAILABILITY_LABELS: Record<Language, Record<PromotionAvailabilityRule, string>> = {
  pt: {
    unchanged: 'Manter estado atual',
    available: 'Disponível',
    limited: 'Vagas limitadas',
    occupied: 'Ocupado / Bloqueado',
  },
  en: {
    unchanged: 'Keep current status',
    available: 'Available',
    limited: 'Limited spots',
    occupied: 'Occupied / Blocked',
  },
  fr: {
    unchanged: 'Conserver le statut actuel',
    available: 'Disponible',
    limited: 'Places limitées',
    occupied: 'Occupé / Bloqué',
  },
};

const COPY: Record<
  Language,
  {
    updatedMsg: string;
    createdMsg: string;
    saveErr: string;
    appliedMsg: (title: string, applied: number, skipped: number) => string;
    applyErr: string;
    title: string;
    subtitle: (maxDays: number) => string;
    skipOccupiedLabel: string;
    campaignNameLabel: string;
    campaignPlaceholder: string;
    typeLabel: string;
    startDateLabel: string;
    endDateLabel: string;
    serviceLabel: string;
    generalSuffix: string;
    priceRuleLabel: string;
    ruleDiscount: string;
    ruleSurcharge: string;
    ruleFixed: string;
    fixedValueLabel: string;
    percentValueLabel: string;
    availabilityLabel: string;
    conditionsLabel: string;
    conditionsPlaceholder: string;
    refBasePrice: string;
    resultLabel: string;
    cancelEdit: string;
    saving: string;
    updateRule: string;
    createRule: string;
    emptyList: string;
    lastApplied: (date: string, days: number) => string;
    applying: string;
    applyToCalendar: string;
    editRuleAria: string;
    deleteBtn: string;
    noBtn: string;
    deleteRuleAria: string;
  }
> = {
  pt: {
    updatedMsg:
      'Regra atualizada. Clique em "Aplicar ao calendário" se desejar atualizar os dias correspondentes.',
    createdMsg:
      'Regra criada. Clique em "Aplicar ao calendário" para atualizar os preços/estados no intervalo escolhido.',
    saveErr: 'Erro ao guardar a regra.',
    appliedMsg: (t, a, s) =>
      `Regra "${t}" aplicada a ${a} dia(s)${s > 0 ? ` (${s} dia(s) ocupado(s) preservado(s)).` : '.'}`,
    applyErr: 'Não foi possível aplicar ao calendário.',
    title: 'Promoções, Temporadas & Feriados',
    subtitle: (m) =>
      `Defina campanhas e regras sazonais e aplique diretamente ao calendário existente (máx. ${m} dias por aplicação).`,
    skipOccupiedLabel: 'Preservar datas marcadas como "Ocupado"',
    campaignNameLabel: 'Nome da campanha / época *',
    campaignPlaceholder: 'Ex.: Época Festiva de Dezembro / Fim de Semana Especial',
    typeLabel: 'Tipo',
    startDateLabel: 'Data inicial *',
    endDateLabel: 'Data final *',
    serviceLabel: 'Serviço / Item',
    generalSuffix: '(Geral)',
    priceRuleLabel: 'Regra de preço',
    ruleDiscount: 'Desconto (%)',
    ruleSurcharge: 'Acréscimo (%)',
    ruleFixed: 'Preço fixo (Kz)',
    fixedValueLabel: 'Valor fixo (Kz)',
    percentValueLabel: 'Percentagem (%)',
    availabilityLabel: 'Estado no calendário',
    conditionsLabel: 'Condições (opcional)',
    conditionsPlaceholder:
      'Ex.: Mínimo 2 noites, pagamento antecipado de 50%, válido apenas para reservas diretas.',
    refBasePrice: 'Preço base de referência',
    resultLabel: 'Resultado',
    cancelEdit: 'Cancelar edição',
    saving: 'A guardar...',
    updateRule: 'Atualizar regra',
    createRule: 'Criar regra',
    emptyList: 'Nenhuma promoção ou época sazonal registada ainda.',
    lastApplied: (d, n) => `Última aplicação: ${d} (${n} dia(s))`,
    applying: 'A aplicar...',
    applyToCalendar: 'Aplicar ao calendário',
    editRuleAria: 'Editar regra',
    deleteBtn: 'Eliminar',
    noBtn: 'Não',
    deleteRuleAria: 'Eliminar regra',
  },
  en: {
    updatedMsg:
      'Rule updated. Click "Apply to calendar" if you want to refresh the corresponding dates.',
    createdMsg:
      'Rule created. Click "Apply to calendar" to update prices/statuses for the selected range.',
    saveErr: 'Failed to save rule.',
    appliedMsg: (t, a, s) =>
      `Rule "${t}" applied to ${a} day(s)${s > 0 ? ` (${s} occupied day(s) preserved).` : '.'}`,
    applyErr: 'Could not apply rule to calendar.',
    title: 'Promotions, Seasons & Holidays',
    subtitle: (m) =>
      `Define campaigns and seasonal rules and apply them directly to your existing calendar (max. ${m} days per apply).`,
    skipOccupiedLabel: 'Preserve dates marked as "Occupied"',
    campaignNameLabel: 'Campaign / season name *',
    campaignPlaceholder: 'E.g.: December Festive Season / Special Weekend',
    typeLabel: 'Type',
    startDateLabel: 'Start date *',
    endDateLabel: 'End date *',
    serviceLabel: 'Service / Item',
    generalSuffix: '(General)',
    priceRuleLabel: 'Pricing rule',
    ruleDiscount: 'Discount (%)',
    ruleSurcharge: 'Surcharge (%)',
    ruleFixed: 'Fixed price (Kz)',
    fixedValueLabel: 'Fixed amount (Kz)',
    percentValueLabel: 'Percentage (%)',
    availabilityLabel: 'Calendar status',
    conditionsLabel: 'Conditions (optional)',
    conditionsPlaceholder:
      'E.g.: Minimum 2 nights, 50% advance payment, valid for direct bookings only.',
    refBasePrice: 'Reference base price',
    resultLabel: 'Result',
    cancelEdit: 'Cancel editing',
    saving: 'Saving...',
    updateRule: 'Update rule',
    createRule: 'Create rule',
    emptyList: 'No promotions or seasonal rules recorded yet.',
    lastApplied: (d, n) => `Last applied: ${d} (${n} day(s))`,
    applying: 'Applying...',
    applyToCalendar: 'Apply to calendar',
    editRuleAria: 'Edit rule',
    deleteBtn: 'Delete',
    noBtn: 'No',
    deleteRuleAria: 'Delete rule',
  },
  fr: {
    updatedMsg:
      'Règle mise à jour. Cliquez sur « Appliquer au calendrier » si vous souhaitez actualiser les dates concernées.',
    createdMsg:
      'Règle créée. Cliquez sur « Appliquer au calendrier » pour mettre à jour les tarifs/statuts sur la période choisie.',
    saveErr: 'Erreur lors de l’enregistrement de la règle.',
    appliedMsg: (t, a, s) =>
      `Règle « ${t} » appliquée à ${a} jour(s)${s > 0 ? ` (${s} jour(s) occupé(s) conservé(s)).` : '.'}`,
    applyErr: 'Impossible d’appliquer la règle au calendrier.',
    title: 'Promotions, Saisons & Jours Fériés',
    subtitle: (m) =>
      `Définissez vos campagnes et règles saisonnières puis appliquez-les directement au calendrier existant (max. ${m} jours par application).`,
    skipOccupiedLabel: 'Conserver les dates marquées « Occupé »',
    campaignNameLabel: 'Nom de la campagne / saison *',
    campaignPlaceholder: 'Ex. : Fêtes de Décembre / Week-end Spécial',
    typeLabel: 'Type',
    startDateLabel: 'Date de début *',
    endDateLabel: 'Date de fin *',
    serviceLabel: 'Service / Prestation',
    generalSuffix: '(Général)',
    priceRuleLabel: 'Règle tarifaire',
    ruleDiscount: 'Remise (%)',
    ruleSurcharge: 'Supplément (%)',
    ruleFixed: 'Prix fixe (Kz)',
    fixedValueLabel: 'Montant fixe (Kz)',
    percentValueLabel: 'Pourcentage (%)',
    availabilityLabel: 'Statut au calendrier',
    conditionsLabel: 'Conditions (optionnel)',
    conditionsPlaceholder:
      'Ex. : 2 nuits minimum, acompte de 50 %, valable uniquement en réservation directe.',
    refBasePrice: 'Tarif de base de référence',
    resultLabel: 'Résultat',
    cancelEdit: 'Annuler la modification',
    saving: 'Enregistrement...',
    updateRule: 'Mettre à jour la règle',
    createRule: 'Créer la règle',
    emptyList: 'Aucune promotion ou saison enregistrée pour le moment.',
    lastApplied: (d, n) => `Dernière application : ${d} (${n} jour(s))`,
    applying: 'Application...',
    applyToCalendar: 'Appliquer au calendrier',
    editRuleAria: 'Modifier la règle',
    deleteBtn: 'Supprimer',
    noBtn: 'Non',
    deleteRuleAria: 'Supprimer la règle',
  },
};

export const PromotionsSeasonalitySection: React.FC<PromotionsSeasonalitySectionProps> = ({
  onCalendarUpdated,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];
  const kindLabels = KIND_LABELS[language];
  const availabilityLabels = AVAILABILITY_LABELS[language];
  const locale = LOCALE_MAP[language];

  const {
    entityProfile,
    catalogItems,
    promotions,
    savePromotion,
    deletePromotion,
    applyPromotionToCalendar,
  } = useEntityAuth();

  const todayIso = new Date().toISOString().split('T')[0];

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<PromotionKind>('promo');
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState(todayIso);
  const [serviceItemId, setServiceItemId] = useState('general');
  const [priceRuleType, setPriceRuleType] = useState<PromotionPriceRuleType>('percent_discount');
  const [ruleValue, setRuleValue] = useState('15');
  const [availabilityStatus, setAvailabilityStatus] =
    useState<PromotionAvailabilityRule>('unchanged');
  const [conditions, setConditions] = useState('');
  const [active, setActive] = useState(true);
  const [skipOccupiedDates, setSkipOccupiedDates] = useState(true);

  const [saving, setSaving] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!entityProfile) return null;

  const selectedService = catalogItems.find((i) => i.id === serviceItemId);
  const referenceBasePrice =
    selectedService && selectedService.priceAoa > 0
      ? selectedService.priceAoa
      : Number(entityProfile.basePriceAoa) || 0;
  const previewPrice = computePromotionPrice(
    referenceBasePrice,
    priceRuleType,
    Number(ruleValue) || 0
  );

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setKind('promo');
    setStartDate(todayIso);
    setEndDate(todayIso);
    setServiceItemId('general');
    setPriceRuleType('percent_discount');
    setRuleValue('15');
    setAvailabilityStatus('unchanged');
    setConditions('');
    setActive(true);
  };

  const startEdit = (promo: EntityPromotionDoc) => {
    setEditingId(promo.id);
    setTitle(promo.title);
    setKind(promo.kind);
    setStartDate(promo.startDate);
    setEndDate(promo.endDate);
    setServiceItemId(promo.serviceItemId || 'general');
    setPriceRuleType(promo.priceRuleType);
    setRuleValue(String(promo.ruleValue));
    setAvailabilityStatus(promo.availabilityStatus);
    setConditions(promo.conditions || '');
    setActive(promo.active);
    setErrorMsg(null);
    setStatusMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setSaving(true);
    try {
      await savePromotion({
        id: editingId || undefined,
        title,
        kind,
        startDate,
        endDate,
        serviceItemId,
        serviceLabel: selectedService?.title || entityProfile.name,
        priceRuleType,
        ruleValue: Number(ruleValue) || 0,
        availabilityStatus,
        conditions,
        active,
      });
      setStatusMsg(editingId ? c.updatedMsg : c.createdMsg);
      resetForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : c.saveErr);
    } finally {
      setSaving(false);
    }
  };

  const handleApply = async (promo: EntityPromotionDoc) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setApplyingId(promo.id);
    try {
      const res = await applyPromotionToCalendar(promo, skipOccupiedDates);
      const summaryText = c.appliedMsg(promo.title, res.appliedDays, res.skippedOccupiedDays);
      setStatusMsg(summaryText);
      onCalendarUpdated(summaryText);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : c.applyErr);
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="pt-6 border-t border-slate-200 space-y-4 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#0B2545] flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#EA580C]" />
            <span>{c.title}</span>
          </h3>
          <p className="text-slate-600 mt-0.5">{c.subtitle(MAX_PROMOTION_APPLY_DAYS)}</p>
        </div>

        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={skipOccupiedDates}
            onChange={(e) => setSkipOccupiedDates(e.target.checked)}
            className="rounded border-slate-300 text-[#0B2545]"
          />
          <span>{c.skipOccupiedLabel}</span>
        </label>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Creation / Edit form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="sm:col-span-2 lg:col-span-2">
            <label className="block font-bold text-slate-700 mb-1">{c.campaignNameLabel}</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={c.campaignPlaceholder}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{c.typeLabel}</label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as PromotionKind)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            >
              <option value="promo">{kindLabels.promo}</option>
              <option value="season">{kindLabels.season}</option>
              <option value="holiday">{kindLabels.holiday}</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{c.startDateLabel}</label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{c.endDateLabel}</label>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{c.serviceLabel}</label>
            <select
              value={serviceItemId}
              onChange={(e) => setServiceItemId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            >
              <option value="general">
                {entityProfile.name} {c.generalSuffix}
              </option>
              {catalogItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{c.priceRuleLabel}</label>
            <select
              value={priceRuleType}
              onChange={(e) => setPriceRuleType(e.target.value as PromotionPriceRuleType)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            >
              <option value="percent_discount">{c.ruleDiscount}</option>
              <option value="percent_surcharge">{c.ruleSurcharge}</option>
              <option value="fixed_price">{c.ruleFixed}</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {priceRuleType === 'fixed_price' ? c.fixedValueLabel : c.percentValueLabel}
            </label>
            <input
              type="number"
              min={0}
              max={
                priceRuleType === 'percent_discount'
                  ? 95
                  : priceRuleType === 'percent_surcharge'
                    ? 500
                    : 100000000
              }
              value={ruleValue}
              onChange={(e) => setRuleValue(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white tabular-nums"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{c.availabilityLabel}</label>
            <select
              value={availabilityStatus}
              onChange={(e) => setAvailabilityStatus(e.target.value as PromotionAvailabilityRule)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            >
              <option value="unchanged">{availabilityLabels.unchanged}</option>
              <option value="available">{availabilityLabels.available}</option>
              <option value="limited">{availabilityLabels.limited}</option>
              <option value="occupied">{availabilityLabels.occupied}</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block font-bold text-slate-700 mb-1">{c.conditionsLabel}</label>
            <input
              type="text"
              maxLength={400}
              value={conditions}
              onChange={(e) => setConditions(e.target.value)}
              placeholder={c.conditionsPlaceholder}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-[11px] font-semibold text-slate-600 tabular-nums">
            {c.refBasePrice}: <strong>{referenceBasePrice.toLocaleString(locale)} Kz</strong> →{' '}
            {c.resultLabel}:{' '}
            <strong className="text-[#EA580C]">{previewPrice.toLocaleString(locale)} Kz</strong>
          </div>

          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold cursor-pointer"
              >
                {c.cancelEdit}
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? c.saving : editingId ? c.updateRule : c.createRule}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Saved promotions list */}
      {promotions.length === 0 ? (
        <div className="p-6 rounded-xl border-2 border-dashed border-slate-200 text-center text-slate-500">
          {c.emptyList}
        </div>
      ) : (
        <div className="space-y-2.5">
          {promotions.map((promo) => (
            <div
              key={promo.id}
              className="p-4 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm text-[#0B2545]">{promo.title}</strong>
                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700">
                    {kindLabels[promo.kind]}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-[10px] font-extrabold text-[#EA580C]">
                    {formatPromotionRuleSummary(promo, language)}
                  </span>
                </div>

                <p className="text-slate-600 flex flex-wrap items-center gap-2 tabular-nums">
                  <CalendarRange className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    {promo.startDate} → {promo.endDate}
                  </span>
                  <span>· {promo.serviceLabel}</span>
                  <span>· {availabilityLabels[promo.availabilityStatus]}</span>
                </p>

                {promo.conditions && (
                  <p className="text-[11px] text-slate-500">{promo.conditions}</p>
                )}

                {promo.lastAppliedAtMs > 0 && (
                  <p className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                    {c.lastApplied(
                      new Date(promo.lastAppliedAtMs).toLocaleDateString(locale),
                      promo.lastAppliedDaysCount
                    )}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={applyingId === promo.id}
                  onClick={() => void handleApply(promo)}
                  className="px-3 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Play className="w-3.5 h-3.5 text-orange-400" />
                  <span>{applyingId === promo.id ? c.applying : c.applyToCalendar}</span>
                </button>

                <button
                  type="button"
                  onClick={() => startEdit(promo)}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                  aria-label={c.editRuleAria}
                  title={c.editRuleAria}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>

                {confirmDeleteId === promo.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        await deletePromotion(promo.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
                    >
                      {c.deleteBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-slate-600 font-bold cursor-pointer"
                    >
                      {c.noBtn}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(promo.id)}
                    className="p-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 cursor-pointer"
                    aria-label={c.deleteRuleAria}
                    title={c.deleteRuleAria}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
