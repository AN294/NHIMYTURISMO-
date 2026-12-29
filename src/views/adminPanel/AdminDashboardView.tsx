import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation, useTranslateError } from '../../i18n';
import {
  BulkEntityAction,
  BulkEntityResult,
  UpdateAdminEntityPayload,
  useAdminAuth,
} from '../../contexts/AdminAuthContext';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { AdminLoginView } from './AdminLoginView';
import { NhimyGoogleMap } from '../../components/gps/NhimyGoogleMap';
import { AutoTranslatedText } from '../../components/common/AutoTranslatedText';
import { LoadMoreBar } from '../../components/common/LoadMoreBar';
import { PartnersManagerSection } from '../../components/admin/PartnersManagerSection';
import { AdminCommandPalette } from '../../components/admin/AdminCommandPalette';
import { AdminEvolutionChart } from '../../components/admin/AdminEvolutionChart';
import { TrustScoreModal } from '../../components/admin/TrustScoreModal';
import { AdminProvinceHeatmap } from '../../components/admin/AdminProvinceHeatmap';
import { AdminAutoAlertsCard } from '../../components/admin/AdminAutoAlertsCard';
import { AdminComplianceModal } from '../../components/admin/AdminComplianceModal';
import { ExpiredDocumentsPreviewModal } from '../../components/admin/ExpiredDocumentsPreviewModal';
import { DuplicateWarningModal } from '../../components/admin/DuplicateWarningModal';
import { ScheduledReportsSection } from '../../components/admin/ScheduledReportsSection';
import { AdminMonthlyClosingsSection } from '../../components/admin/AdminMonthlyClosingsSection';
import { AdminStatsMonthlySection } from '../../components/admin/AdminStatsMonthlySection';
import { AdminExecutiveSummaryCard } from '../../components/admin/AdminExecutiveSummaryCard';
import { AdminNationalityCategoryPanel } from '../../components/admin/AdminNationalityCategoryPanel';
import {
  AdminEntityApplicationsSection,
  markEntityApplicationApproved,
} from '../../components/admin/AdminEntityApplicationsSection';
import { formatAnonymizedName } from '../../lib/privacyLabels';
import { getPreviousPeriodKey, isValidPeriodKey, shiftPeriodKey } from '../../lib/monthlyClosing';
import { computeAdminAutoAlerts } from '../../lib/adminAlerts';
import {
  computeExpiredDocumentsReconciliationPreview,
  evaluateAlvaraExpiry,
  evaluateEntityComplianceCompleteness,
} from '../../lib/entityCompliance';
import {
  DuplicateMatchResult,
  findDeterministicDuplicates,
} from '../../lib/duplicateDetection';
import {
  aggregateReviewsByEntity,
  computeEntityTrustScore,
  normalizeSearchText,
  TrustScoreBreakdown,
} from '../../lib/trustScore';
import { geocodeAddressInAngola, isValidAngolaCoordinates } from '../../lib/geocoding';
import { HEALTH_SUBCATEGORIES, getHealthSubcategoryLabel } from '../../lib/healthHelpers';
import {
  TRANSPORT_SERVICE_TYPES,
  getTransportServiceTypeLabel,
} from '../../lib/transportHelpers';
import {
  ENTITY_LIFECYCLE_STATES,
  computeEntityStatusMigrationPreview,
  getEntityStatusBadgeClasses,
  getEntityStatusLabel,
  resolveEntityLifecycleStatus,
} from '../../lib/entityStateMachine';
import {
  formatInviteRemainingTime,
  resolveInviteEffectiveStatus,
} from '../../lib/inviteHelpers';
import { getMissingTouristProfileFields } from '../../lib/chatService';
import {
  getNationalityLabel,
  getNightsStayedLabel,
  getOriginDisplayLabel,
  getTravelCompanionLabel,
  getTravelerTypeLabel,
} from '../../lib/touristProfile';
import {
  AdminCreatedEntityHandoff,
  AdminLevel,
  BadgeProposalType,
  BadgeStatus,
  CategorySlug,
  EntityApplicationDoc,
  EntityLifecycleStatus,
  EntityProfileDoc,
  GpsMarkingMethod,
  HealthSubcategory,
  ModerationSourceType,
  SosAlertStatus,
  StatsMonthlyDoc,
  TouristProfileDoc,
  TransportServiceType,
  VerificationStage,
} from '../../types';
import {
  AlertTriangle,
  Award,
  BellRing,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Handshake,
  KeyRound,
  LayoutDashboard,
  LocateFixed,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageSquareWarning,
  Navigation,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
  XCircle,
} from 'lucide-react';

type AdminTab = 'overview' | 'entities' | 'verifications' | 'moderation' | 'reports';

interface AdminDashboardViewProps {
  onBackToHome: () => void;
}

const ANGOLA_BOUNDS = {
  latMax: -4.3,
  latMin: -18.1,
  lngMin: 11.5,
  lngMax: 24.1,
};

