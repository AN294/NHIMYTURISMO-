import { useEffect, useMemo, useState, type FC } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  Mail,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import { computeAdminAutoAlerts } from '../../lib/adminAlerts';
import { parseFirestoreTimestampMs } from '../../lib/trustScore';
import { useTranslation } from '../../i18n';
import {
  Language,
  ScheduledReportDoc,
  ScheduledReportFrequency,
  ScheduledReportScope,
  StatsMonthlyDoc,
} from '../../types';

interface ScheduledReportsSectionProps {
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}

const WEEKDAYS_BY_LANG: Record<Language, Array<{ val: number; label: string }>> = {
  pt: [
    { val: 1, label: 'Segunda-feira' },
    { val: 2, label: 'Terça-feira' },
    { val: 3, label: 'Quarta-feira' },
    { val: 4, label: 'Quinta-feira' },
    { val: 5, label: 'Sexta-feira' },
    { val: 6, label: 'Sábado' },
    { val: 7, label: 'Domingo' },
  ],
  en: [
    { val: 1, label: 'Monday' },
    { val: 2, label: 'Tuesday' },
    { val: 3, label: 'Wednesday' },
    { val: 4, label: 'Thursday' },
    { val: 5, label: 'Friday' },
    { val: 6, label: 'Saturday' },
    { val: 7, label: 'Sunday' },
  ],
  fr: [
    { val: 1, label: 'Lundi' },
    { val: 2, label: 'Mardi' },
    { val: 3, label: 'Mercredi' },
    { val: 4, label: 'Jeudi' },
    { val: 5, label: 'Vendredi' },
    { val: 6, label: 'Samedi' },
    { val: 7, label: 'Dimanche' },
  ],
};

const COPY: Record<
  Language,
  {
    periodLabel: (start: string, end: string, days: number) => string;
    alertExpiring: (title: string, ref: string) => string;
    alertStaleGps: (title: string, days: number) => string;
    alertStaleReport: (title: string, ref: string) => string;
    nationalScope: string;
    nationalScopeShort: string;
    toastUpdated: string;
    toastCreated: string;
    errSave: string;
    toastDownloaded: (file: string) => string;
    errPreview: string;
    toastSent: (email: string) => string;
    errSmtpMissing: string;
    errSend: (email: string, detail: string) => string;
    smtpErrorFallback: string;
    errDispatch: string;
    errToggle: string;
    toastDeleted: string;
    errDelete: string;
    restrictedBefore: string;
    restrictedL1: string;
    restrictedAnd: string;
    restrictedL2: string;
    eyebrow: string;
    title: string;
    descBefore: string;
    formEditTitle: string;
    formNewTitle: string;
    cancelEdit: string;
    nameLabel: string;
    namePlaceholder: string;
    freqLabel: string;
    freqWeekly: string;
    freqMonthly: string;
    dayOfWeekLabel: string;
    dayOfMonthLabel: string;
    recipientNameLabel: string;
    recipientNamePlaceholder: string;
    recipientEmailLabel: string;
    scopeLabel: string;
    scopeProvince: string;
    activeCheckbox: string;
    saving: string;
    saveChanges: string;
    createBtn: string;
    emptyList: string;
    weeklyTiming: (day: string) => string;
    monthlyTiming: (day: number) => string;
    badgeActive: string;
    badgePaused: string;
    scopeInlineLabel: string;
    lastSentLabel: string;
    lastErrorLabel: string;
    generating: string;
    downloadPdf: string;
    sending: string;
    sendNow: string;
    pauseTitle: string;
    activateTitle: string;
    editTitle: string;
    deleteTitle: string;
    footerNoteBefore: string;
    footerNoteMid: string;
    footerNoteEnd: string;
  }