const formatTimestamp = (ts: unknown, locale = 'pt-AO'): string => {
  if (!ts) return '—';
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    const d = (ts as { toDate: () => Date }).toDate();
    return d.toLocaleString(locale, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return String(ts);
};

const downloadFile = (filename: string, content: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const csvEscape = (value: unknown): string => {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
};

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onBackToHome }) => {
  const { t, language } = useTranslation();
  const translateError = useTranslateError();
  const numberLocale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';

  const categories: { slug: CategorySlug; label: string }[] = useMemo(
    () => [
      { slug: 'hoteis', label: t.categories.hoteis },
      { slug: 'alojamentos', label: t.categories.alojamentos },
      { slug: 'guias', label: t.categories.guias },
      { slug: 'restaurantes', label: t.categories.restaurantes },
      { slug: 'transportes_experiencias', label: t.categories.transportes },
      { slug: 'saude', label: t.categories.saude },
    ],
    [t]
  );

  const gpsMethodLabel = (method?: string) => {
    if (method === 'painel') return t.ext.adminPanel.methodPainelShort;
    if (method === 'endereco') return t.ext.adminPanel.methodEnderecoShort;
    return t.ext.adminPanel.methodPresencialShort;
  };
  const {
    authUser,
    authReady,
    adminMember,
    blockedError,
    unauthorizedError,
    twoFactorLoading,
    twoFactorRequired,
    twoFactorVerified,
    lockTwoFactorSession,
    resetMemberTwoFactor,
    entities,
    entitiesTotalCount,
    entitiesHasMore,
    entitiesLoadingMore,
    loadMoreEntities,
    touristsCount,
    totalTouristVisits,
    touristsList,
    reviewsList,
    entityCatalogCounts,
    moderationReports,
    moderationTotalCount,
    moderationHasMore,
    moderationLoadingMore,
    loadMoreModerationReports,
    sosAlerts,
    sosHasMore,
    sosLoadingMore,
    loadMoreSosAlerts,
    teamMembers,
    teamInvites,
    entityInvites,
    auditLogs,
    auditLogsTotalCount,
    auditLogsHasMore,
    auditLogsLoadingMore,
    loadMoreAuditLogs,
    logout,
    changeOwnPassword,
    refreshLiveCounts,
    createEntityByAdmin,
    createEntityWithInvite,
    revokeEntityInvite,
    backfillEntityStatuses,
    updateEntityComplianceByAdmin,
    reconcileExpiredDocuments,
    updateEntityByAdmin,
    deleteEntityByAdmin,
    bulkUpdateEntities,
    setEntityBadge,
    toggleEntityActive,
    confirmEntityGps,
    updateSosAlertStatus,
    decideBadgeProposal,
    updateVerificationProgress,
    proposeBadgeAction,
    createModerationReport,
    addOperationalReportNote,
    moderateReport,
    inviteTeamMember,
    resendInviteEmail,
    updateTeamMemberLevel,
    toggleBlockTeamMember,
    revokeInvite,
    fetchSearchCountsByProvince,
    fetchStatsMonthlySnapshot,
    fetchAvailableStatsMonthlyPeriods,
  } = useAdminAuth();

  // Strictly 5 tabs
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [searchCountsByProvince, setSearchCountsByProvince] = useState<Record<string, number>>({});
  const [searchDataLoaded, setSearchDataLoaded] = useState(false);

  // Fase 3 - Bloco 1: Painel Executivo & camadas históricas statsMonthly (exclusivo L1/L2)
  const [selectedStatsPeriod, setSelectedStatsPeriod] = useState<string>(() => getPreviousPeriodKey());
  const [availableStatsPeriods, setAvailableStatsPeriods] = useState<string[]>([]);
  const [currentStatsMonthly, setCurrentStatsMonthly] = useState<StatsMonthlyDoc | null>(null);
  const [previousStatsMonthly, setPreviousStatsMonthly] = useState<StatsMonthlyDoc | null>(null);
  const [statsMonthlyLoading, setStatsMonthlyLoading] = useState(false);
  const [statsMonthlyReloadNonce, setStatsMonthlyReloadNonce] = useState(0);
  const [kpiLastRefreshedAtMs, setKpiLastRefreshedAtMs] = useState<number | null>(null);

  // Header own-password drawer
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwFeedback, setPwFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Level 1 Invite form & email delivery UI state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteLevel, setInviteLevel] = useState<AdminLevel>(3);
  const [sendingInvite, setSendingInvite] = useState(false);
  const [resendingInviteKey, setResendingInviteKey] = useState<string | null>(null);

  // Entities Tab filters & Add Entity form (Level 1 & 2)
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProv, setFilterProv] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterEntityStatus, setFilterEntityStatus] = useState<'' | EntityLifecycleStatus>('');
  const [trustSort, setTrustSort] = useState<'default' | 'asc' | 'desc'>('default');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Phase B: Command Palette, Trust Score modal, Tourist quick-view, and focus highlights
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [trustModalEntityId, setTrustModalEntityId] = useState<string | null>(null);
  const [selectedTourist, setSelectedTourist] = useState<TouristProfileDoc | null>(null);
  const [focusedEntityId, setFocusedEntityId] = useState<string | null>(null);
  const [focusedReportId, setFocusedReportId] = useState<string | null>(null);

  // Item 3: Edit & Delete Entity modal states
  const [editingEntity, setEditingEntity] = useState<EntityProfileDoc | null>(null);
  const [editForm, setEditForm] = useState<UpdateAdminEntityPayload | null>(null);
  const [editGeoLoading, setEditGeoLoading] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingEntityTarget, setDeletingEntityTarget] = useState<EntityProfileDoc | null>(null);
  const [deletingEntityLoading, setDeletingEntityLoading] = useState(false);

  // Item 13: Deterministic duplicate detection review modal state
  const [duplicateReviewModal, setDuplicateReviewModal] = useState<{
    mode: 'create' | 'edit';
    candidateName: string;
    matches: DuplicateMatchResult[];
  } | null>(null);

  // Item 4: Bulk Selection & Bulk Actions states
  const [selectedEntityIds, setSelectedEntityIds] = useState<string[]>([]);
  const [bulkConfirmModal, setBulkConfirmModal] = useState<{
    action: BulkEntityAction;
    badgeUntil: string;
    verificationConfirmed: boolean;
  } | null>(null);
  const [bulkExecuting, setBulkExecuting] = useState(false);
  const [bulkSummary, setBulkSummary] = useState<BulkEntityResult | null>(null);

  const defaultUntil = new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];
  const [entName, setEntName] = useState('');
  const [entCategory, setEntCategory] = useState<CategorySlug>('hoteis');
  const [entHealthSubcategory, setEntHealthSubcategory] =
    useState<HealthSubcategory>('hospital_clinica');
  const [entTransportServiceType, setEntTransportServiceType] =
    useState<TransportServiceType>('transporte_experiencia');
  const [entProvince, setEntProvince] = useState('namibe');
  const [entMunicipality, setEntMunicipality] = useState('Moçâmedes');
  const [entReference, setEntReference] = useState('');
  const [entPriceAoa, setEntPriceAoa] = useState('45000');
  const [entPhotoUrl, setEntPhotoUrl] = useState('');
  const [entContactPhone, setEntContactPhone] = useState('');
  const [entGpsMethod, setEntGpsMethod] = useState<GpsMarkingMethod>('presencial');
  const [entLat, setEntLat] = useState<number>(-15.1961);
  const [entLng, setEntLng] = useState<number>(12.1522);
  const [entHasValidGps, setEntHasValidGps] = useState<boolean>(true);
  const [entGeoLoading, setEntGeoLoading] = useState<boolean>(false);
  const [entBadgeStatus, setEntBadgeStatus] = useState<BadgeStatus>('pending');
  const [entBadgeUntil, setEntBadgeUntil] = useState(defaultUntil);
  const [entEmail, setEntEmail] = useState('');
  const [entPassword, setEntPassword] = useState('');
  const [createAccessMode, setCreateAccessMode] = useState<'invite' | 'password'>('invite');
  const [pendingApplication, setPendingApplication] = useState<EntityApplicationDoc | null>(null);
  const [applicationsRefreshSignal, setApplicationsRefreshSignal] = useState(0);
  const [createdInviteHandoff, setCreatedInviteHandoff] = useState<{
    entityId: string;
    entityName: string;
    category: CategorySlug;
    primaryProvinceId: string;
    email: string;
    inviteUrl: string;
    expiresAtMs: number;
    tokenHash: string;
  } | null>(null);
  const [showMigrationPreview, setShowMigrationPreview] = useState(false);
  const [migratingStatuses, setMigratingStatuses] = useState(false);
  const [complianceModalEntity, setComplianceModalEntity] = useState<EntityProfileDoc | null>(null);
  const [expiredPreviewModalOpen, setExpiredPreviewModalOpen] = useState(false);
  const [entOtherProvinces, setEntOtherProvinces] = useState<string[]>([]);
  const [creatingEntity, setCreatingEntity] = useState(false);
  const [createdHandoff, setCreatedHandoff] = useState<AdminCreatedEntityHandoff | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [sosNoteDrafts, setSosNoteDrafts] = useState<Record<string, string>>({});

  // Per-entity inline draft state (dates for L1/2 badge grant, proposals for L3)
  const [badgeDateDrafts, setBadgeDateDrafts] = useState<Record<string, string>>({});
  const [proposalActionDrafts, setProposalActionDrafts] = useState<Record<string, BadgeProposalType>>({});
  const [proposalReasonDrafts, setProposalReasonDrafts] = useState<Record<string, string>>({});

  // Verifications Tab inline drafts
  const [stageDrafts, setStageDrafts] = useState<Record<string, VerificationStage>>({});
  const [verifNoteDrafts, setVerifNoteDrafts] = useState<Record<string, string>>({});

  // Moderation Tab new report & inline notes
  const [repTargetId, setRepTargetId] = useState('');
  const [repSourceType, setRepSourceType] = useState<ModerationSourceType>('complaint');
  const [repReporter, setRepReporter] = useState('');
  const [repReason, setRepReason] = useState('');
  const [opNoteDrafts, setOpNoteDrafts] = useState<Record<string, string>>({});
  const [resNoteDrafts, setResNoteDrafts] = useState<Record<string, string>>({});

  const showToast = (msg: string) => {
    setErrorBanner(null);
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const showErr = (err: unknown) => {
    setToastMsg(null);
    setErrorBanner(translateError(err));
  };

  const isAdminGateCleared = Boolean(
    authReady &&
      authUser &&
      authUser.emailVerified &&
      !blockedError &&
      !unauthorizedError &&
      adminMember &&
      !adminMember.isBlocked &&
      !twoFactorLoading &&
      (!twoFactorRequired || twoFactorVerified)
  );

  useEffect(() => {
    if (!isAdminGateCleared) {
      setPaletteOpen(false);
      return;
    }
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [isAdminGateCleared]);

  const categoryLabelsMap = useMemo(() => {
    const map: Record<CategorySlug, string> = {
      hoteis: t.categories.hoteis,
      alojamentos: t.categories.alojamentos,
      guias: t.categories.guias,
      restaurantes: t.categories.restaurantes,
      transportes_experiencias: t.categories.transportes,
      saude: t.categories.saude,
    };
    return map;
  }, [t]);

  const reviewStatsByEntity = useMemo(
    () => aggregateReviewsByEntity(reviewsList),
    [reviewsList]
  );

  const trustScoresByEntity = useMemo(() => {
    const map: Record<string, TrustScoreBreakdown> = {};
    for (const ent of entities) {
      const catalogCount = Object.prototype.hasOwnProperty.call(entityCatalogCounts, ent.id)
        ? entityCatalogCounts[ent.id]
        : null;
      map[ent.id] = computeEntityTrustScore({
        entity: ent,
        catalogCount,
        reviewStats: reviewStatsByEntity[ent.id] || null,
        reports: moderationReports,
        audience: 'admin',
      });
    }
    return map;
  }, [entities, entityCatalogCounts, reviewStatsByEntity, moderationReports]);

  const filteredEntities = useMemo(() => {
    const q = normalizeSearchText(searchTerm);
    const list = entities.filter((e) => {
      if (filterProv && e.primaryProvinceId !== filterProv) return false;
      if (filterCat && e.category !== filterCat) return false;
      if (filterEntityStatus && resolveEntityLifecycleStatus(e) !== filterEntityStatus) {
        return false;
      }
      if (q) {
        const provName =
          ANGOLA_PROVINCES.find((p) => p.id === e.primaryProvinceId)?.name || e.primaryProvinceId;
        const blob = normalizeSearchText(
          `${e.name} ${e.municipality || ''} ${provName} ${e.category} ${e.entityEmail || ''}`
        );
        if (!blob.includes(q)) return false;
      }
      return true;
    });

    if (trustSort === 'asc') {
      return [...list].sort(
        (a, b) =>
          (trustScoresByEntity[a.id]?.totalScore ?? 0) -
          (trustScoresByEntity[b.id]?.totalScore ?? 0)
      );
    }
    if (trustSort === 'desc') {
      return [...list].sort(
        (a, b) =>
          (trustScoresByEntity[b.id]?.totalScore ?? 0) -
          (trustScoresByEntity[a.id]?.totalScore ?? 0)
      );
    }
    return list;
  }, [entities, searchTerm, filterProv, filterCat, filterEntityStatus, trustSort, trustScoresByEntity]);

  const entityStatusMigrationPreview = useMemo(
    () => computeEntityStatusMigrationPreview(entities),
    [entities]
  );

  const verificationItems = useMemo(() => {
    return entities.filter(
      (e) =>
        e.badgeStatus === 'pending' ||
        (e.badgeProposal && e.badgeProposal !== 'none') ||
        (e.verificationStage && e.verificationStage !== 'approved')
    );
  }, [entities]);

  useEffect(() => {
    if (
      !authReady ||
      !authUser ||
      !authUser.emailVerified ||
      !adminMember ||
      adminMember.isBlocked ||
      adminMember.level > 2 ||
      (twoFactorRequired && !twoFactorVerified)
    ) {
      setSearchCountsByProvince({});
      setSearchDataLoaded(false);
      return;
    }
    let cancelled = false;
    fetchSearchCountsByProvince()
      .then((counts) => {
        if (!cancelled) {
          setSearchCountsByProvince(counts);
          setSearchDataLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setSearchDataLoaded(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, authUser, adminMember?.uid, adminMember?.level, adminMember?.isBlocked, twoFactorRequired, twoFactorVerified]);

  useEffect(() => {
    if (isAdminGateCleared && kpiLastRefreshedAtMs === null) {
      setKpiLastRefreshedAtMs(Date.now());
    }
  }, [isAdminGateCleared, kpiLastRefreshedAtMs]);

  useEffect(() => {
    if (!isAdminGateCleared || !adminMember || adminMember.level > 2) {
      setAvailableStatsPeriods([]);
      setCurrentStatsMonthly(null);
      setPreviousStatsMonthly(null);
      setStatsMonthlyLoading(false);
      return;
    }
    let cancelled = false;
    fetchAvailableStatsMonthlyPeriods()
      .then((periods) => {
        if (!cancelled) {
          setAvailableStatsPeriods(periods);
        }
      })
      .catch(() => {
        if (!cancelled) setAvailableStatsPeriods([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdminGateCleared, adminMember?.uid, adminMember?.level, statsMonthlyReloadNonce]);

  useEffect(() => {
    if (!isAdminGateCleared || !adminMember || adminMember.level > 2 || !isValidPeriodKey(selectedStatsPeriod)) {
      return;
    }
    let cancelled = false;
    const prevPeriod = shiftPeriodKey(selectedStatsPeriod, -1);
    setStatsMonthlyLoading(true);
    Promise.all([
      fetchStatsMonthlySnapshot(selectedStatsPeriod),
      fetchStatsMonthlySnapshot(prevPeriod),
    ])
      .then(([curr, prev]) => {
        if (!cancelled) {
          setCurrentStatsMonthly(curr);
          setPreviousStatsMonthly(prev);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCurrentStatsMonthly(null);
          setPreviousStatsMonthly(null);
        }
      })
      .finally(() => {
        if (!cancelled) setStatsMonthlyLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    isAdminGateCleared,
    adminMember?.uid,
    adminMember?.level,
    selectedStatsPeriod,
    statsMonthlyReloadNonce,
  ]);

  const jumpToStatsMonthly = () => {
    setActiveTab('reports');
    setTimeout(() => {
      document
        .getElementById('admin-stats-monthly-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  // Security Gate: Require active non-blocked, email-verified, 2FA-verified (L1/2) NHIMY Admin
  if (
    !authReady ||
    !authUser ||
    !authUser.emailVerified ||
    blockedError ||
    unauthorizedError ||
    !adminMember ||
    adminMember.isBlocked ||
    twoFactorLoading ||
    (twoFactorRequired && !twoFactorVerified)
  ) {
    return <AdminLoginView onBackToHome={onBackToHome} />;
  }

  const isLevel1 = adminMember.level === 1;
  const isLevel1Or2 = adminMember.level <= 2;
  const isLevel3 = adminMember.level === 3;

  const levelDisplayLabel =
    adminMember.level === 1
      ? t.adminPanel.level1Label
      : adminMember.level === 2
        ? t.adminPanel.level2Label
        : t.adminPanel.level3Label;

  const verifiedCount = entities.filter((e) => e.badgeStatus === 'active' && e.isActive !== false).length;
  const openModerationCount = moderationReports.filter(
    (r) => r.status === 'open' || r.status === 'under_review'
  ).length;

  const generateInitialPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let pass = 'Nhimy-';
    for (let i = 0; i < 6; i += 1) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setEntPassword(pass);
  };

  const copyText = async (text: string, fieldKey: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldKey);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Fallback silent
    }
  };

  const handleProvinceChangeInForm = (provId: string) => {
    setEntProvince(provId);
    setEntOtherProvinces((prev) => prev.filter((id) => id !== provId));
    const prov = ANGOLA_PROVINCES.find((p) => p.id === provId);
    if (prov) {
      setEntMunicipality(prov.capital);
      setEntLat(prov.centerCoordinates.latitude);
      setEntLng(prov.centerCoordinates.longitude);
    }
  };

  const handleMarkHereOnSite = () => {
    if (!('geolocation' in navigator)) {
      showErr('GPS_UNSUPPORTED');
      return;
    }
    setEntGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setEntLat(Number(pos.coords.latitude.toFixed(6)));
        setEntLng(Number(pos.coords.longitude.toFixed(6)));
        setEntHasValidGps(true);
        setEntGeoLoading(false);
        showToast(`${t.ext.adminPanel.gpsCapturedToastPrefix}${Math.round(pos.coords.accuracy)} m).`);
      },
      () => {
        setEntGeoLoading(false);
        showErr('GPS_ENTITY_FETCH_FAIL');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleGeocodeAdminForm = async () => {
    const prov = ANGOLA_PROVINCES.find((p) => p.id === entProvince);
    const queryStr = [entReference, entMunicipality, prov?.name, 'Angola']
      .filter(Boolean)
      .join(', ');
    if (!queryStr) return;
    setEntGeoLoading(true);
    try {
      const res = await geocodeAddressInAngola(queryStr);
      setEntLat(Number(res.latitude.toFixed(6)));
      setEntLng(Number(res.longitude.toFixed(6)));
      setEntHasValidGps(true);
      showToast(`${t.ext.adminPanel.addressConvertedToastPrefix}${res.formattedAddress}`);
    } catch (err) {
      showErr(err);
    } finally {
      setEntGeoLoading(false);
    }
  };

  const autoAlerts = useMemo(
    () => computeAdminAutoAlerts(entities, moderationReports),
    [entities, moderationReports]
  );

  const expiredReconcileCandidates = useMemo(
    () => computeExpiredDocumentsReconciliationPreview(entities),
    [entities]
  );

  const jumpToEntityById = (entityId: string) => {
    setActiveTab('entities');
    setFilterProv('');
    setFilterCat('');
    setSearchTerm('');
    setFocusedEntityId(entityId);
    window.setTimeout(() => {
      document
        .getElementById(`admin-entity-card-${entityId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    window.setTimeout(() => setFocusedEntityId(null), 4000);
  };

  const jumpToReportById = (reportId: string) => {
    setActiveTab('moderation');
    setFocusedReportId(reportId);
    window.setTimeout(() => {
      document
        .getElementById(`admin-report-card-${reportId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    window.setTimeout(() => setFocusedReportId(null), 4000);
  };

  const executeCreateEntity = async (duplicateOverrideIds?: string[]) => {
    setCreatingEntity(true);
    try {
      const prov = ANGOLA_PROVINCES.find((p) => p.id === entProvince);
      const valid = entHasValidGps && isValidAngolaCoordinates(entLat, entLng);
      const basePayload = {
        name: entName,
        category: entCategory,
        healthSubcategory: entCategory === 'saude' ? entHealthSubcategory : undefined,
        transportServiceType:
          entCategory === 'transportes_experiencias' ? entTransportServiceType : undefined,
        primaryProvinceId: entProvince,
        otherProvinces: entOtherProvinces.filter((id) => id !== entProvince),
        municipality: entMunicipality || prov?.capital || '',
        referencePoint: entReference,
        latitude: valid ? entLat : 0,
        longitude: valid ? entLng : 0,
        gpsMethod: entGpsMethod,
        hasValidGps: valid,
        entrancePhotoUrl: entPhotoUrl,
        basePriceAoa: Number(entPriceAoa) || 0,
        contactPhone: entContactPhone.trim().slice(0, 40),
        badgeStatus: entBadgeStatus,
        badgeActiveUntil: entBadgeStatus === 'active' ? entBadgeUntil : '',
        entityEmail: entEmail.trim().toLowerCase(),
        duplicateOverrideIds,
      };

      if (createAccessMode === 'invite') {
        const inviteHandoff = await createEntityWithInvite({
          ...basePayload,
          ttlHours: 72,
        });
        setCreatedInviteHandoff(inviteHandoff);
        setCreatedHandoff(null);

        // Only mark the application approved AFTER the invite is created
        if (pendingApplication && adminMember) {
          try {
            await markEntityApplicationApproved({
              application: pendingApplication,
              linkedEntityId: inviteHandoff.entityId,
              adminUid: adminMember.uid,
              adminEmail: adminMember.email,
              adminName: adminMember.displayName || adminMember.email,
              adminLevel: adminMember.level,
            });
            setApplicationsRefreshSignal((v) => v + 1);
          } catch (appErr) {
            showErr(appErr);
          } finally {
            setPendingApplication(null);
          }
        }
      } else {
        const handoff = await createEntityByAdmin({
          ...basePayload,
          initialPassword: entPassword.trim(),
        });
        setCreatedHandoff(handoff);
        setCreatedInviteHandoff(null);
      }

      setDuplicateReviewModal(null);
      setEntName('');
      setEntHealthSubcategory('hospital_clinica');
      setEntTransportServiceType('transporte_experiencia');
      setEntReference('');
      setEntPhotoUrl('');
      setEntContactPhone('');
      setEntEmail('');
      setEntPassword('');
      setEntOtherProvinces([]);
      showToast(
        createAccessMode === 'invite'
          ? language === 'en'
            ? 'Entity created and 72h single-use invite link generated.'
            : language === 'fr'
              ? 'Entité créée et lien d’invitation 72h à usage unique généré.'
              : 'Entidade criada e convite de uso único (72h) gerado.'
          : t.adminPanel.entityCreatedMsg
      );
    } catch (err) {
      showErr(err);
    } finally {
      setCreatingEntity(false);
    }
  };

  const handleCreateEntity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLevel1Or2 || !entName.trim() || creatingEntity) return;
    if (!entEmail.trim()) {
      showErr('ADMIN_CREATE_ENTITY_EMAIL_REQUIRED');
      return;
    }
    if (createAccessMode === 'password' && entPassword.trim().length < 6) {
      showErr('ADMIN_ENTITY_CREDENTIALS_REQUIRED');
      return;
    }
    const matches = findDeterministicDuplicates(
      {
        name: entName,
        primaryProvinceId: entProvince,
        category: entCategory,
        contactPhone: entContactPhone,
        entityEmail: entEmail,
      },
      entities
    );
    if (matches.length > 0) {
      setDuplicateReviewModal({
        mode: 'create',
        candidateName: entName.trim(),
        matches,
      });
      return;
    }
    await executeCreateEntity();
  };

  const executeUpdateEntity = async (duplicateOverrideIds?: string[]) => {
    if (!editingEntity || !editForm || savingEdit) return;
    setSavingEdit(true);
    try {
      await updateEntityByAdmin(editingEntity.id, {
        ...editForm,
        duplicateOverrideIds,
      });
      setDuplicateReviewModal(null);
      setEditingEntity(null);
      setEditForm(null);
      showToast(t.ext.adminPanel.entityUpdatedToast);
    } catch (err) {
      showErr(err);
    } finally {
      setSavingEdit(false);
    }
  };

  const handlePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwFeedback(null);
    try {
      await changeOwnPassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setPwFeedback({ ok: true, msg: t.adminPanel.passwordUpdatedMsg });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setPwFeedback({
        ok: false,
        msg: msg.includes('NO_EMAIL_USER')
          ? t.adminPanel.googleNoPasswordNotice
          : translateError(err),
      });
    }
  };

  // Export functions (strictly live DB records)
  const exportEntitiesCsv = () => {
    const header = [
      'id',
      'name',
      'category',
      'primaryProvinceId',
      'municipality',
      'referencePoint',
      'latitude',
      'longitude',
      'gpsMethod',
      'badgeStatus',
      'badgeActiveUntil',
      'isActive',
      'verificationStage',
    ].join(',');
    const rows = entities.map((e) =>
      [
        e.id,
        e.name,
        e.category,
        e.primaryProvinceId,
        e.municipality,
        e.referencePoint,
        e.latitude,
        e.longitude,
        e.gpsMethod || 'presencial',
        e.badgeStatus,
        e.badgeActiveUntil,
        e.isActive !== false ? 'true' : 'false',
        e.verificationStage || 'pending_visit',
      ]
        .map(csvEscape)
        .join(',')
    );
    downloadFile(
      `nhimy-entidades-${new Date().toISOString().split('T')[0]}.csv`,
      [header, ...rows].join('\n'),
      'text/csv;charset=utf-8;'
    );
  };

  const exportEntitiesJson = () => {
    downloadFile(
      `nhimy-entidades-${new Date().toISOString().split('T')[0]}.json`,
      JSON.stringify(entities, null, 2),
      'application/json;charset=utf-8;'
    );
  };

  const exportVerificationsCsv = () => {
    const header = [
      'id',
      'name',
      'primaryProvinceId',
      'verificationStage',
      'verificationNote',
      'badgeStatus',
      'badgeActiveUntil',
      'badgeProposal',
      'badgeProposalReason',
    ].join(',');
    const rows = verificationItems.map((e) =>
      [
        e.id,
        e.name,
        e.primaryProvinceId,
        e.verificationStage || 'pending_visit',
        e.verificationNote || '',
        e.badgeStatus,
        e.badgeActiveUntil,
        e.badgeProposal || 'none',
        e.badgeProposalReason || '',
      ]
        .map(csvEscape)
        .join(',')
    );
    downloadFile(
      `nhimy-verificacoes-${new Date().toISOString().split('T')[0]}.csv`,
      [header, ...rows].join('\n'),
      'text/csv;charset=utf-8;'
    );
  };

  const exportModerationCsv = () => {
    const header = [
      'id',
      'targetEntityId',
      'targetEntityName',
      'sourceType',
      'reporterLabel',
      'reason',
      'status',
      'operationalNote',
      'resolutionNote',
    ].join(',');
    const rows = moderationReports.map((r) =>
      [
        r.id,
        r.targetEntityId,
        r.targetEntityName,
        r.sourceType,
        r.reporterLabel,
        r.reason,
        r.status,
        r.operationalNote || '',
        r.resolutionNote || '',
      ]
        .map(csvEscape)
        .join(',')
    );
    downloadFile(
      `nhimy-ocorrencias-${new Date().toISOString().split('T')[0]}.csv`,
      [header, ...rows].join('\n'),
      'text/csv;charset=utf-8;'
    );
  };

  const exportAuditCsv = () => {
    if (!isLevel1) return;
    const header = [
      'id',
      'actorEmail',
      'actorName',
      'actorLevel',
      'actionType',
      'targetType',
      'targetId',
      'summary',
      'createdAt',
    ].join(',');
    const rows = auditLogs.map((l) =>
      [
        l.id,
        l.actorEmail,
        l.actorName,
        l.actorLevel,
        l.actionType,
        l.targetType,
        l.targetId,
        l.summary,
        formatTimestamp(l.createdAt, numberLocale),
      ]
        .map(csvEscape)
        .join(',')
    );
    downloadFile(
      `nhimy-auditoria-nivel1-${new Date().toISOString().split('T')[0]}.csv`,
      [header, ...rows].join('\n'),
      'text/csv;charset=utf-8;'
    );
  };

  // STRICTLY 5 SIDEBAR NAVIGATION ELEMENTS
  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'overview', label: t.adminPanel.tabOverview, icon: LayoutDashboard },
    { id: 'entities', label: t.adminPanel.tabEntities, icon: Building2 },
    { id: 'verifications', label: t.adminPanel.tabVerifications, icon: CheckCircle2 },
    { id: 'moderation', label: t.adminPanel.tabModeration, icon: MessageSquareWarning },
    { id: 'reports', label: t.adminPanel.tabReports, icon: FileSpreadsheet },
  ];

  const renderEntityBadgeMeta = (ent: EntityProfileDoc) => {
    if (ent.badgeStatus === 'active') {
      return (
        <span className="text-emerald-700 font-bold tabular-nums">
          {t.adminPanel.badgeActive} · {t.entityPanel.badgeActiveUntilPrefix}{' '}
          {ent.badgeActiveUntil || '—'}
        </span>
      );
    }
    if (ent.badgeStatus === 'pending') {
      return <span className="text-amber-700 font-bold">{t.adminPanel.badgePending}</span>;
    }
    return <span className="text-red-700 font-bold">{t.adminPanel.badgeExpired}</span>;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-20 pb-16">
      {/* Top Admin Header */}
      <div className="bg-gradient-to-b from-[#0B2545] to-[#0E2E54] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t.adminPanel.panelBadge}</span>
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-[-0.02em] text-white mt-0.5">
              {t.adminPanel.panelTitle}
            </h1>
            <p className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span>{adminMember.displayName}</span>
              <span className="text-white/30" aria-hidden="true">·</span>
              <span className="font-mono text-[11px] text-slate-300/90">{adminMember.email}</span>
              <span className="text-white/30" aria-hidden="true">·</span>
              <span className="text-orange-300 font-bold">{levelDisplayLabel}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="px-3 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              aria-label={t.ext.adminPanel.cmdTriggerBtn}
            >
              <Search className="w-3.5 h-3.5 text-orange-300 shrink-0" />
              <span>{t.ext.adminPanel.cmdTriggerBtn}</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-black/25 text-[10px] font-mono text-slate-200 border border-white/15">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('overview');
                window.setTimeout(() => {
                  document
                    .getElementById('admin-auto-alerts-section')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 80);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border transition-colors ${
                autoAlerts.some((a) => a.severity === 'critical')
                  ? 'bg-rose-600 hover:bg-rose-700 border-rose-400/50 text-white'
                  : autoAlerts.length > 0
                    ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/40 text-amber-200'
                    : 'bg-white/[0.08] hover:bg-white/[0.15] border-white/15 text-slate-200'
              }`}
              title="Ver alertas automáticos em tempo real"
            >
              <BellRing className="w-3.5 h-3.5 shrink-0" />
              <span className="font-mono tabular-nums">Alertas ({autoAlerts.length})</span>
            </button>

            <button
              onClick={() => {
                setShowPasswordModal(!showPasswordModal);
                setPwFeedback(null);
              }}
              className="px-3 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
              <span>{t.adminPanel.changePasswordBtn}</span>
            </button>

            <button
              onClick={logout}
              className="px-3 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{t.adminPanel.logoutBtn}</span>
            </button>

            <button
              onClick={onBackToHome}
              className="px-3.5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors shadow-sm"
            >
              {t.nav.backToHome}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-4">
        {/* Own Password Drawer inside Header flow (keeps sidebar strictly at 5 elements) */}
        {showPasswordModal && (
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0B2545] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#EA580C]" />
                <span>{t.adminPanel.changePasswordTitle}</span>
              </h2>
              <button
                onClick={() => setShowPasswordModal(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>
            {pwFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold border ${
                  pwFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {pwFeedback.msg}
              </div>
            )}
            <form
              onSubmit={handlePasswordChangeSubmit}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end text-xs"
            >
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.adminPanel.currentPasswordLabel}
                </label>
                <input
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.adminPanel.newPasswordLabel}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <button
                type="submit"
                className="py-2.5 px-4 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer"
              >
                {t.adminPanel.updatePasswordBtn}
              </button>
            </form>
          </div>
        )}

        {toastMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
            {toastMsg}
          </div>
        )}

        {errorBanner && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-800">
            {errorBanner}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Strictly 5 Sidebar Elements */}
          <aside className="lg:col-span-3 bg-white rounded-2xl p-3 border border-slate-200 shadow-sm space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#0B2545] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-[#EA580C]' : 'text-slate-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Main Admin Workspace */}
          <div className="lg:col-span-9 space-y-6">
            {/* 1. VISÃO GERAL */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                          {t.adminPanel.liveDbBadge}
                        </span>
                        {kpiLastRefreshedAtMs !== null && (
                          <span className="text-[10px] font-medium text-slate-500 tabular-nums">
                            ·{' '}
                            {language === 'en'
                              ? 'Updated'
                              : language === 'fr'
                                ? 'Mis à jour'
                                : 'Atualizado'}{' '}
                            {new Date(kpiLastRefreshedAtMs).toLocaleTimeString(numberLocale, {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                      <h2 className="text-lg font-extrabold text-[#0B2545] mt-0.5">
                        {t.adminPanel.overviewTitle}
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          document
                            .getElementById('admin-partners-section')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Handshake className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>{t.ext.partnersAdmin.sectionTitle}</span>
                      </button>
                      <button
                        onClick={() => {
                          setKpiLastRefreshedAtMs(Date.now());
                          void refreshLiveCounts();
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-[#0B2545] hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{t.ext.adminPanel.refreshBtn}</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Real DB KPIs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        {t.adminPanel.kpiVerifiedEntities}
                      </span>
                      <span className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1 block">
                        {verifiedCount}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-1.5 block truncate">
                        {language === 'en' ? 'Source' : 'Fonte'}: /entities (badge ativo)
                      </span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        {t.adminPanel.kpiTotalEntities}
                      </span>
                      <span className="text-2xl font-extrabold text-[#0B2545] tabular-nums mt-1 block">
                        {entities.length}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-1.5 block truncate">
                        {language === 'en' ? 'Source' : 'Fonte'}: /entities
                      </span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        {t.adminPanel.kpiPendingVerifications}
                      </span>
                      <span className="text-2xl font-extrabold text-[#EA580C] tabular-nums mt-1 block">
                        {verificationItems.length}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-1.5 block truncate">
                        {language === 'en' ? 'Source' : 'Fonte'}: /entities (pendentes)
                      </span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        {t.adminPanel.kpiRegisteredTourists}
                      </span>
                      <span className="text-2xl font-extrabold text-[#0B2545] tabular-nums mt-1 block">
                        {touristsCount}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 tabular-nums mt-0.5 block">
                        {totalTouristVisits} {t.ext.adminPanel.totalTouristVisitsSuffix}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-1 block truncate">
                        {language === 'en' ? 'Source' : 'Fonte'}: /tourists
                      </span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        {t.adminPanel.kpiOpenModeration}
                      </span>
                      <span className="text-2xl font-extrabold text-amber-700 tabular-nums mt-1 block">
                        {openModerationCount}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-1.5 block truncate">
                        {language === 'en' ? 'Source' : 'Fonte'}: /moderationReports
                      </span>
                    </div>
                  </div>

                  {/* Fase 3 - Bloco 1: Painel Executivo Mensal (statsMonthly) */}
                  <AdminExecutiveSummaryCard
                    language={language}
                    isLevel1Or2={isLevel1Or2}
                    selectedPeriod={selectedStatsPeriod}
                    availablePeriods={availableStatsPeriods}
                    onSelectPeriod={(pk) => setSelectedStatsPeriod(pk)}
                    currentStats={currentStatsMonthly}
                    previousStats={previousStatsMonthly}
                    loading={statsMonthlyLoading}
                    onRefresh={() => setStatsMonthlyReloadNonce((n) => n + 1)}
                    onJumpToStatsMonthly={jumpToStatsMonthly}
                  />

                  {/* Fase 3 - Bloco 2: Nacionalidade (limiar >= 3) e Categoria */}
                  <AdminNationalityCategoryPanel
                    language={language}
                    isLevel1Or2={isLevel1Or2}
                    selectedPeriod={selectedStatsPeriod}
                    statsMonthly={currentStatsMonthly}
                    loading={statsMonthlyLoading}
                    onJumpToStatsMonthly={jumpToStatsMonthly}
                  />

                  {/* Category Breakdown */}
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                      {t.adminPanel.categoryBreakdownTitle}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      {categories.map((cat) => {
                        const count = entities.filter((e) => e.category === cat.slug).length;
                        return (
                          <div
                            key={cat.slug}
                            className="p-3 rounded-xl border border-slate-200 bg-white text-xs"
                          >
                            <span className="font-bold text-[#0B2545] block truncate">
                              {cat.label}
                            </span>
                            <span className="text-lg font-extrabold text-[#EA580C] tabular-nums mt-1 block">
                              {count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live SOS Alerts Dispatch Feed */}
                  <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/70 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-800 flex items-center gap-1.5">
                        <Siren className="w-4 h-4 text-rose-600" />
                        <span>
                          {t.ext.adminPanel.sosFeedTitle} ({sosAlerts.length})
                        </span>
                      </h3>
                      <span className="text-[11px] font-semibold text-rose-700">
                        {sosAlerts.filter((a) => a.status === 'open').length}{' '}
                        {t.ext.adminPanel.sosOpenSuffix}
                      </span>
                    </div>

                    {sosAlerts.length === 0 ? (
                      <p className="text-xs text-rose-900/75">{t.ext.adminPanel.sosEmptyDetail}</p>
                    ) : (
                      <div className="space-y-2.5 max-h-72 overflow-y-auto">
                        {sosAlerts.map((alert) => {
                          const statusLabel =
                            alert.status === 'resolved'
                              ? t.ext.touristArea.sosStatusResolved
                              : alert.status === 'acknowledged'
                                ? t.ext.touristArea.sosStatusAcknowledged
                                : t.ext.touristArea.sosStatusOpen;
                          return (
                            <div
                              key={alert.id}
                              className="p-3.5 rounded-xl bg-white border border-rose-200 text-xs space-y-2 min-w-0"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0 break-words flex flex-wrap items-center gap-2">
                                  <strong className="text-[#0B2545]">{alert.senderName}</strong>
                                  {alert.requestType === 'care_request' && (
                                    <span className="px-2 py-0.5 rounded bg-[#EA580C] text-white text-[10px] font-extrabold uppercase">
                                      {t.ext.adminPanel.careRequestBadge}
                                    </span>
                                  )}
                                  <span className="text-slate-500">
                                    {alert.zoneLabel} · {t.ext.adminPanel.sosTargetPrefix}{' '}
                                    {alert.targetEntityName || t.common.defaultEntityName}
                                  </span>
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] shrink-0 ${
                                    alert.status === 'resolved'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : alert.status === 'acknowledged'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-rose-600 text-white'
                                  }`}
                                >
                                  {statusLabel}
                                </span>
                              </div>
                              <div className="font-mono text-[11px] text-slate-600 tabular-nums break-words flex flex-wrap items-center gap-2">
                                <span>
                                  GPS ({alert.locationSource}): {alert.latitude.toFixed(5)},{' '}
                                  {alert.longitude.toFixed(5)}
                                </span>
                                <a
                                  href={`https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-sans inline-flex items-center gap-1 text-blue-700 hover:underline font-bold"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>{t.ext.entityPanel.openInMapsBtn}</span>
                                </a>
                                {alert.note && (
                                  <span className="font-sans">
                                    · {t.ext.adminPanel.sosNotePrefix}{' '}
                                    &ldquo;
                                    <AutoTranslatedText text={alert.note} />
                                    &rdquo;
                                  </span>
                                )}
                              </div>
                              {alert.status !== 'resolved' && (
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <input
                                    type="text"
                                    value={sosNoteDrafts[alert.id] ?? alert.responderNote ?? ''}
                                    onChange={(e) =>
                                      setSosNoteDrafts({
                                        ...sosNoteDrafts,
                                        [alert.id]: e.target.value,
                                      })
                                    }
                                    placeholder={t.ext.adminPanel.sosNotePlaceholder}
                                    className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50"
                                  />
                                  {alert.status === 'open' && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        try {
                                          await updateSosAlertStatus(
                                            alert.id,
                                            'acknowledged' as SosAlertStatus,
                                            sosNoteDrafts[alert.id] ||
                                              t.ext.adminPanel.sosAcknowledgedNoteDefault
                                          );
                                          showToast(t.ext.adminPanel.sosAcknowledgedToast);
                                        } catch (err) {
                                          showErr(err);
                                        }
                                      }}
                                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                                    >
                                      {t.ext.adminPanel.sosAckBtn}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await updateSosAlertStatus(
                                          alert.id,
                                          'resolved' as SosAlertStatus,
                                          sosNoteDrafts[alert.id] ||
                                            t.ext.adminPanel.sosResolvedNoteDefault
                                        );
                                        showToast(t.ext.adminPanel.sosResolvedToast);
                                      } catch (err) {
                                        showErr(err);
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
                                  >
                                    {t.ext.adminPanel.sosResolveBtn}
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <LoadMoreBar
                      loadedCount={sosAlerts.length}
                      hasMore={sosHasMore}
                      loading={sosLoadingMore}
                      onLoadMore={() => void loadMoreSosAlerts()}
                      itemLabel="alertas SOS"
                    />
                  </div>

                  {/* Phase B Item 12: Real-Time Automatic Alerts */}
                  <AdminAutoAlertsCard
                    alerts={autoAlerts}
                    onJumpToEntity={jumpToEntityById}
                    onJumpToReport={jumpToReportById}
                    expiredReconcilePendingCount={isLevel1Or2 ? expiredReconcileCandidates.length : 0}
                    onOpenExpiredReconciliationPreview={
                      isLevel1Or2 ? () => setExpiredPreviewModalOpen(true) : undefined
                    }
                  />

                  {/* Real Temporal Evolution Chart (Firestore Timestamps, Week/Month) */}
                  <AdminEvolutionChart
                    entities={entities}
                    tourists={touristsList}
                    auditLogs={auditLogs}
                    isLevel1={isLevel1}
                  />

                  {/* Phase B Item 11: Real Province Activity Heatmap (21 Provinces, Reuses NhimyGoogleMap) */}
                  <AdminProvinceHeatmap
                    entities={entities}
                    sosAlerts={sosAlerts}
                    moderationReports={moderationReports}
                    searchCountsByProvince={searchCountsByProvince}
                    searchDataLoaded={searchDataLoaded}
                    isLevel1Or2={isLevel1Or2}
                    selectedPeriod={selectedStatsPeriod}
                    availablePeriods={availableStatsPeriods}
                    onSelectPeriod={(pk) => setSelectedStatsPeriod(pk)}
                    statsMonthly={currentStatsMonthly}
                    statsMonthlyLoading={statsMonthlyLoading}
                    onJumpToStatsMonthly={jumpToStatsMonthly}
                    onFilterEntitiesByProvince={(provId) => {
                      setActiveTab('entities');
                      setFilterProv(provId);
                      setSearchTerm('');
                      setFilterCat('');
                    }}
                  />
                </div>

                {/* MULTI-GROUP OFFICIAL PARTNERS MANAGEMENT (NHIMY TEAM ONLY) */}
                <div id="admin-partners-section">
                  <PartnersManagerSection onToast={showToast} onError={showErr} />
                </div>

                {/* LEVEL 1 CONFIDENTIAL SECTION vs LEVEL 2/3 RESTRICTION */}
                {isLevel1 ? (
                  <div
                    id="admin-level1-section"
                    className="bg-white rounded-2xl p-6 border-2 border-[#0B2545] shadow-sm space-y-6"
                  >
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C] flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        <span>{t.adminPanel.level1Label}</span>
                      </span>
                      <h2 className="text-lg font-extrabold text-[#0B2545] mt-1">
                        {t.adminPanel.level1ConfidentialTitle}
                      </h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {t.adminPanel.level1ConfidentialSubtitle}
                      </p>
                    </div>

                    {/* Invite Team Member (Automatic Email Dispatch + Real Delivery Tracking) */}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!inviteEmail.trim() || sendingInvite) return;
                        setSendingInvite(true);
                        try {
                          const res = await inviteTeamMember(inviteEmail, inviteName, inviteLevel);
                          setInviteEmail('');
                          setInviteName('');
                          if (res.emailDeliveryStatus === 'sent') {
                            showToast(t.ext.adminPanel.inviteSavedEmailSentToast);
                          } else {
                            setToastMsg(null);
                            setErrorBanner(
                              res.missingConfig
                                ? t.ext.adminPanel.smtpNotConfiguredWarning
                                : `${t.ext.adminPanel.inviteSavedEmailFailedWarning} ${res.emailDeliveryError || t.errors.inviteEmailSendFailed}`
                            );
                          }
                        } catch (err) {
                          showErr(err);
                        } finally {
                          setSendingInvite(false);
                        }
                      }}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
                    >
                      <h3 className="font-extrabold text-[#0B2545] flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#EA580C]" />
                        <span>{t.adminPanel.inviteMemberTitle}</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            {t.adminPanel.inviteEmailLabel}
                          </label>
                          <input
                            type="email"
                            required
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                            placeholder={t.ext.adminPanel.inviteEmailPlaceholder}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            {t.adminPanel.inviteNameLabel}
                          </label>
                          <input
                            type="text"
                            required
                            value={inviteName}
                            onChange={(e) => setInviteName(e.target.value)}
                            placeholder={t.ext.adminPanel.teamNamePlaceholder}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            {t.adminPanel.inviteLevelLabel}
                          </label>
                          <select
                            value={inviteLevel}
                            onChange={(e) => setInviteLevel(Number(e.target.value) as AdminLevel)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                          >
                            <option value={1}>{t.adminPanel.level1Label}</option>
                            <option value={2}>{t.adminPanel.level2Label}</option>
                            <option value={3}>{t.adminPanel.level3Label}</option>
                          </select>
                        </div>
                        <button
                          type="submit"
                          disabled={sendingInvite}
                          className="py-2.5 px-4 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span>
                            {sendingInvite
                              ? t.ext.adminPanel.emailStatusPending
                              : t.adminPanel.sendInviteBtn}
                          </span>
                        </button>
                      </div>
                    </form>

                    {/* Team Members + 1-Click Block + 2FA Status */}
                    <div className="space-y-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        {t.adminPanel.teamListTitle} ({teamMembers.length})
                      </h3>
                      <div className="space-y-2.5">
                        {teamMembers.map((member) => {
                          const isSelf = member.uid === adminMember.uid;
                          return (
                            <div
                              key={member.uid}
                              className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                                member.isBlocked
                                  ? 'bg-red-50/70 border-red-200'
                                  : 'bg-white border-slate-200'
                              }`}
                            >
                              <div>
                                <div className="font-extrabold text-[#0B2545] flex flex-wrap items-center gap-2">
                                  <span>{member.displayName}</span>
                                  <span className="text-slate-400">·</span>
                                  <span
                                    className={
                                      member.isBlocked ? 'text-red-700' : 'text-emerald-700'
                                    }
                                  >
                                    {member.isBlocked
                                      ? t.adminPanel.blockedStatus
                                      : t.adminPanel.activeStatus}
                                  </span>
                                </div>
                                <div className="text-slate-500 mt-0.5 tabular-nums">
                                  {member.email} · {t.ext.adminPanel.levelWord} {member.level} ·{' '}
                                  {t.ext.adminPanel.lastLoginPrefix}{' '}
                                  {formatTimestamp(member.lastLoginAt, numberLocale)}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <select
                                  disabled={isSelf}
                                  value={member.level}
                                  onChange={async (e) => {
                                    try {
                                      await updateTeamMemberLevel(
                                        member.uid,
                                        Number(e.target.value) as AdminLevel
                                      );
                                      showToast(t.ext.adminPanel.levelUpdatedToast);
                                    } catch (err) {
                                      showErr(err);
                                    }
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-60"
                                >
                                  <option value={1}>{t.ext.adminPanel.levelWord} 1</option>
                                  <option value={2}>{t.ext.adminPanel.levelWord} 2</option>
                                  <option value={3}>{t.ext.adminPanel.levelWord} 3</option>
                                </select>

                                {!isSelf && (
                                  <button
                                    onClick={async () => {
                                      try {
                                        await toggleBlockTeamMember(member.uid, !member.isBlocked);
                                        showToast(
                                          !member.isBlocked
                                            ? t.ext.adminPanel.blockedToast
                                            : t.ext.adminPanel.unblockedToast
                                        );
                                      } catch (err) {
                                        showErr(err);
                                      }
                                    }}
                                    className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer ${
                                      member.isBlocked
                                        ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                                        : 'bg-red-600 hover:bg-red-700 text-white'
                                    }`}
                                  >
                                    {member.isBlocked ? (
                                      <>
                                        <UserCheck className="w-3.5 h-3.5" />
                                        <span>{t.adminPanel.unblockBtn}</span>
                                      </>
                                    ) : (
                                      <>
                                        <UserX className="w-3.5 h-3.5" />
                                        <span>{t.adminPanel.blockOneClickBtn}</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Issued Invites + Real Email Delivery Status & Resend */}
                    {teamInvites.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                          {t.adminPanel.pendingInvitesTitle} ({teamInvites.length})
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {teamInvites.map((inv) => {
                            const status = inv.emailDeliveryStatus || 'pending';
                            const isFailed = status === 'failed';
                            const isSent = status === 'sent';
                            const isResending = resendingInviteKey === inv.id;

                            return (
                              <div
                                key={inv.id}
                                className={`p-3.5 rounded-xl border space-y-2 text-xs ${
                                  isFailed
                                    ? 'bg-red-50/70 border-red-200'
                                    : isSent
                                      ? 'bg-slate-50 border-slate-200'
                                      : 'bg-amber-50/60 border-amber-200'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <strong className="text-[#0B2545] block truncate">
                                      {inv.displayName}
                                    </strong>
                                    <span className="text-slate-600 block truncate">
                                      {inv.email} · {t.ext.adminPanel.levelWord} {inv.level}
                                    </span>
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded font-bold text-[10px] shrink-0 ${
                                      isSent
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : isFailed
                                          ? 'bg-red-100 text-red-800'
                                          : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {isSent
                                      ? t.ext.adminPanel.emailStatusSent
                                      : isFailed
                                        ? t.ext.adminPanel.emailStatusFailed
                                        : t.ext.adminPanel.emailStatusPending}
                                  </span>
                                </div>

                                {isFailed && inv.emailDeliveryError && (
                                  <p className="text-[11px] font-semibold text-red-700 break-words bg-white/80 p-2 rounded-lg border border-red-200">
                                    {inv.emailDeliveryError.startsWith('SMTP_NOT_CONFIGURED')
                                      ? t.ext.adminPanel.smtpNotConfiguredWarning
                                      : inv.emailDeliveryError}
                                  </p>
                                )}

                                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                                  {(isFailed || !isSent) && (
                                    <button
                                      type="button"
                                      disabled={isResending}
                                      onClick={async () => {
                                        setResendingInviteKey(inv.id);
                                        try {
                                          const res = await resendInviteEmail(inv.id);
                                          if (res.emailDeliveryStatus === 'sent') {
                                            showToast(t.ext.adminPanel.emailResentToast);
                                          } else {
                                            setToastMsg(null);
                                            setErrorBanner(
                                              res.missingConfig
                                                ? t.ext.adminPanel.smtpNotConfiguredWarning
                                                : `${t.ext.adminPanel.inviteSavedEmailFailedWarning} ${res.emailDeliveryError || t.errors.inviteEmailSendFailed}`
                                            );
                                          }
                                        } catch (err) {
                                          showErr(err);
                                        } finally {
                                          setResendingInviteKey(null);
                                        }
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                                    >
                                      <Send className="w-3 h-3 text-[#EA580C]" />
                                      <span>
                                        {isResending
                                          ? t.ext.adminPanel.resendingEmailBtn
                                          : t.ext.adminPanel.resendInviteEmailBtn}
                                      </span>
                                    </button>
                                  )}
                                  <button
                                    onClick={async () => {
                                      try {
                                        await revokeInvite(inv.id);
                                        showToast(t.ext.adminPanel.inviteRevokedToast);
                                      } catch (err) {
                                        showErr(err);
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-white border border-red-200 text-red-700 font-bold hover:bg-red-50 flex items-center gap-1 shrink-0 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>{t.adminPanel.revokeInviteBtn}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Immutable Activity Audit Log */}
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        {t.adminPanel.auditLogTitle} ({auditLogs.length})
                      </h3>
                      {auditLogs.length === 0 ? (
                        <p className="text-xs text-slate-500 p-4 rounded-xl border border-dashed border-slate-200">
                          {t.adminPanel.auditLogEmpty}
                        </p>
                      ) : (
                        <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                          {auditLogs.map((log) => (
                            <div
                              key={log.id}
                              className="p-3 flex flex-wrap items-center justify-between gap-2 bg-white"
                            >
                              <div className="min-w-0 break-words">
                                <span className="font-extrabold text-[#0B2545]">
                                  {log.actorName}
                                </span>{' '}
                                <span className="text-slate-500">
                                  ({t.ext.adminPanel.levelWord} {log.actorLevel} · {log.actorEmail})
                                </span>
                                <p className="text-slate-700 mt-0.5 break-words">
                                  <AutoTranslatedText text={log.summary} />
                                </p>
                              </div>
                              <div className="text-right tabular-nums text-[11px] text-slate-500 shrink-0">
                                <span className="font-bold text-[#0B2545] block">
                                  {log.actionType}
                                </span>
                                <span>{formatTimestamp(log.createdAt, numberLocale)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      <LoadMoreBar
                        loadedCount={auditLogs.length}
                        totalCount={auditLogsTotalCount}
                        hasMore={auditLogsHasMore}
                        loading={auditLogsLoadingMore}
                        onLoadMore={() => void loadMoreAuditLogs()}
                        itemLabel="registos de auditoria"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600 flex items-center gap-2.5">
                    <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>{t.adminPanel.level2And3RestrictedNotice}</span>
                  </div>
                )}
              </div>
            )}

            {/* 2. ENTIDADES */}
            {activeTab === 'entities' && (
              <div className="space-y-6">
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-[#0B2545] font-medium">
                  {t.adminPanel.noContractsNote}
                </div>

                {/* Fase 3 · Bloco 3: Entity Onboarding Applications */}
                <AdminEntityApplicationsSection
                  refreshSignal={applicationsRefreshSignal}
                  onToast={(msg) => showToast(msg)}
                  onError={(msg) => showErr(msg)}
                  onAcceptForInvite={(app) => {
                    setPendingApplication(app);
                    setEntName(app.entityName);
                    setEntCategory(app.category as CategorySlug);
                    setEntProvince(app.provinceId);
                    setEntMunicipality(app.municipality);
                    setEntContactPhone(app.contactPhone);
                    setEntEmail(app.contactEmail);
                    setCreateAccessMode('invite');
                    showToast(
                      language === 'en'
                        ? `Application pre-filled for "${app.entityName}". Review GPS/photo and submit to create invite.`
                        : language === 'fr'
                          ? `Candidature pré-remplie pour « ${app.entityName} ». Vérifiez le GPS/photo puis créez l’invitation.`
                          : `Candidatura pré-preenchida para "${app.entityName}". Confirme GPS/foto e submeta para gerar o convite.`
                    );
                    const el = document.getElementById('admin-create-entity-anchor');
                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                />

                <div id="admin-create-entity-anchor" />

                {pendingApplication && (
                  <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
                    <div>
                      <strong className="block">
                        {language === 'en'
                          ? `Approving application: ${pendingApplication.entityName}`
                          : language === 'fr'
                            ? `Approbation de la candidature : ${pendingApplication.entityName}`
                            : `A aprovar candidatura: ${pendingApplication.entityName}`}
                      </strong>
                      <span className="text-[11px] text-emerald-800">
                        {language === 'en'
                          ? 'It will only be marked as approved once the 72h invite is successfully created below.'
                          : language === 'fr'
                            ? 'Elle sera marquée approuvée uniquement après la création de l’invitation 72h ci-dessous.'
                            : 'Só será marcada como aprovada quando o convite de uso único (72h) for criado abaixo.'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingApplication(null)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-900 font-bold hover:bg-emerald-100 cursor-pointer"
                    >
                      {language === 'en' ? 'Cancel link' : language === 'fr' ? 'Annuler le lien' : 'Cancelar ligação'}
                    </button>
                  </div>
                )}

                {/* Copyable 72h Single-Use Entity Invite Handoff Card */}
                {createdInviteHandoff && (
                  <div className="bg-blue-50 border-2 border-blue-300 rounded-2xl p-5 shadow-sm space-y-4 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-blue-900">
                          <CheckCircle2 className="w-4 h-4 text-blue-700" />
                          <span>
                            {language === 'en'
                              ? 'Entity created & 72h invite link ready'
                              : language === 'fr'
                                ? 'Entité créée & lien d’invitation 72h prêt'
                                : 'Entidade criada & convite de uso único (72h) pronto'}
                          </span>
                        </span>
                        <h3 className="text-base font-extrabold text-[#0B2545] mt-1">
                          {createdInviteHandoff.entityName}
                        </h3>
                        <p className="text-slate-700 mt-0.5">
                          {language === 'en'
                            ? 'Share this single-use link directly with the owner. Email verification is strictly required before account linking.'
                            : language === 'fr'
                              ? 'Partagez ce lien à usage unique avec le propriétaire. La vérification de l’e-mail est obligatoire avant l’association.'
                              : 'Envia este link de uso único ao proprietário. A conta só fica vinculada após confirmação obrigatória do e-mail.'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(createdInviteHandoff.inviteUrl, 'inviteUrl')
                          }
                          className="px-3.5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedField === 'inviteUrl' ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{t.ext.adminPanel.handoffCopiedBadge}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>
                                {language === 'en'
                                  ? 'Copy invite link'
                                  : language === 'fr'
                                    ? 'Copier le lien'
                                    : 'Copiar link de convite'}
                              </span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCreatedInviteHandoff(null)}
                          className="p-2 rounded-xl bg-white border border-blue-200 text-slate-600 hover:text-slate-900 font-bold cursor-pointer"
                          aria-label={t.common.close}
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="p-3 rounded-xl bg-white border border-blue-200 md:col-span-2 min-w-0">
                        <span className="block text-[10px] font-bold uppercase text-slate-500">
                          {language === 'en'
                            ? 'Single-use URL (not stored in plain text)'
                            : language === 'fr'
                              ? 'Lien à usage unique (non stocké en clair)'
                              : 'Link de uso único (não guardado em texto simples)'}
                        </span>
                        <span className="font-mono font-bold text-[#0B2545] block break-all mt-0.5">
                          {createdInviteHandoff.inviteUrl}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-blue-200 min-w-0">
                        <span className="block text-[10px] font-bold uppercase text-slate-500">
                          {t.ext.adminPanel.handoffEmailLabel}
                        </span>
                        <span className="font-mono font-bold text-[#0B2545] block truncate mt-0.5">
                          {createdInviteHandoff.email}
                        </span>
                        <span className="block text-[11px] font-semibold text-blue-700 mt-1">
                          {formatInviteRemainingTime(createdInviteHandoff.expiresAtMs, language)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Copyable Access Handoff Card after Entity Creation */}
                {createdHandoff && (
                  <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-5 shadow-sm space-y-4 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                          <span>{t.ext.adminPanel.handoffTitle}</span>
                        </span>
                        <h3 className="text-base font-extrabold text-[#0B2545] mt-1 flex flex-wrap items-center gap-2">
                          <span>{createdHandoff.entityName}</span>
                          <span className="px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-[11px] font-bold text-[#0B2545]">
                            {categories.find((c) => c.slug === createdHandoff.category)?.label ||
                              createdHandoff.category}
                            {createdHandoff.category === 'saude' && createdHandoff.healthSubcategory
                              ? ` · ${getHealthSubcategoryLabel(
                                  createdHandoff.healthSubcategory,
                                  t.ext.health
                                )}`
                              : ''}
                          </span>
                        </h3>
                        <p className="text-slate-700 mt-0.5">{t.ext.adminPanel.handoffDesc}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(
                              `NHIMY Turismo — ${createdHandoff.entityName}\n${t.ext.adminPanel.handoffLoginUrlLabel}: ${createdHandoff.loginUrl}\n${t.ext.adminPanel.handoffEmailLabel}: ${createdHandoff.email}\n${t.ext.adminPanel.handoffPasswordLabel}: ${createdHandoff.initialPassword}`,
                              'all'
                            )
                          }
                          className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedField === 'all' ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{t.ext.adminPanel.handoffCopiedBadge}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>{t.ext.adminPanel.handoffCopyAllBtn}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCreatedHandoff(null)}
                          className="p-2 rounded-xl bg-white border border-emerald-200 text-slate-600 hover:text-slate-900 font-bold cursor-pointer"
                          aria-label={t.common.close}
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="p-3 rounded-xl bg-white border border-emerald-200 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase text-slate-500">
                            {t.ext.adminPanel.handoffLoginUrlLabel}
                          </span>
                          <span className="font-mono font-bold text-[#0B2545] block truncate">
                            {createdHandoff.loginUrl}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void copyText(createdHandoff.loginUrl, 'url')}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B2545] cursor-pointer shrink-0"
                        >
                          {copiedField === 'url' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="p-3 rounded-xl bg-white border border-emerald-200 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase text-slate-500">
                            {t.ext.adminPanel.handoffEmailLabel}
                          </span>
                          <span className="font-mono font-bold text-[#0B2545] block truncate">
                            {createdHandoff.email}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void copyText(createdHandoff.email, 'email')}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B2545] cursor-pointer shrink-0"
                        >
                          {copiedField === 'email' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="p-3 rounded-xl bg-white border border-emerald-200 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase text-slate-500">
                            {t.ext.adminPanel.handoffPasswordLabel}
                          </span>
                          <span className="font-mono font-bold text-[#EA580C] block truncate">
                            {createdHandoff.initialPassword}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void copyText(createdHandoff.initialPassword, 'pwd')}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B2545] cursor-pointer shrink-0"
                        >
                          {copiedField === 'pwd' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Add Entity Form (Nível 1 & 2 ONLY) */}
                {isLevel1Or2 ? (
                  <form
                    onSubmit={handleCreateEntity}
                    className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5 text-xs"
                  >
                    <h2 className="text-base font-extrabold text-[#0B2545] flex items-center gap-2">
                      <Plus className="w-4 h-4 text-[#EA580C]" />
                      <span>{t.adminPanel.addEntityTitle}</span>
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          {t.adminPanel.entityNameLabel}
                        </label>
                        <input
                          type="text"
                          required
                          value={entName}
                          onChange={(e) => setEntName(e.target.value)}
                          placeholder={t.ext.adminPanel.entityNamePlaceholder}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          {t.adminPanel.categoryLabel}
                        </label>
                        <select
                          value={entCategory}
                          onChange={(e) => setEntCategory(e.target.value as CategorySlug)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        >
                          {categories.map((c) => (
                            <option key={c.slug} value={c.slug}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      {entCategory === 'saude' && (
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            {t.ext.health.subcategoryLabel}
                          </label>
                          <select
                            value={entHealthSubcategory}
                            onChange={(e) =>
                              setEntHealthSubcategory(e.target.value as HealthSubcategory)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                          >
                            {HEALTH_SUBCATEGORIES.map((sub) => (
                              <option key={sub} value={sub}>
                                {getHealthSubcategoryLabel(sub, t.ext.health)}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      {entCategory === 'transportes_experiencias' && (
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            {t.ext.transportFuel.serviceTypeLabel}
                          </label>
                          <select
                            value={entTransportServiceType}
                            onChange={(e) =>
                              setEntTransportServiceType(e.target.value as TransportServiceType)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                          >
                            {TRANSPORT_SERVICE_TYPES.map((st) => (
                              <option key={st} value={st}>
                                {getTransportServiceTypeLabel(st, t.ext.transportFuel)}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          {t.adminPanel.provinceLabel}
                        </label>
                        <select
                          value={entProvince}
                          onChange={(e) => handleProvinceChangeInForm(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        >
                          {ANGOLA_PROVINCES.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          {t.adminPanel.municipalityLabel}
                        </label>
                        <input
                          type="text"
                          required
                          value={entMunicipality}
                          onChange={(e) => setEntMunicipality(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-bold text-slate-700 mb-1">
                          {t.adminPanel.referencePointLabel}
                        </label>
                        <input
                          type="text"
                          required
                          value={entReference}
                          onChange={(e) => setEntReference(e.target.value)}
                          placeholder={t.ext.adminPanel.addressPlaceholder}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          {t.adminPanel.basePriceLabel}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={entPriceAoa}
                          onChange={(e) => setEntPriceAoa(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-bold text-slate-700 mb-1">
                          {t.adminPanel.entrancePhotoLabel}
                        </label>
                        <input
                          type="url"
                          value={entPhotoUrl}
                          onChange={(e) => setEntPhotoUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          {t.ext.adminPanel.contactPhoneLabel}
                        </label>
                        <input
                          type="tel"
                          maxLength={40}
                          value={entContactPhone}
                          onChange={(e) => setEntContactPhone(e.target.value)}
                          placeholder={t.ext.entityPanel.contactPhonePlaceholder}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                        />
                      </div>

                      {/* Optional Secondary Provinces */}
                      <div className="sm:col-span-3 pt-1">
                        <label className="block font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-[#0B2545]" />
                          <span>{t.ext.adminPanel.otherProvincesLabel}</span>
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {ANGOLA_PROVINCES.filter((p) => p.id !== entProvince).map((p) => {
                            const selected = entOtherProvinces.includes(p.id);
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() =>
                                  setEntOtherProvinces((prev) =>
                                    prev.includes(p.id)
                                      ? prev.filter((id) => id !== p.id)
                                      : [...prev, p.id]
                                  )
                                }
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                                  selected
                                    ? 'bg-[#0B2545] text-white border-[#0B2545]'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {p.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Linked Entity Account Mode: 72h Invite (recommended) vs Initial Password (legacy) */}
                    <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-extrabold text-[#0B2545] flex items-center gap-2">
                          <KeyRound className="w-4 h-4 text-[#EA580C]" />
                          <span>{t.ext.adminPanel.entityLoginSectionTitle}</span>
                        </h3>
                        <div className="inline-flex rounded-xl border border-amber-300 bg-white p-0.5 text-[11px] font-bold">
                          <button
                            type="button"
                            onClick={() => setCreateAccessMode('invite')}
                            className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                              createAccessMode === 'invite'
                                ? 'bg-[#0B2545] text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {language === 'en'
                              ? 'Invite link (72h — recommended)'
                              : language === 'fr'
                                ? 'Lien d’invitation (72h — recommandé)'
                                : 'Convite por link (72h — recomendado)'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCreateAccessMode('password')}
                            className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                              createAccessMode === 'password'
                                ? 'bg-[#0B2545] text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {language === 'en'
                              ? 'Initial password (legacy)'
                              : language === 'fr'
                                ? 'Mot de passe initial'
                                : 'Password inicial (modo atual)'}
                          </button>
                        </div>
                      </div>

                      {createAccessMode === 'invite' ? (
                        <div className="space-y-2">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">
                              {t.ext.adminPanel.entityLoginEmailLabel}
                            </label>
                            <div className="relative">
                              <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                              <input
                                type="email"
                                required
                                value={entEmail}
                                onChange={(e) => setEntEmail(e.target.value)}
                                placeholder={t.ext.adminPanel.entityEmailPlaceholder}
                                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white"
                              />
                            </div>
                          </div>
                          <p className="text-[11px] text-amber-950 font-medium">
                            {language === 'en'
                              ? 'Generates a 256-bit single-use link valid for 72h (only the SHA-256 hash is stored in Firestore). The owner must verify their email before linking completes.'
                              : language === 'fr'
                                ? 'Génère un lien à usage unique de 256 bits valide 72h (seul le hash SHA-256 est stocké). Le propriétaire doit confirmer son e-mail avant l’association.'
                                : 'Gera um link de uso único de 256 bits válido por 72h (só o hash SHA-256 fica no Firestore). O proprietário precisa de confirmar o e-mail antes do vínculo concluir.'}
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">
                              {t.ext.adminPanel.entityLoginEmailLabel}
                            </label>
                            <div className="relative">
                              <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                              <input
                                type="email"
                                required
                                value={entEmail}
                                onChange={(e) => setEntEmail(e.target.value)}
                                placeholder={t.ext.adminPanel.entityEmailPlaceholder}
                                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">
                              {t.ext.adminPanel.initialPasswordLabel}
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                required
                                minLength={6}
                                value={entPassword}
                                onChange={(e) => setEntPassword(e.target.value)}
                                placeholder="Min. 6 chars"
                                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                              />
                              <button
                                type="button"
                                onClick={generateInitialPassword}
                                className="px-3 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer whitespace-nowrap"
                              >
                                {t.ext.adminPanel.generatePasswordBtn}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* All 3 Phase-1 / Phase-8 GPS Marking Methods + Pending Gate */}
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="block font-extrabold text-[#0B2545]">
                          {t.adminPanel.gpsMethodLabel}
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!entHasValidGps}
                            onChange={(e) => setEntHasValidGps(!e.target.checked)}
                            className="rounded border-slate-300"
                          />
                          <span>{t.ext.adminPanel.noGpsCheckboxLabel}</span>
                        </label>
                      </div>

                      {entHasValidGps && (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {(
                              [
                                { id: 'presencial', label: t.adminPanel.gpsMethodPresencial },
                                { id: 'painel', label: t.adminPanel.gpsMethodPainel },
                                { id: 'endereco', label: t.adminPanel.gpsMethodEndereco },
                              ] as const
                            ).map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setEntGpsMethod(m.id)}
                                className={`py-2 px-3 rounded-xl font-bold border text-left cursor-pointer ${
                                  entGpsMethod === m.id
                                    ? 'bg-[#0B2545] text-white border-[#0B2545]'
                                    : 'bg-white text-slate-700 border-slate-200'
                                }`}
                              >
                                {m.label}
                              </button>
                            ))}
                          </div>

                          {entGpsMethod === 'presencial' && (
                            <div className="space-y-3 pt-1">
                              <button
                                type="button"
                                onClick={handleMarkHereOnSite}
                                disabled={entGeoLoading}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-60"
                              >
                                <LocateFixed className="w-4 h-4" />
                                <span>
                                  {entGeoLoading
                                    ? t.ext.adminPanel.capturingGpsBtn
                                    : t.ext.adminPanel.markDoorHereBtn}
                                </span>
                              </button>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block font-bold text-slate-700 mb-1">Latitude</label>
                                  <input
                                    type="number"
                                    step="0.000001"
                                    value={entLat}
                                    onChange={(e) => setEntLat(Number(e.target.value))}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono tabular-nums"
                                  />
                                </div>
                                <div>
                                  <label className="block font-bold text-slate-700 mb-1">Longitude</label>
                                  <input
                                    type="number"
                                    step="0.000001"
                                    value={entLng}
                                    onChange={(e) => setEntLng(Number(e.target.value))}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono tabular-nums"
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {entGpsMethod === 'painel' && (
                            <div className="space-y-2 pt-1">
                              <p className="text-[11px] text-slate-600">{t.adminPanel.gpsPainelHint}</p>
                              <NhimyGoogleMap
                                center={{ lat: entLat, lng: entLng }}
                                zoom={13}
                                heightStyle="240px"
                                provinceName={
                                  ANGOLA_PROVINCES.find((p) => p.id === entProvince)?.name || entProvince
                                }
                                draggablePin={{
                                  lat: entLat,
                                  lng: entLng,
                                  label: entName || t.ext.adminPanel.newEntityLabel,
                                  onChange: (la, ln) => {
                                    setEntLat(la);
                                    setEntLng(ln);
                                  },
                                }}
                              />
                              <p className="text-[11px] font-mono text-slate-600 tabular-nums">
                                {t.ext.adminPanel.selectedPinPrefix} {entLat.toFixed(6)}, {entLng.toFixed(6)}
                              </p>
                            </div>
                          )}

                          {entGpsMethod === 'endereco' && (
                            <div className="space-y-2 pt-1">
                              <p className="text-[11px] text-slate-600">
                                {t.adminPanel.gpsEnderecoNote}
                              </p>
                              <div className="flex flex-wrap items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => void handleGeocodeAdminForm()}
                                  disabled={entGeoLoading}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133A6A] text-white font-bold cursor-pointer disabled:opacity-60"
                                >
                                  <Navigation className="w-4 h-4 text-[#EA580C]" />
                                  <span>
                                    {entGeoLoading
                                      ? t.ext.adminPanel.geocodingBtn
                                      : t.ext.adminPanel.convertAddressBtn}
                                  </span>
                                </button>
                                <span className="text-[11px] font-mono text-slate-600 tabular-nums">
                                  {t.ext.adminPanel.resultPrefix} {entLat.toFixed(5)}, {entLng.toFixed(5)}
                                </span>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    {/* Initial Badge Status & Active Until */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          {t.adminPanel.badgeStatusLabel}
                        </label>
                        <select
                          value={entBadgeStatus}
                          onChange={(e) => setEntBadgeStatus(e.target.value as BadgeStatus)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        >
                          <option value="pending">{t.adminPanel.badgePending}</option>
                          <option value="active">{t.adminPanel.badgeActive}</option>
                          <option value="expired">{t.adminPanel.badgeExpired}</option>
                        </select>
                      </div>
                      {entBadgeStatus === 'active' && (
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            {t.adminPanel.badgeActiveUntilLabel}
                          </label>
                          <input
                            type="date"
                            required
                            value={entBadgeUntil}
                            onChange={(e) => setEntBadgeUntil(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 tabular-nums"
                          />
                        </div>
                      )}
                      <div>
                        <button
                          type="submit"
                          disabled={creatingEntity}
                          className="w-full py-2.5 px-5 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold cursor-pointer disabled:opacity-60"
                        >
                          {creatingEntity
                            ? t.ext.adminPanel.creatingEntityBtn
                            : t.adminPanel.createEntityBtn}
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold">
                    {t.adminPanel.addEntityReadOnlyNote}
                  </div>
                )}

                {/* Convites de Entidade (72h, uso único, revogação) */}
                {isLevel1Or2 && entityInvites.length > 0 && (
                  <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#0B2545] flex items-center gap-2">
                        <Mail className="w-4 h-4 text-[#EA580C]" />
                        <span>
                          {language === 'en'
                            ? `Entity Invites (${entityInvites.length})`
                            : language === 'fr'
                              ? `Invitations d’entités (${entityInvites.length})`
                              : `Convites de Entidade (${entityInvites.length})`}
                        </span>
                      </h3>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {entityInvites.map((inv) => {
                        const effStatus = resolveInviteEffectiveStatus(inv);
                        const statusStyle =
                          effStatus === 'pending'
                            ? 'bg-blue-100 text-blue-900 border-blue-200'
                            : effStatus === 'used'
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
                              : effStatus === 'revoked'
                                ? 'bg-rose-100 text-rose-900 border-rose-200'
                                : 'bg-slate-200 text-slate-700 border-slate-300';
                        const statusText =
                          effStatus === 'pending'
                            ? language === 'en'
                              ? 'Pending'
                              : language === 'fr'
                                ? 'En attente'
                                : 'Pendente'
                            : effStatus === 'used'
                              ? language === 'en'
                                ? 'Used'
                                : language === 'fr'
                                  ? 'Utilisé'
                                  : 'Utilizado'
                              : effStatus === 'revoked'
                                ? language === 'en'
                                  ? 'Revoked'
                                  : language === 'fr'
                                    ? 'Révoqué'
                                    : 'Revogado'
                                : language === 'en'
                                  ? 'Expired'
                                  : language === 'fr'
                                    ? 'Expiré'
                                    : 'Expirado';
                        return (
                          <div
                            key={inv.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <strong className="text-[#0B2545]">{inv.entityName}</strong>
                                <span
                                  className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${statusStyle}`}
                                >
                                  {statusText}
                                </span>
                              </div>
                              <div className="text-slate-600 font-mono text-[11px] truncate">
                                {inv.email}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                                {effStatus === 'pending'
                                  ? formatInviteRemainingTime(inv.expiresAtMs, language)
                                  : effStatus === 'used' && inv.usedAtMs
                                    ? new Date(inv.usedAtMs).toLocaleDateString(numberLocale)
                                    : ''}
                              </span>
                              {effStatus === 'pending' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await revokeEntityInvite(inv.id);
                                      showToast(t.ext.adminPanel.inviteRevokedToast);
                                    } catch (err) {
                                      showErr(err);
                                    }
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                                >
                                  {language === 'en'
                                    ? 'Revoke'
                                    : language === 'fr'
                                      ? 'Révoquer'
                                      : 'Revogar'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Etapa D — Migração segura (Prévia obrigatória antes de gravar entityStatus) */}
                {isLevel1Or2 && (
                  <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-extrabold text-[#0B2545] flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#0B2545]" />
                          <span>
                            {language === 'en'
                              ? 'Safe migration preview (entityStatus)'
                              : language === 'fr'
                                ? 'Aperçu de migration sûre (entityStatus)'
                                : 'Prévia de migração segura (entityStatus)'}
                          </span>
                        </h3>
                        <p className="text-slate-600 mt-0.5">
                          {entityStatusMigrationPreview.pendingMigration === 0
                            ? language === 'en'
                              ? `All ${entityStatusMigrationPreview.total} loaded entities already have a consolidated status.`
                              : language === 'fr'
                                ? `Les ${entityStatusMigrationPreview.total} entités chargées ont déjà un statut consolidé.`
                                : `Todas as ${entityStatusMigrationPreview.total} entidades carregadas já têm o estado unificado preenchido.`
                            : language === 'en'
                              ? `${entityStatusMigrationPreview.pendingMigration} of ${entityStatusMigrationPreview.total} entities pending backfill. No data is modified until you confirm.`
                              : language === 'fr'
                                ? `${entityStatusMigrationPreview.pendingMigration} sur ${entityStatusMigrationPreview.total} entités en attente. Aucune écriture avant confirmation.`
                                : `${entityStatusMigrationPreview.pendingMigration} de ${entityStatusMigrationPreview.total} entidades por migrar. Nada é gravado até confirmares explicitamente.`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowMigrationPreview((prev) => !prev)}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B2545] font-bold cursor-pointer"
                      >
                        {showMigrationPreview
                          ? language === 'en'
                            ? 'Hide preview'
                            : language === 'fr'
                              ? 'Masquer l’aperçu'
                              : 'Ocultar prévia'
                          : language === 'en'
                            ? 'Inspect preview'
                            : language === 'fr'
                              ? 'Voir l’aperçu'
                              : 'Ver prévia por estado'}
                      </button>
                    </div>

                    {showMigrationPreview && (
                      <div className="space-y-3 pt-2 border-t border-slate-100">
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                          {ENTITY_LIFECYCLE_STATES.map((st) => (
                            <div
                              key={st}
                              className={`p-2.5 rounded-xl border ${getEntityStatusBadgeClasses(st)}`}
                            >
                              <span className="block text-[10px] font-bold uppercase truncate">
                                {getEntityStatusLabel(st, language)}
                              </span>
                              <span className="text-lg font-extrabold tabular-nums">
                                {entityStatusMigrationPreview.countsByState[st]}
                              </span>
                            </div>
                          ))}
                        </div>

                        {entityStatusMigrationPreview.items.length > 0 && (
                          <div className="space-y-1.5 max-h-48 overflow-y-auto bg-slate-50 rounded-xl p-3 border border-slate-200">
                            {entityStatusMigrationPreview.items.map((item) => (
                              <div
                                key={item.id}
                                className="flex flex-wrap items-center justify-between gap-2 text-[11px] border-b border-slate-200/70 last:border-b-0 pb-1.5 last:pb-0"
                              >
                                <div className="min-w-0">
                                  <strong className="text-[#0B2545]">{item.name}</strong>
                                  <span className="text-slate-500 ml-2">{item.legacySummary}</span>
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded border text-[10px] font-bold shrink-0 ${getEntityStatusBadgeClasses(item.nextStatus)}`}
                                >
                                  → {getEntityStatusLabel(item.nextStatus, language)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {entityStatusMigrationPreview.pendingMigration > 0 && (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] text-slate-600">
                              {language === 'en'
                                ? 'Preserves all legacy fields (isActive, badgeStatus, verificationStage). Writes audit log.'
                                : language === 'fr'
                                  ? 'Préserve tous les champs existants. Enregistre dans le journal d’audit.'
                                  : 'Preserva todos os campos atuais (isActive, badgeStatus, verificationStage) e regista em auditoria.'}
                            </span>
                            <button
                              type="button"
                              disabled={migratingStatuses}
                              onClick={async () => {
                                setMigratingStatuses(true);
                                try {
                                  const res = await backfillEntityStatuses();
                                  showToast(
                                    language === 'en'
                                      ? `Migration complete: ${res.updatedCount} entities updated.`
                                      : language === 'fr'
                                        ? `Migration terminée : ${res.updatedCount} entités mises à jour.`
                                        : `Migração concluída: ${res.updatedCount} entidades atualizadas com segurança.`
                                  );
                                } catch (err) {
                                  showErr(err);
                                } finally {
                                  setMigratingStatuses(false);
                                }
                              }}
                              className="px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer disabled:opacity-60"
                            >
                              {migratingStatuses
                                ? language === 'en'
                                  ? 'Applying migration...'
                                  : language === 'fr'
                                    ? 'Migration en cours...'
                                    : 'A aplicar migração...'
                                : language === 'en'
                                  ? `Confirm migration (${entityStatusMigrationPreview.pendingMigration})`
                                  : language === 'fr'
                                    ? `Confirmer la migration (${entityStatusMigrationPreview.pendingMigration})`
                                    : `Confirmar migração (${entityStatusMigrationPreview.pendingMigration})`}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Entity Filter, Bulk Selection Bar & List */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-extrabold text-[#0B2545]">
                      {t.adminPanel.entitiesTitle} ({filteredEntities.length})
                    </h2>

                    {isLevel1Or2 && filteredEntities.length > 0 && (
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0B2545] cursor-pointer select-none px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100">
                        <input
                          type="checkbox"
                          checked={
                            filteredEntities.length > 0 &&
                            filteredEntities.every((e) => selectedEntityIds.includes(e.id))
                          }
                          onChange={(e) => {
                            const visibleIds = filteredEntities.map((item) => item.id);
                            if (e.target.checked) {
                              setSelectedEntityIds((prev) =>
                                Array.from(new Set([...prev, ...visibleIds]))
                              );
                            } else {
                              setSelectedEntityIds((prev) =>
                                prev.filter((id) => !visibleIds.includes(id))
                              );
                            }
                          }}
                          className="rounded border-slate-300 text-[#0B2545]"
                        />
                        <span>{t.ext.adminPanel.selectAllVisibleLabel}</span>
                      </label>
                    )}
                  </div>

                  {/* Partial Result Summary Banner for Bulk Actions */}
                  {bulkSummary && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                        bulkSummary.failed.length > 0
                          ? 'bg-amber-50 border-amber-200 text-amber-950'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold">
                          {t.ext.adminPanel.bulkResultSuccessPrefix} {bulkSummary.succeeded.length}{' '}
                          {bulkSummary.failed.length > 0
                            ? `· ${t.ext.adminPanel.bulkResultFailedPrefix} ${bulkSummary.failed.length}`
                            : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => setBulkSummary(null)}
                          className="text-slate-500 hover:text-slate-900 font-bold cursor-pointer"
                          aria-label={t.common.close}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      {bulkSummary.failed.length > 0 && (
                        <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-red-800 font-semibold">
                          {bulkSummary.failed.map((f) => (
                            <li key={f.id}>
                              <strong>{f.name}:</strong> {f.reason}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* Active Bulk Action Bar */}
                  {isLevel1Or2 && selectedEntityIds.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-[#0B2545] text-white flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3">
                        <span className="font-extrabold tabular-nums">
                          {selectedEntityIds.length} {t.ext.adminPanel.selectedCountSuffix}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedEntityIds([])}
                          className="text-slate-300 hover:text-white underline font-semibold cursor-pointer"
                        >
                          {t.ext.adminPanel.clearSelectionBtn}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setBulkConfirmModal({
                              action: 'approve',
                              badgeUntil: defaultUntil,
                              verificationConfirmed: false,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{t.ext.adminPanel.bulkApproveBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setBulkConfirmModal({
                              action: 'suspend',
                              badgeUntil: defaultUntil,
                              verificationConfirmed: false,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer flex items-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{t.ext.adminPanel.bulkSuspendBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setBulkConfirmModal({
                              action: 'grant_badge',
                              badgeUntil: defaultUntil,
                              verificationConfirmed: false,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold cursor-pointer flex items-center gap-1.5"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>{t.ext.adminPanel.bulkGrantBadgeBtn}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={t.adminPanel.searchEntityPlaceholder}
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <select
                      value={filterProv}
                      onChange={(e) => setFilterProv(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">{t.adminPanel.filterAllProvinces}</option>
                      {ANGOLA_PROVINCES.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filterCat}
                      onChange={(e) => setFilterCat(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">{t.adminPanel.filterAllCategories}</option>
                      {categories.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filterEntityStatus}
                      onChange={(e) =>
                        setFilterEntityStatus(e.target.value as '' | EntityLifecycleStatus)
                      }
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-[#0B2545]"
                    >
                      <option value="">
                        {language === 'en'
                          ? 'All statuses'
                          : language === 'fr'
                            ? 'Tous les statuts'
                            : 'Todos os estados'}
                      </option>
                      {ENTITY_LIFECYCLE_STATES.map((st) => (
                        <option key={st} value={st}>
                          {getEntityStatusLabel(st, language)}
                        </option>
                      ))}
                    </select>
                    <select
                      value={trustSort}
                      onChange={(e) => setTrustSort(e.target.value as 'default' | 'asc' | 'desc')}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-[#0B2545]"
                    >
                      <option value="default">{t.ext.adminPanel.trustScoreSortDefault}</option>
                      <option value="asc">{t.ext.adminPanel.trustScoreSortAsc}</option>
                      <option value="desc">{t.ext.adminPanel.trustScoreSortDesc}</option>
                    </select>
                  </div>

                  <div className="space-y-3">
                    {filteredEntities.map((ent) => {
                      const provName =
                        ANGOLA_PROVINCES.find((p) => p.id === ent.primaryProvinceId)?.name ||
                        ent.primaryProvinceId;
                      const isEntityActive = ent.isActive !== false;
                      const showImg = Boolean(ent.entrancePhotoUrl) && !brokenImages[ent.id];
                      const untilValue =
                        badgeDateDrafts[ent.id] || ent.badgeActiveUntil || defaultUntil;
                      const isSelected = selectedEntityIds.includes(ent.id);
                      const isFocused = focusedEntityId === ent.id;
                      const trust = trustScoresByEntity[ent.id];
                      const trustBarColor =
                        trust?.band === 'excellent'
                          ? 'bg-emerald-600'
                          : trust?.band === 'good'
                            ? 'bg-blue-600'
                            : trust?.band === 'attention'
                              ? 'bg-amber-500'
                              : 'bg-rose-600';
                      const trustTextColor =
                        trust?.band === 'excellent'
                          ? 'text-emerald-700'
                          : trust?.band === 'good'
                            ? 'text-blue-700'
                            : trust?.band === 'attention'
                              ? 'text-amber-700'
                              : 'text-rose-700';

                      return (
                        <div
                          key={ent.id}
                          id={`admin-entity-card-${ent.id}`}
                          className={`p-4 rounded-xl border space-y-3 text-xs transition-colors ${
                            isFocused
                              ? 'border-[#EA580C] bg-orange-50/50 ring-2 ring-[#EA580C]/30'
                              : isSelected
                                ? 'border-[#0B2545] bg-blue-50/40'
                                : isEntityActive
                                  ? 'bg-slate-50/70 border-slate-200'
                                  : 'bg-red-50/40 border-red-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="flex items-start gap-3">
                              {isLevel1Or2 && (
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  aria-label={ent.name}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedEntityIds((prev) =>
                                        prev.includes(ent.id) ? prev : [...prev, ent.id]
                                      );
                                    } else {
                                      setSelectedEntityIds((prev) =>
                                        prev.filter((id) => id !== ent.id)
                                      );
                                    }
                                  }}
                                  className="mt-1.5 rounded border-slate-300 text-[#0B2545] cursor-pointer shrink-0"
                                />
                              )}

                              <div className="w-16 h-16 rounded-xl bg-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                                {showImg ? (
                                  <img
                                    src={ent.entrancePhotoUrl}
                                    alt={ent.name}
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setBrokenImages((prev) => ({ ...prev, [ent.id]: true }))
                                    }
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Building2 className="w-6 h-6 text-slate-400" />
                                )}
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <strong className="text-sm text-[#0B2545]">{ent.name}</strong>
                                  <span className="px-2 py-0.5 rounded bg-slate-200/80 text-[#0B2545] font-bold text-[10px]">
                                    {categories.find((c) => c.slug === ent.category)?.label ||
                                      ent.category}
                                    {ent.category === 'saude' && ent.healthSubcategory
                                      ? ` · ${getHealthSubcategoryLabel(
                                          ent.healthSubcategory,
                                          t.ext.health
                                        )}`
                                      : ent.category === 'transportes_experiencias' &&
                                          ent.transportServiceType === 'combustivel'
                                        ? ` · ${t.ext.transportFuel.typeFuelStation}`
                                        : ''}
                                  </span>
                                  <span className="text-slate-400">·</span>
                                  <span className="font-semibold text-slate-700">{provName}</span>
                                  <span className="text-slate-400">·</span>
                                  <span
                                    className={`font-bold ${
                                      isEntityActive ? 'text-emerald-700' : 'text-red-700'
                                    }`}
                                  >
                                    {isEntityActive
                                      ? t.adminPanel.activeStateLabel
                                      : t.adminPanel.inactiveStateLabel}
                                  </span>
                                  {(() => {
                                    const lifecycleStatus = resolveEntityLifecycleStatus(ent);
                                    const comp = evaluateEntityComplianceCompleteness(ent);
                                    const alvExp = evaluateAlvaraExpiry(ent);
                                    return (
                                      <>
                                        <span
                                          className={`px-2 py-0.5 rounded border text-[10px] font-bold ${getEntityStatusBadgeClasses(lifecycleStatus)}`}
                                        >
                                          {getEntityStatusLabel(lifecycleStatus, language)}
                                        </span>
                                        {!comp.isComplete && (
                                          <span className="px-2 py-0.5 rounded border border-amber-300 bg-amber-50 text-amber-900 text-[10px] font-bold">
                                            {language === 'en'
                                              ? 'Pending fiscal/license data'
                                              : language === 'fr'
                                                ? 'Données fiscales à compléter'
                                                : 'Pendência fiscal/documental'}
                                          </span>
                                        )}
                                        {alvExp && (
                                          <span
                                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                              alvExp.tier === 'expired'
                                                ? 'bg-rose-700 text-white'
                                                : alvExp.tier === 'd7'
                                                  ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                                  : 'bg-orange-100 text-orange-800 border border-orange-300'
                                            }`}
                                          >
                                            {alvExp.tier === 'expired'
                                              ? language === 'en'
                                                ? 'License expired'
                                                : 'Alvará expirado'
                                              : `Alvará ≤${alvExp.tier === 'd7' ? '7' : alvExp.tier === 'd15' ? '15' : '30'}d`}
                                          </span>
                                        )}
                                      </>
                                    );
                                  })()}
                                </div>
                                <div className="text-slate-600 mt-1">
                                  {ent.municipality || '—'} · {ent.referencePoint || '—'}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                  {!ent.hasValidGps || !isValidAngolaCoordinates(ent.latitude, ent.longitude) ? (
                                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">
                                      {t.ext.adminPanel.gpsPendingMapNotice}
                                    </span>
                                  ) : (
                                    <>
                                      <span className="text-slate-500 tabular-nums font-mono">
                                        GPS ({gpsMethodLabel(ent.gpsMethod)}):{' '}
                                        {Number(ent.latitude).toFixed(4)}, {Number(ent.longitude).toFixed(4)}
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                          ent.gpsConfirmedByAdmin
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-amber-100 text-amber-800'
                                        }`}
                                      >
                                        {ent.gpsConfirmedByAdmin
                                          ? t.ext.adminPanel.gpsConfirmedBadge
                                          : t.ext.adminPanel.gpsAwaitingConfirmBadge}
                                      </span>
                                    </>
                                  )}
                                </div>
                                <div className="mt-1">{renderEntityBadgeMeta(ent)}</div>
                                {trust && (
                                  <button
                                    type="button"
                                    onClick={() => setTrustModalEntityId(ent.id)}
                                    title={t.ext.adminPanel.trustModalTitle}
                                    className="mt-1.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer transition-colors"
                                  >
                                    <span className="text-[10px] font-bold text-slate-500">
                                      {t.ext.adminPanel.trustScoreLabel}
                                    </span>
                                    <span className="w-16 h-1.5 rounded-full bg-slate-200 overflow-hidden inline-block">
                                      <span
                                        className={`block h-full ${trustBarColor}`}
                                        style={{ width: `${trust.totalScore}%` }}
                                      />
                                    </span>
                                    <span className={`text-[11px] font-extrabold tabular-nums ${trustTextColor}`}>
                                      {trust.totalScore}
                                    </span>
                                    <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                                      {trust.dataPillarsCount}/{trust.totalAvailablePillars}
                                    </span>
                                    {trust.penalties.appliedPenaltyPoints > 0 && (
                                      <span className="text-[10px] font-bold text-rose-600 tabular-nums">
                                        -{trust.penalties.appliedPenaltyPoints}
                                      </span>
                                    )}
                                    {trust.integrityAlerts.flaggedNonExistentReviewsCount > 0 && (
                                      <AlertTriangle
                                        className="w-3.5 h-3.5 text-rose-600 shrink-0"
                                        aria-label="placeActuallyExisted=false"
                                      />
                                    )}
                                  </button>
                                )}
                                {ent.entityEmail && (
                                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                                    <span className="inline-flex items-center gap-1 font-semibold text-[#0B2545]">
                                      <Mail className="w-3 h-3 text-[#EA580C]" />
                                      <span>
                                        {t.ext.adminPanel.entityAccountLinkedLabel}: {ent.entityEmail}
                                      </span>
                                    </span>
                                    {ent.mustChangePassword && (
                                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                                        {t.ext.adminPanel.mustChangePwdNote}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Level 1 & 2 Direct Edit, Delete, Badge & Activation Controls */}
                            {isLevel1Or2 && (
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setComplianceModalEntity(ent)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-[#0B2545] text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Lock className="w-3 h-3" />
                                  <span>
                                    {language === 'en'
                                      ? 'Fiscal & License'
                                      : language === 'fr'
                                        ? 'Fiscal & Licence'
                                        : 'Fiscal / Alvará'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingEntity(ent);
                                    setEditForm({
                                      name: ent.name || '',
                                      category: ent.category,
                                      healthSubcategory: ent.healthSubcategory || 'hospital_clinica',
                                      transportServiceType:
                                        ent.transportServiceType || 'transporte_experiencia',
                                      primaryProvinceId: ent.primaryProvinceId,
                                      otherProvinces: Array.isArray(ent.otherProvinces)
                                        ? ent.otherProvinces
                                        : [],
                                      municipality: ent.municipality || '',
                                      referencePoint: ent.referencePoint || '',
                                      descriptionPt: ent.descriptionPt || '',
                                      descriptionEn: ent.descriptionEn || '',
                                      descriptionFr: ent.descriptionFr || '',
                                      openingHours: ent.openingHours || '',
                                      contactPhone: ent.contactPhone || '',
                                      basePriceAoa: Number(ent.basePriceAoa) || 0,
                                      entrancePhotoUrl: ent.entrancePhotoUrl || '',
                                      gpsMethod: ent.gpsMethod || 'presencial',
                                      hasValidGps: Boolean(
                                        ent.hasValidGps &&
                                          isValidAngolaCoordinates(ent.latitude, ent.longitude)
                                      ),
                                      latitude:
                                        Number(ent.latitude) ||
                                        ANGOLA_PROVINCES.find((p) => p.id === ent.primaryProvinceId)
                                          ?.centerCoordinates.latitude ||
                                        -8.8383,
                                      longitude:
                                        Number(ent.longitude) ||
                                        ANGOLA_PROVINCES.find((p) => p.id === ent.primaryProvinceId)
                                          ?.centerCoordinates.longitude ||
                                        13.2344,
                                      isActive: ent.isActive !== false,
                                      badgeStatus: ent.badgeStatus || 'pending',
                                      badgeActiveUntil: ent.badgeActiveUntil || defaultUntil,
                                      verificationStage: ent.verificationStage || 'pending_visit',
                                      verificationNote: ent.verificationNote || '',
                                    });
                                  }}
                                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#0B2545] font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5 text-[#EA580C]" />
                                  <span>{t.ext.adminPanel.editEntityBtn}</span>
                                </button>

                                <input
                                  type="date"
                                  value={untilValue}
                                  onChange={(e) =>
                                    setBadgeDateDrafts({
                                      ...badgeDateDrafts,
                                      [ent.id]: e.target.value,
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white tabular-nums"
                                />
                                {ent.badgeStatus !== 'active' ? (
                                  <button
                                    onClick={async () => {
                                      try {
                                        await setEntityBadge(ent.id, 'active', untilValue);
                                        showToast(t.ext.adminPanel.badgeAssignedToast);
                                      } catch (err) {
                                        showErr(err);
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
                                  >
                                    {t.adminPanel.grantBadgeBtn}
                                  </button>
                                ) : (
                                  <button
                                    onClick={async () => {
                                      try {
                                        await setEntityBadge(ent.id, 'expired', '');
                                        showToast(t.ext.adminPanel.badgeRemovedToast);
                                      } catch (err) {
                                        showErr(err);
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                                  >
                                    {t.adminPanel.removeBadgeBtn}
                                  </button>
                                )}

                                <button
                                  onClick={async () => {
                                    try {
                                      await toggleEntityActive(ent.id, !isEntityActive);
                                      showToast(
                                        isEntityActive
                                          ? t.ext.adminPanel.entityDeactivatedToast
                                          : t.ext.adminPanel.entityReactivatedToast
                                      );
                                    } catch (err) {
                                      showErr(err);
                                    }
                                  }}
                                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                                    isEntityActive
                                      ? 'bg-red-600 hover:bg-red-700 text-white'
                                      : 'bg-[#0B2545] hover:bg-[#133E87] text-white'
                                  }`}
                                >
                                  {isEntityActive
                                    ? t.adminPanel.deactivateBtn
                                    : t.adminPanel.reactivateBtn}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setDeletingEntityTarget(ent)}
                                  className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{t.ext.adminPanel.deleteEntityBtn}</span>
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Level 3 Operational Proposal Form (Cannot change badge or deactivate directly) */}
                          {isLevel3 && (
                            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
                              <span className="font-bold text-[#0B2545]">
                                {t.adminPanel.proposeBadgeTitle}:
                              </span>
                              <select
                                value={proposalActionDrafts[ent.id] || 'remove'}
                                onChange={(e) =>
                                  setProposalActionDrafts({
                                    ...proposalActionDrafts,
                                    [ent.id]: e.target.value as BadgeProposalType,
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                              >
                                <option value="grant">{t.adminPanel.proposeGrantOption}</option>
                                <option value="remove">{t.adminPanel.proposeRemoveOption}</option>
                              </select>
                              <input
                                type="text"
                                value={proposalReasonDrafts[ent.id] || ''}
                                onChange={(e) =>
                                  setProposalReasonDrafts({
                                    ...proposalReasonDrafts,
                                    [ent.id]: e.target.value,
                                  })
                                }
                                placeholder={t.adminPanel.proposalReasonPlaceholder}
                                className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                              />
                              <button
                                onClick={async () => {
                                  const reason = (proposalReasonDrafts[ent.id] || '').trim();
                                  if (!reason) return;
                                  try {
                                    await proposeBadgeAction(
                                      ent.id,
                                      proposalActionDrafts[ent.id] || 'remove',
                                      reason
                                    );
                                    setProposalReasonDrafts({
                                      ...proposalReasonDrafts,
                                      [ent.id]: '',
                                    });
                                    showToast(t.adminPanel.proposalSubmittedMsg);
                                  } catch (err) {
                                    showErr(err);
                                  }
                                }}
                                className="px-3.5 py-1.5 rounded-lg bg-[#0B2545] text-white font-bold cursor-pointer"
                              >
                                {t.adminPanel.submitProposalBtn}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <LoadMoreBar
                    loadedCount={entities.length}
                    totalCount={entitiesTotalCount}
                    hasMore={entitiesHasMore}
                    loading={entitiesLoadingMore}
                    onLoadMore={() => void loadMoreEntities()}
                    itemLabel="entidades"
                  />
                </div>
              </div>
            )}

            {/* 3. VERIFICAÇÕES */}
            {activeTab === 'verifications' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0B2545]">
                    {t.adminPanel.verificationsTitle} ({verificationItems.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">{t.adminPanel.verificationsSubtitle}</p>
                </div>

                {verificationItems.length === 0 ? (
                  <div className="p-10 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
                    {t.adminPanel.verificationsEmpty}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {verificationItems.map((ent) => {
                      const currentStage =
                        stageDrafts[ent.id] || ent.verificationStage || 'pending_visit';
                      const noteVal =
                        verifNoteDrafts[ent.id] ?? ent.verificationNote ?? '';
                      const hasProposal = Boolean(ent.badgeProposal && ent.badgeProposal !== 'none');

                      const provName =
                        ANGOLA_PROVINCES.find((p) => p.id === ent.primaryProvinceId)?.name ||
                        ent.primaryProvinceId;

                      return (
                        <div
                          key={ent.id}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="min-w-0 break-words">
                              <strong className="text-sm text-[#0B2545]">{ent.name}</strong>
                              <span className="text-slate-500 ml-2">
                                · {provName} ·{' '}
                                {!ent.hasValidGps || !isValidAngolaCoordinates(ent.latitude, ent.longitude) ? (
                                  <span className="text-rose-700 font-bold">
                                    {t.ext.entityPanel.gpsStatusPending}
                                  </span>
                                ) : (
                                  <span className="font-mono tabular-nums">
                                    GPS ({gpsMethodLabel(ent.gpsMethod || 'painel')}):{' '}
                                    {Number(ent.latitude).toFixed(4)},{' '}
                                    {Number(ent.longitude).toFixed(4)}{' '}
                                    {ent.gpsConfirmedByAdmin
                                      ? t.ext.adminPanel.gpsConfirmedShort
                                      : t.ext.adminPanel.gpsToConfirmShort}
                                  </span>
                                )}
                              </span>
                            </div>
                            {renderEntityBadgeMeta(ent)}
                          </div>

                          {isLevel1Or2 && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              {ent.hasValidGps &&
                                isValidAngolaCoordinates(ent.latitude, ent.longitude) &&
                                !ent.gpsConfirmedByAdmin && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await confirmEntityGps(ent.id, {
                                          latitude: ent.latitude,
                                          longitude: ent.longitude,
                                          gpsMethod: ent.gpsMethod || 'painel',
                                        });
                                        showToast(t.ext.adminPanel.gpsConfirmedToast);
                                      } catch (err) {
                                        showErr(err);
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer flex items-center gap-1"
                                  >
                                    <MapPin className="w-3.5 h-3.5" />
                                    <span>{t.ext.adminPanel.confirmEntityPinMethodBBtn}</span>
                                  </button>
                                )}

                              <button
                                type="button"
                                onClick={() => {
                                  if (!('geolocation' in navigator)) {
                                    showErr('GPS_UNSUPPORTED');
                                    return;
                                  }
                                  navigator.geolocation.getCurrentPosition(
                                    async (pos) => {
                                      try {
                                        await confirmEntityGps(ent.id, {
                                          latitude: pos.coords.latitude,
                                          longitude: pos.coords.longitude,
                                          gpsMethod: 'presencial',
                                        });
                                        showToast(t.ext.adminPanel.onsiteGpsSavedToast);
                                      } catch (err) {
                                        showErr(err);
                                      }
                                    },
                                    () => showErr('GPS_ENTITY_FETCH_FAIL'),
                                    { enableHighAccuracy: true, timeout: 10000 }
                                  );
                                }}
                                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer flex items-center gap-1"
                              >
                                <LocateFixed className="w-3.5 h-3.5" />
                                <span>{t.ext.adminPanel.markHereMethodABtn}</span>
                              </button>
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                            <select
                              value={currentStage}
                              onChange={(e) =>
                                setStageDrafts({
                                  ...stageDrafts,
                                  [ent.id]: e.target.value as VerificationStage,
                                })
                              }
                              className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                            >
                              <option value="pending_visit">{t.adminPanel.stagePendingVisit}</option>
                              <option value="docs_checked">{t.adminPanel.stageDocsChecked}</option>
                              <option value="gps_verified">{t.adminPanel.stageGpsVerified}</option>
                              {isLevel1Or2 && (
                                <option value="approved">{t.adminPanel.stageApproved}</option>
                              )}
                              <option value="rejected">{t.adminPanel.stageRejected}</option>
                            </select>

                            <input
                              type="text"
                              value={noteVal}
                              required={currentStage === 'rejected'}
                              onChange={(e) =>
                                setVerifNoteDrafts({
                                  ...verifNoteDrafts,
                                  [ent.id]: e.target.value,
                                })
                              }
                              placeholder={
                                currentStage === 'rejected'
                                  ? language === 'en'
                                    ? 'Mandatory rejection reason (shown to entity)'
                                    : language === 'fr'
                                      ? 'Motif de rejet obligatoire (affiché à l’entité)'
                                      : 'Motivo obrigatório da rejeição (visível para a entidade)'
                                  : t.adminPanel.verificationNotePlaceholder
                              }
                              className={`sm:col-span-2 px-3 py-2 rounded-xl border bg-white ${
                                currentStage === 'rejected'
                                  ? 'border-rose-300 focus:border-rose-500'
                                  : 'border-slate-200'
                              }`}
                            />

                            <button
                              onClick={async () => {
                                try {
                                  await updateVerificationProgress(ent.id, currentStage, noteVal);
                                  showToast(t.ext.adminPanel.stageSavedToast);
                                } catch (err) {
                                  showErr(err);
                                }
                              }}
                              className="py-2 px-4 rounded-xl bg-[#0B2545] text-white font-bold cursor-pointer"
                            >
                              {t.adminPanel.saveProgressBtn}
                            </button>
                          </div>

                          {hasProposal && (
                            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                              <div className="min-w-0 break-words">
                                <span className="font-extrabold text-amber-900 block">
                                  {t.adminPanel.pendingProposalLabel}:{' '}
                                  {ent.badgeProposal === 'grant'
                                    ? t.adminPanel.grantBadgeBtn
                                    : t.adminPanel.removeBadgeBtn}
                                </span>
                                <span className="text-amber-800 break-words">
                                  {ent.badgeProposalReason ? (
                                    <AutoTranslatedText text={ent.badgeProposalReason} showOriginalToggle />
                                  ) : null}
                                </span>
                              </div>

                              {isLevel1Or2 && (
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    onClick={async () => {
                                      try {
                                        await decideBadgeProposal(ent.id, true, defaultUntil);
                                        showToast(t.ext.adminPanel.proposalDecidedApprovedToast);
                                      } catch (err) {
                                        showErr(err);
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Award className="w-3.5 h-3.5" />
                                    <span>{t.adminPanel.approveProposalBtn}</span>
                                  </button>
                                  <button
                                    onClick={async () => {
                                      try {
                                        await decideBadgeProposal(ent.id, false);
                                        showToast(t.ext.adminPanel.proposalDecidedRejectedToast);
                                      } catch (err) {
                                        showErr(err);
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>{t.adminPanel.rejectProposalBtn}</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 4. RECLAMAÇÕES / AVALIAÇÕES */}
            {activeTab === 'moderation' && (
              <div className="space-y-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!repTargetId || !repReason.trim()) return;
                    const ent = entities.find((x) => x.id === repTargetId);
                    try {
                      await createModerationReport({
                        targetEntityId: repTargetId,
                        targetEntityName: ent?.name || repTargetId,
                        sourceType: repSourceType,
                        reporterLabel: repReporter || t.adminPanel.panelBadge,
                        reason: repReason,
                      });
                      setRepReason('');
                      setRepReporter('');
                      showToast(t.ext.adminPanel.moderationLoggedToast);
                    } catch (err) {
                      showErr(err);
                    }
                  }}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 text-xs"
                >
                  <div>
                    <h2 className="text-lg font-extrabold text-[#0B2545]">
                      {t.adminPanel.moderationTitle}
                    </h2>
                    <p className="text-slate-500 mt-0.5">{t.adminPanel.moderationSubtitle}</p>
                  </div>

                  <h3 className="font-extrabold text-[#0B2545] pt-2 border-t border-slate-100">
                    {t.adminPanel.logReportTitle}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        {t.adminPanel.targetEntityLabel}
                      </label>
                      <select
                        required
                        value={repTargetId}
                        onChange={(e) => setRepTargetId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="">{t.ext.adminPanel.selectEntityPlaceholder}</option>
                        {entities.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        {t.adminPanel.sourceTypeLabel}
                      </label>
                      <select
                        value={repSourceType}
                        onChange={(e) =>
                          setRepSourceType(e.target.value as ModerationSourceType)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="complaint">{t.adminPanel.sourceComplaint}</option>
                        <option value="review">{t.adminPanel.sourceReview}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        {t.adminPanel.reporterLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={repReporter}
                        onChange={(e) => setRepReporter(e.target.value)}
                        placeholder={t.ext.adminPanel.reporterPlaceholder}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block font-bold text-slate-700 mb-1">
                        {t.adminPanel.reasonLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={repReason}
                        onChange={(e) => setRepReason(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={entities.length === 0}
                    className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] disabled:opacity-50 text-white font-bold cursor-pointer"
                  >
                    {t.adminPanel.submitReportBtn}
                  </button>
                </form>

                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                  {isLevel3 && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold">
                      {t.adminPanel.level3ModerationNote}
                    </div>
                  )}

                  {moderationReports.length === 0 ? (
                    <div className="p-10 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
                      {t.adminPanel.reportsEmpty}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {moderationReports.map((rep) => {
                        const isClosed = rep.status === 'resolved' || rep.status === 'dismissed';
                        return (
                          <div
                            key={rep.id}
                            id={`admin-report-card-${rep.id}`}
                            className={`p-4 rounded-xl border space-y-3 text-xs transition-colors ${
                              focusedReportId === rep.id
                                ? 'border-[#EA580C] bg-orange-50/50 ring-2 ring-[#EA580C]/30'
                                : 'border-slate-200 bg-slate-50'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <strong className="text-sm text-[#0B2545]">
                                  {rep.targetEntityName}
                                </strong>
                                <span className="text-slate-500 ml-2">
                                  ·{' '}
                                  {rep.sourceType === 'complaint'
                                    ? t.adminPanel.sourceComplaint
                                    : t.adminPanel.sourceReview}{' '}
                                  · {rep.reporterLabel}
                                </span>
                              </div>
                              <span
                                className={`font-extrabold ${
                                  rep.status === 'resolved'
                                    ? 'text-emerald-700'
                                    : rep.status === 'dismissed'
                                      ? 'text-slate-500'
                                      : 'text-amber-700'
                                }`}
                              >
                                {rep.status === 'open'
                                  ? t.adminPanel.statusOpen
                                  : rep.status === 'under_review'
                                    ? t.adminPanel.statusUnderReview
                                    : rep.status === 'resolved'
                                      ? t.adminPanel.statusResolved
                                      : t.adminPanel.statusDismissed}
                              </span>
                            </div>

                            <p className="text-slate-700 min-w-0 break-words">
                              <AutoTranslatedText text={rep.reason} showOriginalToggle />
                            </p>

                            {/* Operational Note (editable while open/under_review, or any time by L1/2) */}
                            {(!isClosed || isLevel1Or2) && (
                              <div className="flex flex-wrap gap-2 items-center">
                                <input
                                  type="text"
                                  value={opNoteDrafts[rep.id] ?? rep.operationalNote ?? ''}
                                  onChange={(e) =>
                                    setOpNoteDrafts({
                                      ...opNoteDrafts,
                                      [rep.id]: e.target.value,
                                    })
                                  }
                                  placeholder={t.adminPanel.operationalNoteLabel}
                                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                                />
                                <button
                                  onClick={async () => {
                                    try {
                                      await addOperationalReportNote(
                                        rep.id,
                                        opNoteDrafts[rep.id] ?? rep.operationalNote ?? '',
                                        !isClosed
                                      );
                                      showToast(t.ext.adminPanel.noteSavedToast);
                                    } catch (err) {
                                      showErr(err);
                                    }
                                  }}
                                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-[#0B2545] cursor-pointer"
                                >
                                  {t.adminPanel.saveOperationalNoteBtn}
                                </button>
                              </div>
                            )}

                            {/* Resolution Note & Final Decision (Level 1 & 2 ONLY) */}
                            {isLevel1Or2 ? (
                              <div className="flex flex-wrap gap-2 items-center pt-2 border-t border-slate-200">
                                <input
                                  type="text"
                                  value={resNoteDrafts[rep.id] ?? rep.resolutionNote ?? ''}
                                  onChange={(e) =>
                                    setResNoteDrafts({
                                      ...resNoteDrafts,
                                      [rep.id]: e.target.value,
                                    })
                                  }
                                  placeholder={t.adminPanel.resolutionNoteLabel}
                                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                                />
                                <button
                                  onClick={async () => {
                                    try {
                                      await moderateReport(
                                        rep.id,
                                        'resolved',
                                        resNoteDrafts[rep.id] ?? rep.resolutionNote ?? ''
                                      );
                                      showToast(t.ext.adminPanel.moderationResolvedToast);
                                    } catch (err) {
                                      showErr(err);
                                    }
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold cursor-pointer"
                                >
                                  {t.adminPanel.resolveBtn}
                                </button>
                                <button
                                  onClick={async () => {
                                    try {
                                      await moderateReport(
                                        rep.id,
                                        'dismissed',
                                        resNoteDrafts[rep.id] ?? rep.resolutionNote ?? ''
                                      );
                                      showToast(t.ext.adminPanel.moderationDismissedToast);
                                    } catch (err) {
                                      showErr(err);
                                    }
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-slate-700 text-white font-bold cursor-pointer"
                                >
                                  {t.adminPanel.dismissBtn}
                                </button>
                              </div>
                            ) : (
                              rep.resolutionNote && (
                                <p className="text-slate-600 pt-2 border-t border-slate-200 min-w-0 break-words">
                                  <strong>{t.adminPanel.resolutionNoteLabel}:</strong>{' '}
                                  <AutoTranslatedText text={rep.resolutionNote} showOriginalToggle />
                                </p>
                              )
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <LoadMoreBar
                    loadedCount={moderationReports.length}
                    totalCount={moderationTotalCount}
                    hasMore={moderationHasMore}
                    loading={moderationLoadingMore}
                    onLoadMore={() => void loadMoreModerationReports()}
                    itemLabel="denúncias"
                  />
                </div>

                {/* Fase 2 (Dados): Verificação de existência e duração em avaliações reais */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 text-xs">
                  {(() => {
                    const flaggedNonExistent = reviewsList.filter(
                      (r) => r.placeActuallyExisted === false
                    );
                    const sortedReviews = [...reviewsList].sort((a, b) => {
                      const aFlag = a.placeActuallyExisted === false ? 1 : 0;
                      const bFlag = b.placeActuallyExisted === false ? 1 : 0;
                      if (aFlag !== bFlag) return bFlag - aFlag;
                      return (b.createdAtMs || 0) - (a.createdAtMs || 0);
                    });
                    return (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-base font-extrabold text-[#0B2545]">
                              Avaliações verificadas — controlo de existência
                            </h3>
                            <p className="text-slate-500 mt-0.5">
                              Avaliações em que o turista respondeu se o local existia efetivamente e quantas noites permaneceu.
                            </p>
                          </div>
                          {flaggedNonExistent.length > 0 ? (
                            <span className="px-2.5 py-1 rounded-lg bg-rose-100 border border-rose-300 text-rose-800 font-extrabold inline-flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>
                                {flaggedNonExistent.length}{' '}
                                {flaggedNonExistent.length === 1
                                  ? 'alerta de local inexistente'
                                  : 'alertas de local inexistente'}
                              </span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                              Sem alertas de local inexistente
                            </span>
                          )}
                        </div>

                        {sortedReviews.length === 0 ? (
                          <p className="text-slate-500">Ainda não existem avaliações registadas.</p>
                        ) : (
                          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                            {sortedReviews.slice(0, 30).map((rev) => {
                              const isFlagged = rev.placeActuallyExisted === false;
                              return (
                                <div
                                  key={rev.id}
                                  className={`p-3.5 rounded-xl border space-y-1.5 ${
                                    isFlagged
                                      ? 'bg-rose-50 border-rose-300'
                                      : 'bg-slate-50 border-slate-200'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                                      <strong className="text-[#0B2545] truncate">
                                        {rev.entityName}
                                      </strong>
                                      <span className="text-slate-500">
                                        · {formatAnonymizedName(rev.touristName, language) || 'Turista'}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {isFlagged && (
                                        <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-extrabold text-[10px] inline-flex items-center gap-1">
                                          <AlertTriangle className="w-3 h-3" />
                                          <span>Local não existia</span>
                                        </span>
                                      )}
                                      {rev.placeActuallyExisted === true && (
                                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                          Existência confirmada
                                        </span>
                                      )}
                                      {rev.nightsStayed && (
                                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[#0B2545] font-semibold text-[10px]">
                                          {getNightsStayedLabel(rev.nightsStayed, language)}
                                        </span>
                                      )}
                                      <span className="font-bold text-amber-700 tabular-nums">
                                        {rev.rating}/5
                                      </span>
                                    </div>
                                  </div>
                                  {rev.comment && (
                                    <p className="text-slate-700 break-words">
                                      <AutoTranslatedText text={rev.comment} showOriginalToggle />
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* 5. RELATÓRIOS */}
            {activeTab === 'reports' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0B2545]">
                    {t.adminPanel.reportsTitle}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">{t.adminPanel.reportsSubtitle}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-[#0B2545]">
                  {t.adminPanel.reportsZeroFictionNotice}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                    <div>
                      <strong className="text-sm text-[#0B2545] block">
                        {t.adminPanel.tabEntities}
                      </strong>
                      <span className="text-slate-500 tabular-nums">
                        {entities.length} {t.adminPanel.recordsAvailableLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={exportEntitiesCsv}
                        className="px-3.5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>{t.adminPanel.exportEntitiesCsv}</span>
                      </button>
                      <button
                        onClick={exportEntitiesJson}
                        className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-[#0B2545] font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{t.adminPanel.exportEntitiesJson}</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                    <div>
                      <strong className="text-sm text-[#0B2545] block">
                        {t.adminPanel.tabVerifications}
                      </strong>
                      <span className="text-slate-500 tabular-nums">
                        {verificationItems.length} {t.adminPanel.recordsAvailableLabel}
                      </span>
                    </div>
                    <button
                      onClick={exportVerificationsCsv}
                      className="px-3.5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>{t.adminPanel.exportVerificationsCsv}</span>
                    </button>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                    <div>
                      <strong className="text-sm text-[#0B2545] block">
                        {t.adminPanel.tabModeration}
                      </strong>
                      <span className="text-slate-500 tabular-nums">
                        {moderationReports.length} {t.adminPanel.recordsAvailableLabel}
                      </span>
                    </div>
                    <button
                      onClick={exportModerationCsv}
                      className="px-3.5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>{t.adminPanel.exportModerationCsv}</span>
                    </button>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                    <div>
                      <strong className="text-sm text-[#0B2545] block flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 text-[#EA580C]" />
                        <span>{t.adminPanel.auditLogTitle}</span>
                      </strong>
                      <span className="text-slate-500 tabular-nums">
                        {isLevel1
                          ? `${auditLogs.length} ${t.adminPanel.recordsAvailableLabel}`
                          : t.adminPanel.auditExportLevel1Only}
                      </span>
                    </div>
                    {isLevel1 && (
                      <button
                        onClick={exportAuditCsv}
                        className="px-3.5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{t.adminPanel.exportAuditCsv}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Phase B Item 14: Scheduled Weekly/Monthly PDF Email Reports */}
                <ScheduledReportsSection
                  onToast={(msg) => showToast(msg)}
                  onError={(msg) => {
                    setToastMsg(null);
                    setErrorBanner(msg);
                  }}
                />

                {/* Fase 2 (Dados) - Ponto 2: Fecho Mensal das Entidades (exclusivo Nível 1/2) */}
                {isLevel1Or2 && (
                  <AdminMonthlyClosingsSection
                    entities={entities}
                    language={language}
                    onJumpToEntity={jumpToEntityById}
                    onToast={(msg) => showToast(msg)}
                    onError={(err) => showErr(err)}
                  />
                )}

                {/* Fase 2 (Dados) - Ponto 3: Agregados Mensais statsMonthly (exclusivo Nível 1/2) */}
                {isLevel1Or2 && (
                  <div id="admin-stats-monthly-section">
                    <AdminStatsMonthlySection
                      entities={entities}
                      language={language}
                      onToast={(msg) => showToast(msg)}
                      onError={(err) => showErr(err)}
                      onSnapshotSaved={(saved) => {
                        setSelectedStatsPeriod(saved.periodKey);
                        setStatsMonthlyReloadNonce((n) => n + 1);
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ITEM 3 MODAL: Full Edit Existing Entity (preserves gallery, weekly menu, payments & catalog items) */}
      {editingEntity && editForm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B2545]">
                  {t.ext.adminPanel.editEntityModalTitle}
                </h2>
                <p className="text-slate-600 mt-0.5">{t.ext.adminPanel.editEntityModalSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingEntity(null);
                  setEditForm(null);
                }}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-[#0B2545] font-medium">
              {t.ext.adminPanel.editEntityPreserveNote}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!editingEntity || !editForm || savingEdit) return;
                const matches = findDeterministicDuplicates(
                  {
                    excludeEntityId: editingEntity.id,
                    name: editForm.name,
                    primaryProvinceId: editForm.primaryProvinceId,
                    category: editForm.category,
                    contactPhone: editForm.contactPhone,
                    entityEmail: editingEntity.entityEmail,
                  },
                  entities
                );
                if (matches.length > 0) {
                  setDuplicateReviewModal({
                    mode: 'edit',
                    candidateName: editForm.name.trim(),
                    matches,
                  });
                  return;
                }
                await executeUpdateEntity();
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.adminPanel.entityNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.adminPanel.categoryLabel}
                  </label>
                  <select
                    value={editForm.category}
                    onChange={(e) =>
                      setEditForm({ ...editForm, category: e.target.value as CategorySlug })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                {editForm.category === 'saude' && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {t.ext.health.subcategoryLabel}
                    </label>
                    <select
                      value={editForm.healthSubcategory || 'hospital_clinica'}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          healthSubcategory: e.target.value as HealthSubcategory,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      {HEALTH_SUBCATEGORIES.map((sub) => (
                        <option key={sub} value={sub}>
                          {getHealthSubcategoryLabel(sub, t.ext.health)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {editForm.category === 'transportes_experiencias' && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {t.ext.transportFuel.serviceTypeLabel}
                    </label>
                    <select
                      value={editForm.transportServiceType || 'transporte_experiencia'}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          transportServiceType: e.target.value as TransportServiceType,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      {TRANSPORT_SERVICE_TYPES.map((st) => (
                        <option key={st} value={st}>
                          {getTransportServiceTypeLabel(st, t.ext.transportFuel)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.adminPanel.provinceLabel}
                  </label>
                  <select
                    value={editForm.primaryProvinceId}
                    onChange={(e) => {
                      const nextProvId = e.target.value;
                      setEditForm({
                        ...editForm,
                        primaryProvinceId: nextProvId,
                        otherProvinces: (editForm.otherProvinces || []).filter(
                          (p) => p !== nextProvId
                        ),
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    {ANGOLA_PROVINCES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.adminPanel.municipalityLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.municipality}
                    onChange={(e) => setEditForm({ ...editForm, municipality: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.adminPanel.referencePointLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.referencePoint}
                    onChange={(e) => setEditForm({ ...editForm, referencePoint: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.ext.adminPanel.contactPhoneLabel}
                  </label>
                  <input
                    type="tel"
                    maxLength={40}
                    value={editForm.contactPhone || ''}
                    onChange={(e) => setEditForm({ ...editForm, contactPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.adminPanel.basePriceLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.basePriceAoa}
                    onChange={(e) =>
                      setEditForm({ ...editForm, basePriceAoa: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.ext.adminPanel.openingHoursLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={editForm.openingHours || ''}
                    onChange={(e) => setEditForm({ ...editForm, openingHours: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.adminPanel.entrancePhotoLabel}
                  </label>
                  <input
                    type="url"
                    value={editForm.entrancePhotoUrl}
                    onChange={(e) =>
                      setEditForm({ ...editForm, entrancePhotoUrl: e.target.value })
                    }
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              {/* Secondary Provinces */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  {t.ext.adminPanel.otherProvincesLabel}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ANGOLA_PROVINCES.filter((p) => p.id !== editForm.primaryProvinceId).map((p) => {
                    const selected = (editForm.otherProvinces || []).includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          const curr = editForm.otherProvinces || [];
                          setEditForm({
                            ...editForm,
                            otherProvinces: curr.includes(p.id)
                              ? curr.filter((id) => id !== p.id)
                              : [...curr, p.id],
                          });
                        }}
                        className={`px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                          selected
                            ? 'bg-[#0B2545] text-white border-[#0B2545]'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multilingual Public Descriptions */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="font-extrabold text-[#0B2545]">
                  {t.ext.adminPanel.descriptionsSectionLabel}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {t.ext.adminPanel.descPtLabel}
                    </label>
                    <textarea
                      rows={3}
                      maxLength={1500}
                      value={editForm.descriptionPt || ''}
                      onChange={(e) => setEditForm({ ...editForm, descriptionPt: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {t.ext.adminPanel.descEnLabel}
                    </label>
                    <textarea
                      rows={3}
                      maxLength={1500}
                      value={editForm.descriptionEn || ''}
                      onChange={(e) => setEditForm({ ...editForm, descriptionEn: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {t.ext.adminPanel.descFrLabel}
                    </label>
                    <textarea
                      rows={3}
                      maxLength={1500}
                      value={editForm.descriptionFr || ''}
                      onChange={(e) => setEditForm({ ...editForm, descriptionFr: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* GPS & Verification Status */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-[#0B2545]">
                    {t.ext.adminPanel.gpsConfigLabel}
                  </span>
                  <label className="inline-flex items-center gap-2 font-semibold text-amber-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!editForm.hasValidGps}
                      onChange={(e) =>
                        setEditForm({ ...editForm, hasValidGps: !e.target.checked })
                      }
                      className="rounded border-slate-300"
                    />
                    <span>{t.ext.adminPanel.noGpsCheckboxLabel}</span>
                  </label>
                </div>

                {editForm.hasValidGps && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'presencial', label: t.adminPanel.gpsMethodPresencial },
                          { id: 'painel', label: t.adminPanel.gpsMethodPainel },
                          { id: 'endereco', label: t.adminPanel.gpsMethodEndereco },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setEditForm({ ...editForm, gpsMethod: m.id })}
                          className={`py-2 px-3 rounded-xl font-bold border text-left cursor-pointer ${
                            editForm.gpsMethod === m.id
                              ? 'bg-[#0B2545] text-white border-[#0B2545]'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={editGeoLoading}
                        onClick={() => {
                          if (!('geolocation' in navigator)) {
                            showErr('GPS_UNSUPPORTED');
                            return;
                          }
                          setEditGeoLoading(true);
                          navigator.geolocation.getCurrentPosition(
                            (pos) => {
                              setEditForm((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      gpsMethod: 'presencial',
                                      hasValidGps: true,
                                      latitude: Number(pos.coords.latitude.toFixed(6)),
                                      longitude: Number(pos.coords.longitude.toFixed(6)),
                                    }
                                  : prev
                              );
                              setEditGeoLoading(false);
                            },
                            () => {
                              setEditGeoLoading(false);
                              showErr('GPS_ENTITY_FETCH_FAIL');
                            },
                            { enableHighAccuracy: true, timeout: 10000 }
                          );
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <LocateFixed className="w-3.5 h-3.5" />
                        <span>{t.ext.adminPanel.markDoorHereBtn}</span>
                      </button>

                      <button
                        type="button"
                        disabled={editGeoLoading}
                        onClick={async () => {
                          const provName =
                            ANGOLA_PROVINCES.find((p) => p.id === editForm.primaryProvinceId)
                              ?.name || '';
                          const queryStr = [
                            editForm.referencePoint,
                            editForm.municipality,
                            provName,
                            'Angola',
                          ]
                            .filter(Boolean)
                            .join(', ');
                          if (!queryStr) return;
                          setEditGeoLoading(true);
                          try {
                            const res = await geocodeAddressInAngola(queryStr);
                            setEditForm((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    gpsMethod: 'endereco',
                                    hasValidGps: true,
                                    latitude: Number(res.latitude.toFixed(6)),
                                    longitude: Number(res.longitude.toFixed(6)),
                                  }
                                : prev
                            );
                          } catch (err) {
                            showErr(err);
                          } finally {
                            setEditGeoLoading(false);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#133A6A] text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>{t.ext.adminPanel.convertAddressBtn}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Latitude</label>
                        <input
                          type="number"
                          step="0.000001"
                          min={ANGOLA_BOUNDS.latMin}
                          max={ANGOLA_BOUNDS.latMax}
                          value={editForm.latitude}
                          onChange={(e) =>
                            setEditForm({ ...editForm, latitude: Number(e.target.value) })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Longitude</label>
                        <input
                          type="number"
                          step="0.000001"
                          min={ANGOLA_BOUNDS.lngMin}
                          max={ANGOLA_BOUNDS.lngMax}
                          value={editForm.longitude}
                          onChange={(e) =>
                            setEditForm({ ...editForm, longitude: Number(e.target.value) })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {t.adminPanel.badgeStatusLabel}
                    </label>
                    <select
                      value={editForm.badgeStatus}
                      onChange={(e) =>
                        setEditForm({ ...editForm, badgeStatus: e.target.value as BadgeStatus })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="pending">{t.adminPanel.badgePending}</option>
                      <option value="active">{t.adminPanel.badgeActive}</option>
                      <option value="expired">{t.adminPanel.badgeExpired}</option>
                    </select>
                  </div>

                  {editForm.badgeStatus === 'active' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        {t.adminPanel.badgeActiveUntilLabel}
                      </label>
                      <input
                        type="date"
                        value={editForm.badgeActiveUntil}
                        onChange={(e) =>
                          setEditForm({ ...editForm, badgeActiveUntil: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white tabular-nums"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {t.ext.adminPanel.verificationStageLabel}
                    </label>
                    <select
                      value={editForm.verificationStage}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          verificationStage: e.target.value as VerificationStage,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="pending_visit">{t.adminPanel.stagePendingVisit}</option>
                      <option value="docs_checked">{t.adminPanel.stageDocsChecked}</option>
                      <option value="gps_verified">{t.adminPanel.stageGpsVerified}</option>
                      <option value="approved">{t.adminPanel.stageApproved}</option>
                      <option value="rejected">{t.adminPanel.stageRejected}</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <label className="inline-flex items-center gap-2 font-bold text-[#0B2545] cursor-pointer py-2">
                      <input
                        type="checkbox"
                        checked={editForm.isActive}
                        onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                        className="rounded border-slate-300"
                      />
                      <span>{t.adminPanel.activeStateLabel}</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.ext.adminPanel.verificationNoteLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={400}
                    value={editForm.verificationNote || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, verificationNote: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditingEntity(null);
                    setEditForm(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {savingEdit
                    ? t.ext.adminPanel.savingEntityChangesBtn
                    : t.ext.adminPanel.saveEntityChangesBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ITEM 3 MODAL: Explicit Confirm Permanent Entity Deletion */}
      {deletingEntityTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl border border-red-200 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-[#0B2545]">
                  {t.ext.adminPanel.deleteEntityModalTitle}
                </h2>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  {t.ext.adminPanel.deleteEntityWarningBody}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 space-y-1">
              <strong className="text-sm text-red-950 block">{deletingEntityTarget.name}</strong>
              <span className="text-red-800 block">
                {ANGOLA_PROVINCES.find((p) => p.id === deletingEntityTarget.primaryProvinceId)
                  ?.name || deletingEntityTarget.primaryProvinceId}{' '}
                · {deletingEntityTarget.municipality || '—'}
              </span>
              {deletingEntityTarget.entityEmail && (
                <span className="text-red-800 block font-mono">
                  {deletingEntityTarget.entityEmail}
                </span>
              )}
              <span className="inline-block mt-1 px-2 py-0.5 rounded bg-white border border-red-200 text-[10px] font-bold text-red-700">
                {t.ext.adminPanel.deleteEntityPermanentBadge}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingEntityLoading}
                onClick={() => setDeletingEntityTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={deletingEntityLoading}
                onClick={async () => {
                  if (!deletingEntityTarget || deletingEntityLoading) return;
                  const targetId = deletingEntityTarget.id;
                  setDeletingEntityLoading(true);
                  try {
                    await deleteEntityByAdmin(targetId);
                    setSelectedEntityIds((prev) => prev.filter((id) => id !== targetId));
                    setDeletingEntityTarget(null);
                    showToast(t.ext.adminPanel.entityDeletedToast);
                  } catch (err) {
                    showErr(err);
                  } finally {
                    setDeletingEntityLoading(false);
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {deletingEntityLoading
                    ? t.ext.adminPanel.deletingEntityBtn
                    : t.ext.adminPanel.confirmDeleteEntityBtn}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ITEM 4 MODAL: Explicit Bulk Action Confirmation (Approve / Suspend / Grant Badge) */}
      {bulkConfirmModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#0B2545]">
                  {bulkConfirmModal.action === 'approve'
                    ? t.ext.adminPanel.bulkModalApproveTitle
                    : bulkConfirmModal.action === 'suspend'
                      ? t.ext.adminPanel.bulkModalSuspendTitle
                      : t.ext.adminPanel.bulkModalBadgeTitle}
                </h2>
                <p className="text-slate-600 mt-1">{t.ext.adminPanel.bulkModalConfirmDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => setBulkConfirmModal(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 divide-y divide-slate-200">
              {selectedEntityIds.map((id) => {
                const ent = entities.find((item) => item.id === id);
                if (!ent) return null;
                const gpsOk =
                  ent.hasValidGps && isValidAngolaCoordinates(ent.latitude, ent.longitude);
                return (
                  <div key={id} className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0B2545] truncate">{ent.name}</span>
                    {!gpsOk && bulkConfirmModal.action === 'grant_badge' && (
                      <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-bold shrink-0">
                        {t.ext.adminPanel.gpsPendingMapNotice}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {bulkConfirmModal.action === 'grant_badge' && (
              <div className="space-y-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                {selectedEntityIds.some((id) => {
                  const ent = entities.find((item) => item.id === id);
                  return !ent?.hasValidGps || !isValidAngolaCoordinates(ent?.latitude, ent?.longitude);
                }) && (
                  <p className="text-[11px] font-semibold text-rose-800">
                    {t.ext.adminPanel.bulkBadgeIneligibleWarning}
                  </p>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t.adminPanel.badgeActiveUntilLabel}
                  </label>
                  <input
                    type="date"
                    required
                    value={bulkConfirmModal.badgeUntil}
                    onChange={(e) =>
                      setBulkConfirmModal({
                        ...bulkConfirmModal,
                        badgeUntil: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white tabular-nums"
                  />
                </div>

                <label className="flex items-start gap-2 font-bold text-[#0B2545] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bulkConfirmModal.verificationConfirmed}
                    onChange={(e) =>
                      setBulkConfirmModal({
                        ...bulkConfirmModal,
                        verificationConfirmed: e.target.checked,
                      })
                    }
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>{t.ext.adminPanel.bulkBadgeAttestationLabel}</span>
                </label>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={bulkExecuting}
                onClick={() => setBulkConfirmModal(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={
                  bulkExecuting ||
                  (bulkConfirmModal.action === 'grant_badge' &&
                    !bulkConfirmModal.verificationConfirmed)
                }
                onClick={async () => {
                  if (!bulkConfirmModal || bulkExecuting) return;
                  setBulkExecuting(true);
                  try {
                    const res = await bulkUpdateEntities(selectedEntityIds, bulkConfirmModal.action, {
                      badgeActiveUntil: bulkConfirmModal.badgeUntil,
                      verificationConfirmed: bulkConfirmModal.verificationConfirmed,
                    });
                    setBulkSummary(res);
                    setSelectedEntityIds([]);
                    setBulkConfirmModal(null);
                    if (res.failed.length === 0) {
                      showToast(
                        `${t.ext.adminPanel.bulkResultSuccessPrefix} ${res.succeeded.length}`
                      );
                    }
                  } catch (err) {
                    showErr(err);
                  } finally {
                    setBulkExecuting(false);
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer disabled:opacity-60"
              >
                {bulkExecuting
                  ? t.ext.adminPanel.bulkExecutingBtn
                  : t.ext.adminPanel.bulkExecuteBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Phase B Item 8: Universal Command Palette (Ctrl+K / Cmd+K) */}
      <AdminCommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        isLevel1={isLevel1}
        entities={entities}
        tourists={touristsList}
        reports={moderationReports}
        categoryLabels={categoryLabelsMap}
        onSelectTab={(tab, anchorId) => {
          setActiveTab(tab);
          if (anchorId) {
            window.setTimeout(() => {
              document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 80);
          }
        }}
        onSelectEntity={(ent) => {
          jumpToEntityById(ent.id);
        }}
        onSelectTourist={(tr) => {
          setSelectedTourist(tr);
        }}
        onSelectReport={(rep) => {
          jumpToReportById(rep.id);
        }}
      />

      {/* Phase B Item 9: Trust Score Breakdown Modal */}
      <TrustScoreModal
        entity={entities.find((e) => e.id === trustModalEntityId) || null}
        breakdown={trustModalEntityId ? trustScoresByEntity[trustModalEntityId] || null : null}
        onClose={() => setTrustModalEntityId(null)}
      />

      {/* Real Tourist Quick-View Modal (from Command Palette) */}
      {selectedTourist && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedTourist(null)}
          role="dialog"
          aria-modal="true"
          aria-label={t.ext.adminPanel.touristQuickViewTitle}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0B2545] text-white flex items-center justify-between">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-orange-300">
                  {t.ext.adminPanel.touristQuickViewTitle}
                </div>
                <h3 className="text-base font-extrabold mt-0.5">
                  {formatAnonymizedName(selectedTourist.fullName, language) || selectedTourist.uid}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTourist(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5">
              {(() => {
                const missing = getMissingTouristProfileFields(selectedTourist);
                const isComplete = missing.length === 0;
                const nationalityLabel = selectedTourist.nationality
                  ? getNationalityLabel(
                      selectedTourist.nationality,
                      language,
                      selectedTourist.nationalityOther
                    )
                  : null;
                const originLabel = getOriginDisplayLabel(selectedTourist, language);
                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                      <span className="text-[11px] font-bold text-slate-500">
                        Estado do perfil
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          isComplete
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-900 border-amber-300'
                        }`}
                      >
                        {isComplete
                          ? 'Completo'
                          : `Incompleto (${missing.join(', ')})`}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] text-slate-500">{t.ext.adminPanel.touristVisitsLabel}</div>
                        <div className="text-lg font-extrabold text-[#0B2545] tabular-nums mt-0.5">
                          {selectedTourist.visitsCount ?? 0}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] text-slate-500">Nacionalidade</div>
                        <div className="font-bold text-[#0B2545] mt-1">
                          {nationalityLabel || selectedTourist.country || '—'}
                        </div>
                        {!nationalityLabel && selectedTourist.country && (
                          <div className="text-[9px] text-amber-700 mt-0.5">
                            Legado (texto livre)
                          </div>
                        )}
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] text-slate-500">Origem</div>
                        <div className="font-bold text-[#0B2545] mt-1">
                          {originLabel || '—'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] text-slate-500">{t.ext.adminPanel.touristLanguageLabel}</div>
                        <div className="font-bold text-[#0B2545] uppercase mt-1">
                          {selectedTourist.preferredLanguage || '—'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] text-slate-500">Com quem viaja</div>
                        <div className="font-bold text-[#0B2545] mt-1">
                          {selectedTourist.travelCompanion
                            ? getTravelCompanionLabel(selectedTourist.travelCompanion, language)
                            : '—'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] text-slate-500">{t.ext.adminPanel.touristGpsSharingLabel}</div>
                        <div className="font-bold text-[#0B2545] mt-1">
                          {selectedTourist.gpsSharingEnabled ? 'Ativo' : 'Desativado'}
                        </div>
                      </div>
                    </div>
                    {selectedTourist.travelerType && selectedTourist.travelerType.length > 0 && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] text-slate-500 mb-1.5">Tipo de turismo</div>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedTourist.travelerType.map((typeSlug) => (
                            <span
                              key={typeSlug}
                              className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-[#0B2545]"
                            >
                              {getTravelerTypeLabel(typeSlug, language)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div>
                        <span className="text-slate-500">UID:</span>{' '}
                        <span className="font-mono text-[11px] text-[#0B2545]">{selectedTourist.uid}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">{t.ext.adminPanel.touristCreatedLabel}:</span>{' '}
                        <span className="font-semibold text-[#0B2545]">
                          {formatTimestamp(selectedTourist.createdAt, numberLocale)}
                        </span>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      {t.ext.adminPanel.cmdTouristPrivacyNote}
                    </p>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Phase B Item 13: Deterministic Duplicate Warning Modal */}
      {duplicateReviewModal && (
        <DuplicateWarningModal
          mode={duplicateReviewModal.mode}
          candidateName={duplicateReviewModal.candidateName}
          matches={duplicateReviewModal.matches}
          submitting={creatingEntity || savingEdit}
          onCancel={() => setDuplicateReviewModal(null)}
          onConfirmProceed={() => {
            const overrideIds = duplicateReviewModal.matches.map((m) => m.entity.id);
            if (duplicateReviewModal.mode === 'create') {
              void executeCreateEntity(overrideIds);
            } else {
              void executeUpdateEntity(overrideIds);
            }
          }}
        />
      )}

      {/* Fase 1 (Confiança): Modal privado Admin L1/L2 para NIF, Alvará, dispensa justificada e capacidade */}
      {isLevel1Or2 && (
        <AdminComplianceModal
          entity={complianceModalEntity}
          onClose={() => setComplianceModalEntity(null)}
          onSave={async (entityId, payload) => {
            await updateEntityComplianceByAdmin(entityId, payload);
            showToast(
              language === 'en'
                ? 'Private fiscal/license verification saved.'
                : language === 'fr'
                  ? 'Vérification fiscale/licence enregistrée.'
                  : 'Dados fiscais/alvará guardados e registados em auditoria.'
            );
          }}
        />
      )}

      {/* Fase 1 (Confiança): Prévia e confirmação manual para mover alvarás expirados para EXPIRED_DOCUMENTS */}
      {isLevel1Or2 && (
        <ExpiredDocumentsPreviewModal
          isOpen={expiredPreviewModalOpen}
          candidates={expiredReconcileCandidates}
          onClose={() => setExpiredPreviewModalOpen(false)}
          onConfirm={async (entityIds) => {
            try {
              const res = await reconcileExpiredDocuments(entityIds);
              showToast(
                language === 'en'
                  ? `${res.updatedCount} entity(ies) moved to EXPIRED_DOCUMENTS (isActive preserved).`
                  : `${res.updatedCount} entidade(s) movida(s) para EXPIRED_DOCUMENTS (isActive preservado).`
              );
            } catch (err) {
              showErr(err);
            }
          }}
        />
      )}
    </div>
  );
};