> = {
  pt: {
    periodLabel: (s, e, d) => `${s} a ${e} (${d} dias)`,
    alertExpiring: (t, r) => `Selo a expirar: ${t} (${r})`,
    alertStaleGps: (t, d) => `GPS pendente >7d: ${t} (${d} dias)`,
    alertStaleReport: (t, r) => `Denúncia >48h: ${t} (${r})`,
    nationalScope: 'Nacional (21 províncias)',
    nationalScopeShort: 'Nacional (21 prov.)',
    toastUpdated: 'Agendamento de relatório atualizado e registado em auditoria.',
    toastCreated: 'Agendamento de relatório criado e registado em auditoria.',
    errSave: 'Erro ao guardar agendamento.',
    toastDownloaded: (f) => `PDF real descarregado: ${f}`,
    errPreview: 'Falha ao gerar pré-visualização PDF.',
    toastSent: (e) => `Relatório PDF enviado via SMTP para ${e}.`,
    errSmtpMissing:
      'Envio real bloqueado: SMTP ainda não configurado (SMTP_HOST, SMTP_USER, SMTP_PASS). O estado foi gravado como FAILED (nenhum envio simulado).',
    errSend: (e, d) => `Falha ao enviar PDF para ${e}: ${d}`,
    smtpErrorFallback: 'erro SMTP',
    errDispatch: 'Erro ao disparar relatório PDF.',
    errToggle: 'Erro ao atualizar estado.',
    toastDeleted: 'Agendamento eliminado e registado em auditoria.',
    errDelete: 'Erro ao eliminar.',
    restrictedBefore: 'Configuração de relatórios agendados em PDF disponível apenas para',
    restrictedL1: 'Nível 1 (Proprietário)',
    restrictedAnd: 'e',
    restrictedL2: 'Nível 2 (Gestores Provinciais / Operacionais)',
    eyebrow: 'Automação · Relatórios PDF por E-mail',
    title: 'Relatórios agendados (semanal / mensal)',
    descBefore:
      'Gera PDF real no servidor a partir dos dados do Firestore e envia via SMTP (sem simular entregas). Criação, edição e disparos são registados em',
    formEditTitle: 'Editar agendamento',
    formNewTitle: 'Novo agendamento de relatório PDF',
    cancelEdit: 'Cancelar edição',
    nameLabel: 'Nome do relatório',
    namePlaceholder: 'Ex.: Resumo Semanal Luanda',
    freqLabel: 'Periodicidade',
    freqWeekly: 'Semanal (últimos 7 dias)',
    freqMonthly: 'Mensal (últimos 30 dias)',
    dayOfWeekLabel: 'Dia da semana',
    dayOfMonthLabel: 'Dia do mês (1–28)',
    recipientNameLabel: 'Nome do destinatário',
    recipientNamePlaceholder: 'Gestor Provincial',
    recipientEmailLabel: 'E-mail do destinatário',
    scopeLabel: 'Âmbito',
    scopeProvince: 'Província específica',
    activeCheckbox: 'Agendamento ativo',
    saving: 'A guardar...',
    saveChanges: 'Guardar alterações',
    createBtn: 'Criar agendamento',
    emptyList: 'Ainda não existem agendamentos criados no Firestore.',
    weeklyTiming: (day) => `Semanal · ${day}`,
    monthlyTiming: (day) => `Mensal · Dia ${day}`,
    badgeActive: 'Ativo',
    badgePaused: 'Pausado',
    scopeInlineLabel: 'Âmbito',
    lastSentLabel: 'Último envio',
    lastErrorLabel: 'Último erro',
    generating: 'A gerar...',
    downloadPdf: 'Baixar PDF',
    sending: 'A enviar...',
    sendNow: 'Enviar agora',
    pauseTitle: 'Pausar',
    activateTitle: 'Ativar',
    editTitle: 'Editar',
    deleteTitle: 'Eliminar',
    footerNoteBefore:
      'Nota operacional: o disparo automático em background (sem browser aberto) requer ligar um agendador externo (ex.: Cloud Scheduler / cron) ao endpoint autenticado',
    footerNoteMid: 'com as variáveis',
    footerNoteEnd: 'configuradas no ambiente de produção.',
  },
  en: {
    periodLabel: (s, e, d) => `${s} to ${e} (${d} days)`,
    alertExpiring: (t, r) => `Badge expiring: ${t} (${r})`,
    alertStaleGps: (t, d) => `GPS pending >7d: ${t} (${d} days)`,
    alertStaleReport: (t, r) => `Report >48h: ${t} (${r})`,
    nationalScope: 'National (21 provinces)',
    nationalScopeShort: 'National (21 prov.)',
    toastUpdated: 'Report schedule updated and logged in audit trail.',
    toastCreated: 'Report schedule created and logged in audit trail.',
    errSave: 'Failed to save schedule.',
    toastDownloaded: (f) => `Real PDF downloaded: ${f}`,
    errPreview: 'Failed to generate PDF preview.',
    toastSent: (e) => `PDF report sent via SMTP to ${e}.`,
    errSmtpMissing:
      'Real dispatch blocked: SMTP is not configured yet (SMTP_HOST, SMTP_USER, SMTP_PASS). Status saved as FAILED (no simulated delivery).',
    errSend: (e, d) => `Failed to send PDF to ${e}: ${d}`,
    smtpErrorFallback: 'SMTP error',
    errDispatch: 'Error dispatching PDF report.',
    errToggle: 'Failed to update status.',
    toastDeleted: 'Schedule deleted and logged in audit trail.',
    errDelete: 'Failed to delete.',
    restrictedBefore: 'Scheduled PDF report settings are only available to',
    restrictedL1: 'Level 1 (Owner)',
    restrictedAnd: 'and',
    restrictedL2: 'Level 2 (Provincial / Operational Managers)',
    eyebrow: 'Automation · PDF Reports by E-mail',
    title: 'Scheduled reports (weekly / monthly)',
    descBefore:
      'Generates a real PDF on the server from Firestore data and delivers it via SMTP (no simulated deliveries). Creation, edits, and dispatches are logged in',
    formEditTitle: 'Edit schedule',
    formNewTitle: 'New PDF report schedule',
    cancelEdit: 'Cancel editing',
    nameLabel: 'Report name',
    namePlaceholder: 'E.g.: Weekly Luanda Summary',
    freqLabel: 'Frequency',
    freqWeekly: 'Weekly (last 7 days)',
    freqMonthly: 'Monthly (last 30 days)',
    dayOfWeekLabel: 'Day of week',
    dayOfMonthLabel: 'Day of month (1–28)',
    recipientNameLabel: 'Recipient name',
    recipientNamePlaceholder: 'Provincial Manager',
    recipientEmailLabel: 'Recipient e-mail',
    scopeLabel: 'Scope',
    scopeProvince: 'Specific province',
    activeCheckbox: 'Active schedule',
    saving: 'Saving...',
    saveChanges: 'Save changes',
    createBtn: 'Create schedule',
    emptyList: 'No schedules created in Firestore yet.',
    weeklyTiming: (day) => `Weekly · ${day}`,
    monthlyTiming: (day) => `Monthly · Day ${day}`,
    badgeActive: 'Active',
    badgePaused: 'Paused',
    scopeInlineLabel: 'Scope',
    lastSentLabel: 'Last sent',
    lastErrorLabel: 'Last error',
    generating: 'Generating...',
    downloadPdf: 'Download PDF',
    sending: 'Sending...',
    sendNow: 'Send now',
    pauseTitle: 'Pause',
    activateTitle: 'Activate',
    editTitle: 'Edit',
    deleteTitle: 'Delete',
    footerNoteBefore:
      'Operational note: automatic background dispatch (without an open browser) requires connecting an external scheduler (e.g., Cloud Scheduler / cron) to the authenticated endpoint',
    footerNoteMid: 'with the variables',
    footerNoteEnd: 'configured in the production environment.',
  },
  fr: {
    periodLabel: (s, e, d) => `${s} au ${e} (${d} jours)`,
    alertExpiring: (t, r) => `Label expirant : ${t} (${r})`,
    alertStaleGps: (t, d) => `GPS en attente >7j : ${t} (${d} jours)`,
    alertStaleReport: (t, r) => `Signalement >48h : ${t} (${r})`,
    nationalScope: 'National (21 provinces)',
    nationalScopeShort: 'National (21 prov.)',
    toastUpdated: 'Planification de rapport mise à jour et enregistrée dans l’audit.',
    toastCreated: 'Planification de rapport créée et enregistrée dans l’audit.',
    errSave: 'Erreur lors de l’enregistrement de la planification.',
    toastDownloaded: (f) => `PDF réel téléchargé : ${f}`,
    errPreview: 'Échec de la génération de l’aperçu PDF.',
    toastSent: (e) => `Rapport PDF envoyé via SMTP à ${e}.`,
    errSmtpMissing:
      'Envoi réel bloqué : SMTP non configuré (SMTP_HOST, SMTP_USER, SMTP_PASS). Statut enregistré comme FAILED (aucun envoi simulé).',
    errSend: (e, d) => `Échec de l’envoi du PDF à ${e} : ${d}`,
    smtpErrorFallback: 'erreur SMTP',
    errDispatch: 'Erreur lors de l’envoi du rapport PDF.',
    errToggle: 'Erreur lors de la mise à jour du statut.',
    toastDeleted: 'Planification supprimée et enregistrée dans l’audit.',
    errDelete: 'Erreur lors de la suppression.',
    restrictedBefore: 'La configuration des rapports PDF planifiés est réservée aux',
    restrictedL1: 'Niveau 1 (Propriétaire)',
    restrictedAnd: 'et',
    restrictedL2: 'Niveau 2 (Responsables Provinciaux / Opérationnels)',
    eyebrow: 'Automatisation · Rapports PDF par E-mail',
    title: 'Rapports planifiés (hebdomadaire / mensuel)',
    descBefore:
      'Génère un vrai PDF sur le serveur à partir des données Firestore et l’envoie via SMTP (sans simulation). Création, modification et envois sont enregistrés dans',
    formEditTitle: 'Modifier la planification',
    formNewTitle: 'Nouvelle planification de rapport PDF',
    cancelEdit: 'Annuler la modification',
    nameLabel: 'Nom du rapport',
    namePlaceholder: 'Ex. : Résumé Hebdomadaire Luanda',
    freqLabel: 'Périodicité',
    freqWeekly: 'Hebdomadaire (7 derniers jours)',
    freqMonthly: 'Mensuel (30 derniers jours)',
    dayOfWeekLabel: 'Jour de la semaine',
    dayOfMonthLabel: 'Jour du mois (1–28)',
    recipientNameLabel: 'Nom du destinataire',
    recipientNamePlaceholder: 'Responsable Provincial',
    recipientEmailLabel: 'E-mail du destinataire',
    scopeLabel: 'Périmètre',
    scopeProvince: 'Province spécifique',
    activeCheckbox: 'Planification active',
    saving: 'Enregistrement...',
    saveChanges: 'Enregistrer les modifications',
    createBtn: 'Créer la planification',
    emptyList: 'Aucune planification créée dans Firestore pour le moment.',
    weeklyTiming: (day) => `Hebdomadaire · ${day}`,
    monthlyTiming: (day) => `Mensuel · Jour ${day}`,
    badgeActive: 'Actif',
    badgePaused: 'En pause',
    scopeInlineLabel: 'Périmètre',
    lastSentLabel: 'Dernier envoi',
    lastErrorLabel: 'Dernière erreur',
    generating: 'Génération...',
    downloadPdf: 'Télécharger le PDF',
    sending: 'Envoi...',
    sendNow: 'Envoyer maintenant',
    pauseTitle: 'Mettre en pause',
    activateTitle: 'Activer',
    editTitle: 'Modifier',
    deleteTitle: 'Supprimer',
    footerNoteBefore:
      'Note opérationnelle : l’envoi automatique en arrière-plan (sans navigateur ouvert) nécessite de relier un planificateur externe (ex. : Cloud Scheduler / cron) au point d’accès authentifié',
    footerNoteMid: 'avec les variables',
    footerNoteEnd: 'configurées dans l’environnement de production.',
  },
};

export const ScheduledReportsSection: FC<ScheduledReportsSectionProps> = ({
  onToast,
  onError,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];
  const weekdays = WEEKDAYS_BY_LANG[language];

  const {
    adminMember,
    entities,
    moderationReports,
    sosAlerts,
    touristsCount,
    touristsList,
    scheduledReports,
    createScheduledReport,
    updateScheduledReport,
    toggleScheduledReportEnabled,
    deleteScheduledReport,
    dispatchScheduledReportPdf,
    downloadReportPdfPreview,
    fetchAvailableStatsMonthlyPeriods,
    fetchStatsMonthlySnapshot,
  } = useAdminAuth();

  const canManage = Boolean(adminMember && adminMember.level <= 2);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState<ScheduledReportFrequency>('weekly');
  const [recipientEmail, setRecipientEmail] = useState(adminMember?.email || '');
  const [recipientName, setRecipientName] = useState(adminMember?.displayName || '');
  const [scopeType, setScopeType] = useState<ScheduledReportScope>('all');
  const [provinceId, setProvinceId] = useState('luanda');
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [dayOfMonth, setDayOfMonth] = useState(1);
  const [enabled, setEnabled] = useState(true);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState<string | null>(null);
  const [smtpBanner, setSmtpBanner] = useState<string | null>(null);

  // Fase 3 · Bloco 3: Expanded PDF report type & statsMonthly YYYY-MM selector
  const [reportType, setReportType] = useState<'operational' | 'by_category' | 'by_nationality'>('operational');
  const [availablePeriods, setAvailablePeriods] = useState<string[]>([]);
  const [selectedPeriodKey, setSelectedPeriodKey] = useState<string>('');
  const [loadingPeriods, setLoadingPeriods] = useState(false);
  const [expandedPdfBusy, setExpandedPdfBusy] = useState(false);
  const [expandedNoDataNote, setExpandedNoDataNote] = useState<string | null>(null);

  useEffect(() => {
    if (!canManage) return;
    let active = true;
    setLoadingPeriods(true);
    fetchAvailableStatsMonthlyPeriods()
      .then((periods) => {
        if (!active) return;
        setAvailablePeriods(periods);
        if (periods.length > 0 && !selectedPeriodKey) {
          setSelectedPeriodKey(periods[0]);
        }
      })
      .catch(() => {
        if (active) setAvailablePeriods([]);
      })
      .finally(() => {
        if (active) setLoadingPeriods(false);
      });
    return () => {
      active = false;
    };
  }, [canManage]);

  const buildLiveReportPayload = (
    targetFreq: ScheduledReportFrequency,
    targetScope: ScheduledReportScope,
    targetProvinceId: string,
    reportTitle: string
  ) => {
    const now = Date.now();
    const days = targetFreq === 'monthly' ? 30 : 7;
    const cutoffMs = now - days * 24 * 60 * 60 * 1000;
    const startLabel = new Date(cutoffMs).toISOString().slice(0, 10);
    const endLabel = new Date(now).toISOString().slice(0, 10);
    const periodLabel = c.periodLabel(startLabel, endLabel, days);

    const scopedEntities =
      targetScope === 'province'
        ? entities.filter((e) => e.primaryProvinceId === targetProvinceId)
        : entities;
    const scopedEntityIds = new Set(scopedEntities.map((e) => e.id));

    const scopedReports =
      targetScope === 'province'
        ? moderationReports.filter((r) => scopedEntityIds.has(r.targetEntityId))
        : moderationReports;

    const scopedSos =
      targetScope === 'province'
        ? sosAlerts.filter((a) => a.provinceId === targetProvinceId)
        : sosAlerts;

    const autoAlerts = computeAdminAutoAlerts(scopedEntities, scopedReports, now);
    const expiringBadges30d = autoAlerts.filter((a) => a.kind === 'badge_expiring').length;
    const staleGpsOver7d = autoAlerts.filter((a) => a.kind === 'stale_gps').length;
    const staleReportsOver48h = autoAlerts.filter((a) => a.kind === 'stale_report').length;

    const newEntitiesInPeriod = scopedEntities.filter((e) => {
      const ms = parseFirestoreTimestampMs(e.createdAt);
      return ms !== null && ms >= cutoffMs;
    }).length;

    const newTouristsInPeriod = touristsList.filter((t) => {
      const ms = parseFirestoreTimestampMs(t.createdAt);
      return ms !== null && ms >= cutoffMs;
    }).length;

    const entityProvMap = new Map<string, string>();
    for (const e of scopedEntities) entityProvMap.set(e.id, e.primaryProvinceId);

    const targetProvinces =
      targetScope === 'province'
        ? ANGOLA_PROVINCES.filter((p) => p.id === targetProvinceId)
        : ANGOLA_PROVINCES;

    const provincesSummary = targetProvinces
      .map((prov) => {
        const pe = scopedEntities.filter((e) => e.primaryProvinceId === prov.id);
        return {
          name: prov.name,
          activeEntities: pe.filter((e) => e.isActive !== false).length,
          verifiedEntities: pe.filter((e) => e.badgeStatus === 'active').length,
          sosCount: scopedSos.filter((a) => a.provinceId === prov.id).length,
          reportsCount: scopedReports.filter((r) => entityProvMap.get(r.targetEntityId) === prov.id)
            .length,
        };
      })
      .filter(
        (row) =>
          targetScope === 'province' ||
          row.activeEntities > 0 ||
          row.sosCount > 0 ||
          row.reportsCount > 0
      );

    const alertHighlights = autoAlerts.slice(0, 12).map((a) => {
      if (a.kind === 'badge_expiring') {
        return c.alertExpiring(a.title, a.referenceDateLabel || '—');
      }
      if (a.kind === 'stale_gps') {
        return c.alertStaleGps(a.title, a.ageDays ?? 0);
      }
      return c.alertStaleReport(a.title, a.referenceDateLabel || `${a.ageDays ?? 0}d`);
    });

    const scopeLabel =
      targetScope === 'province'
        ? ANGOLA_PROVINCES.find((p) => p.id === targetProvinceId)?.name || targetProvinceId
        : c.nationalScope;

    return {
      reportName: reportTitle,
      frequency: targetFreq,
      scopeLabel,
      periodLabel,
      generatedBy: adminMember?.displayName || adminMember?.email || 'Admin NHIMY',
      kpis: {
        totalEntities: scopedEntities.length,
        activeEntities: scopedEntities.filter((e) => e.isActive !== false).length,
        verifiedEntities: scopedEntities.filter((e) => e.badgeStatus === 'active').length,
        pendingVerifications: scopedEntities.filter(
          (e) =>
            !e.hasValidGps ||
            !e.gpsConfirmedByAdmin ||
            (e.verificationStage && e.verificationStage !== 'approved')
        ).length,
        expiringBadges30d,
        staleGpsOver7d,
        staleReportsOver48h,
        openModerationReports: scopedReports.filter(
          (r) => r.status === 'open' || r.status === 'under_review'
        ).length,
        totalModerationReports: scopedReports.length,
        openSosAlerts: scopedSos.filter((a) => a.status !== 'resolved').length,
        totalSosAlerts: scopedSos.length,
        registeredTourists: touristsCount,
        newEntitiesInPeriod,
        newTouristsInPeriod,
      },
      provincesSummary,
      alertHighlights,
    };
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setFrequency('weekly');
    setRecipientEmail(adminMember?.email || '');
    setRecipientName(adminMember?.displayName || '');
    setScopeType('all');
    setProvinceId('luanda');
    setDayOfWeek(1);
    setDayOfMonth(1);
    setEnabled(true);
  };

  const startEdit = (sch: ScheduledReportDoc) => {
    setEditingId(sch.id);
    setName(sch.name);
    setFrequency(sch.frequency);
    setRecipientEmail(sch.recipientEmail);
    setRecipientName(sch.recipientName);
    setScopeType(sch.scopeType);
    setProvinceId(sch.provinceId || 'luanda');
    setDayOfWeek(sch.dayOfWeek || 1);
    setDayOfMonth(sch.dayOfMonth || 1);
    setEnabled(Boolean(sch.enabled));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || saving) return;
    setSaving(true);
    setSmtpBanner(null);
    try {
      const payload = {
        name,
        frequency,
        recipientEmail,
        recipientName,
        scopeType,
        provinceId: scopeType === 'province' ? provinceId : '',
        enabled,
        dayOfWeek,
        dayOfMonth,
      };
      if (editingId) {
        await updateScheduledReport(editingId, payload);
        onToast(c.toastUpdated);
      } else {
        await createScheduledReport(payload);
        onToast(c.toastCreated);
      }
      resetForm();
    } catch (err) {
      onError(err instanceof Error ? err.message : c.errSave);
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = async (sch: ScheduledReportDoc) => {
    setPreviewBusy(sch.id);
    try {
      const payload = buildLiveReportPayload(
        sch.frequency,
        sch.scopeType,
        sch.provinceId,
        sch.name
      );
      const fileName = await downloadReportPdfPreview(payload);
      onToast(c.toastDownloaded(fileName));
    } catch (err) {
      onError(err instanceof Error ? err.message : c.errPreview);
    } finally {
      setPreviewBusy(null);
    }
  };

  const handleSendNow = async (sch: ScheduledReportDoc) => {
    setBusyId(sch.id);
    setSmtpBanner(null);
    try {
      const payload = buildLiveReportPayload(
        sch.frequency,
        sch.scopeType,
        sch.provinceId,
        sch.name
      );
      const res = await dispatchScheduledReportPdf(sch, payload);
      if (res.ok) {
        onToast(c.toastSent(sch.recipientEmail));
      } else {
        const msg = res.missingConfig
          ? c.errSmtpMissing
          : c.errSend(sch.recipientEmail, res.error || c.smtpErrorFallback);
        setSmtpBanner(msg);
        onError(msg);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : c.errDispatch);
    } finally {
      setBusyId(null);
    }
  };

  const buildStatsPdfExtras = (snapshot: StatsMonthlyDoc) => {
    const categorySummary = Object.entries(snapshot.byCategory || {}).map(([cat, b]) => ({
      category: cat,
      searches: b.searches || 0,
      completedBookings: b.completedBookings || 0,
      uniqueTourists: b.uniqueTourists || 0,
      declaredServiceUnits: b.declaredServiceUnits || 0,
      verifiedReviews: b.verifiedReviews || 0,
      averageRating: b.averageRating ?? null,
      declaredRevenueAoa: b.declaredRevenueAoa || 0,
      currentAvgResponseMinutes: b.currentAvgResponseMinutes ?? null,
      currentResponseEntitiesCount: b.currentResponseEntitiesCount || 0,
    }));

    const nat = snapshot.byNationality;
    const nationalitySummary = nat
      ? {
          minGroupThreshold: Math.max(3, nat.minGroupThreshold || 3),
          newTourists: nat.newTourists,
          byProvince: Object.entries(nat.byProvince || {}).map(([key, bucket]) => ({ key, bucket })),
          byCategory: Object.entries(nat.byCategory || {}).map(([key, bucket]) => ({ key, bucket })),
        }
      : undefined;

    return {
      statsPeriodKey: snapshot.periodKey,
      statsSummary: {
        searchesCount: snapshot.searchesCount || 0,
        newTouristsCount: snapshot.newTouristsCount || 0,
        completedBookingsCount: snapshot.completedBookingsCount || 0,
        verifiedReviewsCount: snapshot.verifiedReviewsCount || 0,
        monthlyClosingsSubmittedCount: snapshot.monthlyClosingsSubmittedCount || 0,
        closingDeclaredRevenueAoaTotal: snapshot.closingDeclaredRevenueAoaTotal || 0,
        truncatedSources: snapshot.truncatedSources || [],
      },
      categorySummary,
      nationalitySummary,
    };
  };

  const handleDownloadExpandedPdf = async () => {
    setExpandedNoDataNote(null);
    const requiresStats = reportType === 'by_category' || reportType === 'by_nationality';
    if (requiresStats && !selectedPeriodKey) {
      setExpandedNoDataNote(
        language === 'en'
          ? 'Not enough data for this period. Generate a monthly snapshot first.'
          : language === 'fr'
            ? 'Données insuffisantes pour cette période. Générez d’abord un instantané mensuel.'
            : 'Sem dados suficientes para este período. Calcule primeiro o snapshot mensal (statsMonthly).'
      );
      return;
    }

    setExpandedPdfBusy(true);
    try {
      let snapshot: StatsMonthlyDoc | null = null;
      if (selectedPeriodKey) {
        snapshot = await fetchStatsMonthlySnapshot(selectedPeriodKey);
      }
      if (requiresStats && !snapshot) {
        setExpandedNoDataNote(
          language === 'en'
            ? 'Not enough data for this period.'
            : language === 'fr'
              ? 'Données insuffisantes pour cette période.'
              : 'Sem dados suficientes para este período.'
        );
        return;
      }

      if (reportType === 'by_nationality' && snapshot && !snapshot.byNationality) {
        setExpandedNoDataNote(
          language === 'en'
            ? 'This monthly snapshot predates nationality tracking. Recalculate it to include masked nationality buckets.'
            : language === 'fr'
              ? 'Cet instantané est antérieur au suivi des nationalités. Recalculez-le pour inclure les données masquées.'
              : 'Este snapshot mensal foi gerado antes dos indicadores por nacionalidade. Recalcule o mês para incluir estes dados mascarados.'
        );
        return;
      }

      const title =
        reportType === 'by_category'
          ? `Relatório por Categoria · ${selectedPeriodKey}`
          : reportType === 'by_nationality'
            ? `Relatório por Nacionalidade · ${selectedPeriodKey}`
            : `Relatório Operacional${selectedPeriodKey ? ` · ${selectedPeriodKey}` : ''}`;

      const basePayload = buildLiveReportPayload(
        selectedPeriodKey ? 'monthly' : 'weekly',
        'all',
        '',
        title
      );
      const payload: Record<string, unknown> = {
        ...basePayload,
        reportType,
        ...(selectedPeriodKey ? { periodLabel: `${selectedPeriodKey} (statsMonthly)` } : {}),
        ...(snapshot ? buildStatsPdfExtras(snapshot) : {}),
      };
      const fileName = await downloadReportPdfPreview(payload);
      onToast(c.toastDownloaded(fileName));
    } catch (err) {
      onError(err instanceof Error ? err.message : c.errPreview);
    } finally {
      setExpandedPdfBusy(false);
    }
  };

  const sortedSchedules = useMemo(
    () => [...scheduledReports].sort((a, b) => a.name.localeCompare(b.name)),
    [scheduledReports]
  );

  if (!canManage) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm text-xs text-slate-600">
        {c.restrictedBefore} <strong>{c.restrictedL1}</strong> {c.restrictedAnd}{' '}
        <strong>{c.restrictedL2}</strong>.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C] flex items-center gap-1.5">
            <CalendarClock className="w-3.5 h-3.5" />
            <span>{c.eyebrow}</span>
          </span>
          <h3 className="text-lg font-extrabold text-[#0B2545] mt-0.5">{c.title}</h3>
          <p className="text-slate-500 mt-0.5">
            {c.descBefore} <strong>adminAuditLogs</strong>.
          </p>
        </div>
      </div>

      {smtpBanner && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2 font-semibold">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{smtpBanner}</span>
        </div>
      )}

      {/* Expanded Immediate PDF Report Generator (Operational / Category / Nationality) */}
      <div className="p-4 rounded-2xl bg-orange-50/60 border border-orange-200 space-y-3">
        <div>
          <strong className="text-sm text-[#0B2545] block">
            {language === 'en'
              ? 'Expanded PDF Reports (statsMonthly)'
              : language === 'fr'
                ? 'Rapports PDF enrichis (statsMonthly)'
                : 'Relatórios PDF Expandidos (statsMonthly)'}
          </strong>
          <p className="text-[11px] text-slate-600 mt-0.5">
            {language === 'en'
              ? 'Reuses masked monthly aggregates (minimum group threshold >= 3) and uncapped AOA currency formatting.'
              : language === 'fr'
                ? 'Réutilise les agrégats mensuels masqués (seuil minimal >= 3) et les montants AOA complets.'
                : 'Reaproveita os agregados mensais já mascarados (limiar mínimo ≥ 3) e valores monetários em AOA sem truncagem.'}
          </p>
        </div>
        <div className="grid sm:grid-cols-3 gap-3 items-end">
          <label className="block space-y-1">
            <span className="font-bold text-slate-700">
              {language === 'en' ? 'Report type' : language === 'fr' ? 'Type de rapport' : 'Tipo de relatório'}
            </span>
            <select
              value={reportType}
              onChange={(e) => {
                setReportType(e.target.value as 'operational' | 'by_category' | 'by_nationality');
                setExpandedNoDataNote(null);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
            >
              <option value="operational">
                {language === 'en' ? 'Operational (current)' : language === 'fr' ? 'Opérationnel (actuel)' : 'Operacional (atual)'}
              </option>
              <option value="by_category">
                {language === 'en' ? 'By category' : language === 'fr' ? 'Par catégorie' : 'Por categoria'}
              </option>
              <option value="by_nationality">
                {language === 'en' ? 'By nationality (masked >= 3)' : language === 'fr' ? 'Par nationalité (masqué >= 3)' : 'Por nacionalidade (mascarado ≥ 3)'}
              </option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-bold text-slate-700">
              {language === 'en' ? 'Period (YYYY-MM)' : language === 'fr' ? 'Période (YYYY-MM)' : 'Período (YYYY-MM)'}
            </span>
            <select
              value={selectedPeriodKey}
              onChange={(e) => {
                setSelectedPeriodKey(e.target.value);
                setExpandedNoDataNote(null);
              }}
              disabled={loadingPeriods || availablePeriods.length === 0}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold disabled:bg-slate-100"
            >
              {availablePeriods.length === 0 ? (
                <option value="">
                  {loadingPeriods
                    ? '...'
                    : language === 'en'
                      ? 'No monthly snapshots yet'
                      : language === 'fr'
                        ? 'Aucun instantané mensuel'
                        : 'Sem snapshots mensais ainda'}
                </option>
              ) : (
                <>
                  {reportType === 'operational' && (
                    <option value="">
                      {language === 'en' ? 'Live window only' : language === 'fr' ? 'Fenêtre en direct uniquement' : 'Apenas janela em tempo real'}
                    </option>
                  )}
                  {availablePeriods.map((pk) => (
                    <option key={pk} value={pk}>
                      {pk}
                    </option>
                  ))}
                </>
              )}
            </select>
          </label>

          <button
            type="button"
            onClick={() => void handleDownloadExpandedPdf()}
            disabled={expandedPdfBusy}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] disabled:bg-slate-300 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {expandedPdfBusy
                ? c.generating
                : language === 'en'
                  ? 'Generate PDF'
                  : language === 'fr'
                    ? 'Générer le PDF'
                    : 'Gerar PDF'}
            </span>
          </button>
        </div>

        {expandedNoDataNote && (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold text-[11px] flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
            <span>{expandedNoDataNote}</span>
          </div>
        )}
      </div>

      {/* Schedule Creation / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <strong className="text-sm text-[#0B2545] flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#EA580C]" />
            <span>{editingId ? c.formEditTitle : c.formNewTitle}</span>
          </strong>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {c.cancelEdit}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">{c.nameLabel}</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={c.namePlaceholder}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{c.freqLabel}</label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as ScheduledReportFrequency)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            >
              <option value="weekly">{c.freqWeekly}</option>
              <option value="monthly">{c.freqMonthly}</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {frequency === 'weekly' ? c.dayOfWeekLabel : c.dayOfMonthLabel}
            </label>
            {frequency === 'weekly' ? (
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                {weekdays.map((d) => (
                  <option key={d.val} value={d.val}>
                    {d.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="number"
                min={1}
                max={28}
                value={dayOfMonth}
                onChange={(e) => setDayOfMonth(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white tabular-nums"
              />
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{c.recipientNameLabel}</label>
            <input
              type="text"
              required
              maxLength={120}
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder={c.recipientNamePlaceholder}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{c.recipientEmailLabel}</label>
            <input
              type="email"
              required
              maxLength={160}
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="gestor@nhimyturismo.ao"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{c.scopeLabel}</label>
            <div className="flex gap-2">
              <select
                value={scopeType}
                onChange={(e) => setScopeType(e.target.value as ScheduledReportScope)}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="all">{c.nationalScopeShort}</option>
                <option value="province">{c.scopeProvince}</option>
              </select>
              {scopeType === 'province' && (
                <select
                  value={provinceId}
                  onChange={(e) => setProvinceId(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  {ANGOLA_PROVINCES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 font-bold text-[#0B2545] cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>{c.activeCheckbox}</span>
          </label>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer disabled:opacity-60"
          >
            {saving ? c.saving : editingId ? c.saveChanges : c.createBtn}
          </button>
        </div>
      </form>

      {/* Persisted Schedules List */}
      <div className="space-y-2.5">
        {sortedSchedules.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-slate-300 text-slate-500 text-center">
            {c.emptyList}
          </div>
        ) : (
          sortedSchedules.map((sch) => {
            const scopeLabel =
              sch.scopeType === 'province'
                ? ANGOLA_PROVINCES.find((p) => p.id === sch.provinceId)?.name || sch.provinceId
                : c.nationalScope;
            const scheduleTiming =
              sch.frequency === 'weekly'
                ? c.weeklyTiming(weekdays.find((d) => d.val === sch.dayOfWeek)?.label || weekdays[0].label)
                : c.monthlyTiming(sch.dayOfMonth);
            const statusBadge =
              sch.lastDeliveryStatus === 'sent' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase">
                  <CheckCircle2 className="w-3 h-3" />
                  sent
                </span>
              ) : sch.lastDeliveryStatus === 'failed' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-bold uppercase">
                  <AlertTriangle className="w-3 h-3" />
                  failed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                  <Clock className="w-3 h-3" />
                  pending
                </span>
              );

            return (
              <div
                key={sch.id}
                className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm text-[#0B2545]">{sch.name}</strong>
                      {statusBadge}
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          sch.enabled
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {sch.enabled ? c.badgeActive : c.badgePaused}
                      </span>
                    </div>
                    <p className="text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{scheduleTiming}</span>
                      <span>
                        · {c.scopeInlineLabel}: <strong>{scopeLabel}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        · <Mail className="w-3 h-3 text-slate-400" />
                        {sch.recipientName} ({sch.recipientEmail})
                      </span>
                    </p>
                    {sch.lastSentAtMs > 0 && (
                      <p className="text-[11px] text-emerald-700">
                        {c.lastSentLabel}:{' '}
                        {new Date(sch.lastSentAtMs).toISOString().replace('T', ' ').slice(0, 16)} UTC
                        {sch.lastPdfPeriodLabel ? ` · ${sch.lastPdfPeriodLabel}` : ''}
                      </p>
                    )}
                    {sch.lastDeliveryStatus === 'failed' && sch.lastDeliveryError && (
                      <p className="text-[11px] text-rose-700 font-semibold break-words">
                        {c.lastErrorLabel}: {sch.lastDeliveryError}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={previewBusy === sch.id}
                      onClick={() => handlePreview(sch)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B2545] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{previewBusy === sch.id ? c.generating : c.downloadPdf}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === sch.id}
                      onClick={() => handleSendNow(sch)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{busyId === sch.id ? c.sending : c.sendNow}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        toggleScheduledReportEnabled(sch.id, !sch.enabled).catch((err) =>
                          onError(err instanceof Error ? err.message : c.errToggle)
                        )
                      }
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                      title={sch.enabled ? c.pauseTitle : c.activateTitle}
                      aria-label={sch.enabled ? c.pauseTitle : c.activateTitle}
                    >
                      {sch.enabled ? (
                        <PauseCircle className="w-4 h-4" />
                      ) : (
                        <PlayCircle className="w-4 h-4 text-emerald-700" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(sch)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                      title={c.editTitle}
                      aria-label={c.editTitle}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        deleteScheduledReport(sch.id)
                          .then(() => onToast(c.toastDeleted))
                          .catch((err) =>
                            onError(err instanceof Error ? err.message : c.errDelete)
                          )
                      }
                      className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 cursor-pointer"
                      title={c.deleteTitle}
                      aria-label={c.deleteTitle}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3">
        {c.footerNoteBefore} <code>/api/admin/reports/send-pdf</code> {c.footerNoteMid}{' '}
        <code>SMTP_HOST</code>, <code>SMTP_USER</code>, <code>SMTP_PASS</code> {c.footerNoteEnd}
      </p>
    </div>
  );
};
