import { isValidAngolaCoordinates } from './geocoding';
import type {
  EntityCatalogItemDoc,
  EntityProfileDoc,
  EntityPromotionDoc,
  Language,
  PromotionPriceRuleType,
  PublicEntityDoc,
} from '../types';

// ==========================================
// Item 15: Checklist real de completude do perfil da entidade
// ==========================================

export type ChecklistTargetTab = 'public-content' | 'category' | 'gps';

export interface ProfileChecklistItem {
  id: string;
  label: string;
  detail: string;
  completed: boolean;
  targetTab: ChecklistTargetTab;
  ownerOnly: boolean;
}

export interface ProfileChecklistSummary {
  completedCount: number;
  totalCount: number;
  percent: number;
  items: ProfileChecklistItem[];
}

export function computeEntityProfileChecklist(
  entity: EntityProfileDoc,
  catalogItems: EntityCatalogItemDoc[],
  language: Language = 'pt'
): ProfileChecklistSummary {
  const hasCover = Boolean(entity.entrancePhotoUrl?.trim());
  const hasVideo = Boolean(entity.promoVideoUrl?.trim() || entity.houseVideoUrl?.trim());
  const hasBasePrice = Number(entity.basePriceAoa) > 0;

  const hasPt = Boolean(entity.descriptionPt?.trim());
  const hasEn = Boolean(entity.descriptionEn?.trim());
  const hasFr = Boolean(entity.descriptionFr?.trim());
  const descLangCount = (hasPt ? 1 : 0) + (hasEn ? 1 : 0) + (hasFr ? 1 : 0);
  const hasAllDescriptions = hasPt && hasEn && hasFr;

  const activeCatalogCount = catalogItems.filter((item) => item.isAvailable).length;
  const totalCatalogCount = catalogItems.length;
  const hasCatalogItem = totalCatalogCount > 0;

  const hasValidGps =
    entity.hasValidGps === true &&
    isValidAngolaCoordinates(entity.latitude, entity.longitude);

  const locale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';
  const copy = {
    pt: {
      coverLabel: 'Foto de capa da entidade',
      coverDone: 'Imagem definida',
      coverTodo: 'Adicione a foto principal de entrada',
      videoLabel: 'Vídeo promocional ou da casa',
      videoDone: 'Vídeo configurado',
      videoTodo: 'Envie um vídeo ou link válido',
      priceLabel: 'Preço base configurado (> 0 Kz)',
      priceTodo: 'Defina o preço base de referência',
      descLabel: 'Descrição nos 3 idiomas (PT, EN e FR)',
      langsWord: 'idiomas',
      catalogLabel: 'Pelo menos 1 item de catálogo',
      catalogDone: `${totalCatalogCount} item(ns) · ${activeCatalogCount} disponível(is)`,
      catalogTodo: 'Adicione um quarto, prato, excursão ou serviço',
      gpsLabel: 'Localização / GPS válido em Angola',
      gpsConfirmed: 'GPS confirmado pela equipa NHIMY',
      gpsPending: 'GPS definido (aguarda confirmação final)',
      gpsTodo: 'Marque as coordenadas reais da entidade',
    },
    en: {
      coverLabel: 'Entity cover photo',
      coverDone: 'Image set',
      coverTodo: 'Add the main entrance photo',
      videoLabel: 'Promo or venue video',
      videoDone: 'Video configured',
      videoTodo: 'Upload a video or valid link',
      priceLabel: 'Base price set (> 0 Kz)',
      priceTodo: 'Set your reference base price',
      descLabel: 'Description in 3 languages (PT, EN & FR)',
      langsWord: 'languages',
      catalogLabel: 'At least 1 catalog item',
      catalogDone: `${totalCatalogCount} item(s) · ${activeCatalogCount} available`,
      catalogTodo: 'Add a room, dish, tour, or service',
      gpsLabel: 'Valid GPS location in Angola',
      gpsConfirmed: 'GPS confirmed by NHIMY team',
      gpsPending: 'GPS set (awaiting final confirmation)',
      gpsTodo: 'Pin the real coordinates of your entity',
    },
    fr: {
      coverLabel: 'Photo de couverture de l’entité',
      coverDone: 'Image définie',
      coverTodo: 'Ajoutez la photo principale d’entrée',
      videoLabel: 'Vidéo promotionnelle ou de présentation',
      videoDone: 'Vidéo configurée',
      videoTodo: 'Ajoutez une vidéo ou un lien valide',
      priceLabel: 'Prix de base défini (> 0 Kz)',
      priceTodo: 'Définissez le prix de base de référence',
      descLabel: 'Description en 3 langues (PT, EN et FR)',
      langsWord: 'langues',
      catalogLabel: 'Au moins 1 élément au catalogue',
      catalogDone: `${totalCatalogCount} élément(s) · ${activeCatalogCount} disponible(s)`,
      catalogTodo: 'Ajoutez une chambre, un plat, une excursion ou un service',
      gpsLabel: 'Localisation / GPS valide en Angola',
      gpsConfirmed: 'GPS confirmé par l’équipe NHIMY',
      gpsPending: 'GPS défini (en attente de confirmation finale)',
      gpsTodo: 'Placez les coordonnées réelles de l’entité',
    },
  }[language];

  const items: ProfileChecklistItem[] = [
    {
      id: 'cover_photo',
      label: copy.coverLabel,
      detail: hasCover ? copy.coverDone : copy.coverTodo,
      completed: hasCover,
      targetTab: 'public-content',
      ownerOnly: true,
    },
    {
      id: 'promo_video',
      label: copy.videoLabel,
      detail: hasVideo ? copy.videoDone : copy.videoTodo,
      completed: hasVideo,
      targetTab: 'public-content',
      ownerOnly: true,
    },
    {
      id: 'base_price',
      label: copy.priceLabel,
      detail: hasBasePrice
        ? `${Number(entity.basePriceAoa).toLocaleString(locale)} Kz`
        : copy.priceTodo,
      completed: hasBasePrice,
      targetTab: 'public-content',
      ownerOnly: true,
    },
    {
      id: 'descriptions_3_langs',
      label: copy.descLabel,
      detail: `${descLangCount}/3 ${copy.langsWord} · PT ${hasPt ? '✓' : '—'} · EN ${hasEn ? '✓' : '—'} · FR ${hasFr ? '✓' : '—'}`,
      completed: hasAllDescriptions,
      targetTab: 'public-content',
      ownerOnly: true,
    },
    {
      id: 'catalog_item',
      label: copy.catalogLabel,
      detail: hasCatalogItem ? copy.catalogDone : copy.catalogTodo,
      completed: hasCatalogItem,
      targetTab: 'category',
      ownerOnly: false,
    },
    {
      id: 'valid_gps',
      label: copy.gpsLabel,
      detail: hasValidGps
        ? entity.gpsConfirmedByAdmin
          ? copy.gpsConfirmed
          : copy.gpsPending
        : copy.gpsTodo,
      completed: hasValidGps,
      targetTab: 'gps',
      ownerOnly: true,
    },
  ];

  const completedCount = items.filter((item) => item.completed).length;
  const totalCount = items.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return {
    completedCount,
    totalCount,
    percent,
    items,
  };
}

// ==========================================
// Item 17: Insights Comparativos Agregados & Anónimos (Zero PII)
// ==========================================

export const MIN_PEER_SAMPLE_SIZE = 3;

export interface ComparativeInsightsResult {
  peerCount: number;
  sufficientSample: boolean;
  // Base price comparison (only peers with basePriceAoa > 0)
  priceSampleSize: number;
  avgPeerPriceAoa: number | null;
  minPeerPriceAoa: number | null;
  maxPeerPriceAoa: number | null;
  entityPriceAoa: number;
  // Response time comparison (only peers with real chat responses)
  responseSampleSize: number;
  avgPeerResponseMinutes: number | null;
  entityAvgResponseMinutes: number | null;
  // Completeness score (0-100 across 5 public listing criteria)
  avgPeerCompletenessPct: number | null;
  entityCompletenessPct: number;
  // Verified badge share across active peers
  verifiedPeersPct: number | null;
}

function computePublicListingCompleteness(docData: {
  entrancePhotoUrl?: string;
  promoVideoUrl?: string;
  houseVideoUrl?: string;
  basePriceAoa?: number;
  descriptionPt?: string;
  descriptionEn?: string;
  descriptionFr?: string;
  hasValidGps?: boolean;
  latitude?: number;
  longitude?: number;
}): number {
  let score = 0;
  if (docData.entrancePhotoUrl?.trim()) score += 1;
  if (docData.promoVideoUrl?.trim() || docData.houseVideoUrl?.trim()) score += 1;
  if (Number(docData.basePriceAoa) > 0) score += 1;
  if (
    docData.descriptionPt?.trim() &&
    docData.descriptionEn?.trim() &&
    docData.descriptionFr?.trim()
  ) {
    score += 1;
  }
  if (
    docData.hasValidGps === true &&
    isValidAngolaCoordinates(Number(docData.latitude), Number(docData.longitude))
  ) {
    score += 1;
  }
  return Math.round((score / 5) * 100);
}

export function computeAnonymousComparativeInsights(
  entity: EntityProfileDoc,
  categoryPublicDocs: PublicEntityDoc[]
): ComparativeInsightsResult {
  // Strictly aggregate peers in the same category and province, excluding self
  const peers = categoryPublicDocs.filter(
    (p) =>
      p.id !== entity.id &&
      p.isActive !== false &&
      p.primaryProvinceId === entity.primaryProvinceId
  );

  const peerCount = peers.length;
  const sufficientSample = peerCount >= MIN_PEER_SAMPLE_SIZE;

  const entityPriceAoa = Math.max(0, Number(entity.basePriceAoa) || 0);
  const entityAvgResponseMinutes =
    (entity.responseCount || 0) > 0 && typeof entity.avgResponseMinutes === 'number'
      ? Math.round(entity.avgResponseMinutes)
      : null;
  const entityCompletenessPct = computePublicListingCompleteness(entity);

  if (!sufficientSample) {
    return {
      peerCount,
      sufficientSample: false,
      priceSampleSize: 0,
      avgPeerPriceAoa: null,
      minPeerPriceAoa: null,
      maxPeerPriceAoa: null,
      entityPriceAoa,
      responseSampleSize: 0,
      avgPeerResponseMinutes: null,
      entityAvgResponseMinutes,
      avgPeerCompletenessPct: null,
      entityCompletenessPct,
      verifiedPeersPct: null,
    };
  }

  const validPrices = peers
    .map((p) => Number(p.basePriceAoa))
    .filter((v) => Number.isFinite(v) && v > 0);
  const priceSampleSize = validPrices.length;
  const hasPriceSample = priceSampleSize >= MIN_PEER_SAMPLE_SIZE;

  const validResponses = peers
    .filter(
      (p) =>
        (Number(p.responseCount) || 0) > 0 &&
        typeof p.avgResponseMinutes === 'number' &&
        Number.isFinite(p.avgResponseMinutes) &&
        p.avgResponseMinutes >= 0
    )
    .map((p) => Number(p.avgResponseMinutes));
  const responseSampleSize = validResponses.length;
  const hasResponseSample = responseSampleSize >= MIN_PEER_SAMPLE_SIZE;

  const completenessScores = peers.map((p) => computePublicListingCompleteness(p));
  const avgPeerCompletenessPct = Math.round(
    completenessScores.reduce((sum, n) => sum + n, 0) / peerCount
  );

  const verifiedCount = peers.filter((p) => p.badgeStatus === 'active').length;
  const verifiedPeersPct = Math.round((verifiedCount / peerCount) * 100);

  return {
    peerCount,
    sufficientSample: true,
    priceSampleSize,
    avgPeerPriceAoa: hasPriceSample
      ? Math.round(validPrices.reduce((sum, v) => sum + v, 0) / priceSampleSize)
      : null,
    minPeerPriceAoa: hasPriceSample ? Math.min(...validPrices) : null,
    maxPeerPriceAoa: hasPriceSample ? Math.max(...validPrices) : null,
    entityPriceAoa,
    responseSampleSize,
    avgPeerResponseMinutes: hasResponseSample
      ? Math.round(validResponses.reduce((sum, v) => sum + v, 0) / responseSampleSize)
      : null,
    entityAvgResponseMinutes,
    avgPeerCompletenessPct,
    entityCompletenessPct,
    verifiedPeersPct,
  };
}

// ==========================================
// Item 19: Cálculos de Promoções & Sazonalidade no Calendário
// ==========================================

export const MAX_PROMOTION_APPLY_DAYS = 62;

export function computePromotionPrice(
  basePriceAoa: number,
  ruleType: PromotionPriceRuleType,
  ruleValue: number
): number {
  const base = Math.max(0, Number(basePriceAoa) || 0);
  const val = Math.max(0, Number(ruleValue) || 0);

  if (ruleType === 'fixed_price') {
    return Math.round(val);
  }
  if (ruleType === 'percent_discount') {
    const pct = Math.min(95, val);
    return Math.max(0, Math.round(base * (1 - pct / 100)));
  }
  // percent_surcharge
  const pct = Math.min(500, val);
  return Math.round(base * (1 + pct / 100));
}

export function formatPromotionRuleSummary(
  promo: Pick<EntityPromotionDoc, 'priceRuleType' | 'ruleValue'>,
  language: Language = 'pt'
): string {
  const locale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';
  const labels = {
    pt: { fixed: 'fixo', discount: 'desconto', surcharge: 'acréscimo' },
    en: { fixed: 'fixed', discount: 'discount', surcharge: 'surcharge' },
    fr: { fixed: 'fixe', discount: 'remise', surcharge: 'supplément' },
  }[language];

  if (promo.priceRuleType === 'fixed_price') {
    return `${Math.round(promo.ruleValue).toLocaleString(locale)} Kz ${labels.fixed}`;
  }
  if (promo.priceRuleType === 'percent_discount') {
    return `-${Math.round(promo.ruleValue)}% ${labels.discount}`;
  }
  return `+${Math.round(promo.ruleValue)}% ${labels.surcharge}`;
}

export function expandDateRangeIso(
  startDate: string,
  endDate: string,
  maxDays = MAX_PROMOTION_APPLY_DAYS
): { dates: string[]; error?: string } {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!datePattern.test(startDate) || !datePattern.test(endDate)) {
    return { dates: [], error: 'Datas inválidas (use o formato AAAA-MM-DD).' };
  }
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { dates: [], error: 'Datas inválidas.' };
  }
  if (end.getTime() < start.getTime()) {
    return { dates: [], error: 'A data final não pode ser anterior à data inicial.' };
  }

  const dates: string[] = [];
  const cursor = new Date(start.getTime());
  while (cursor.getTime() <= end.getTime()) {
    if (dates.length >= maxDays) {
      return {
        dates: [],
        error: `O intervalo máximo por aplicação é de ${maxDays} dias.`,
      };
    }
    dates.push(cursor.toISOString().split('T')[0]);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return { dates };
}

// ==========================================
// Item 20: Notificações em Tempo Real (Exclusivamente dados reais)
// ==========================================

export interface EntityNotificationItem {
  id: string;
  kind:
    | 'badge_active'
    | 'badge_expiring'
    | 'badge_expired'
    | 'gps_confirmed'
    | 'gps_invalid'
    | 'booking_new'
    | 'review_new'
    | 'guide_request';
  severity: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  message: string;
  timestampLabel: string;
  sortKey: number;
  targetTab: 'overview' | 'gps' | 'bookings' | 'reviews';
  ownerOnly: boolean;
}

const BOOKING_NEW_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
const BADGE_EXPIRING_DAYS = 30;

function parseIsoDateMs(dateStr?: string): number {
  if (!dateStr) return 0;
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const parsed = Date.parse(`${trimmed.slice(0, 10)}T12:00:00Z`);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function buildEntityNotifications(params: {
  entity: EntityProfileDoc;
  bookings: Array<{
    id: string;
    touristName: string;
    serviceName: string;
    status: string;
    checkInDate: string;
    createdDate: string;
  }>;
  reviews: Array<{
    id: string;
    touristName: string;
    serviceName?: string;
    rating: number;
    stayDate?: string;
    comment: string;
  }>;
  isStaffMember: boolean;
  openGuideRequestsCount?: number;
  nowMs?: number;
  language?: Language;
}): EntityNotificationItem[] {
  const { entity, bookings, reviews, isStaffMember, openGuideRequestsCount = 0, language = 'pt' } = params;
  const nowMs = params.nowMs ?? Date.now();
  const items: EntityNotificationItem[] = [];

  const copy = {
    pt: {
      expTitle: 'Selo de qualidade a expirar',
      expToday: (d?: string) => `O seu selo de verificação expira hoje (${d}).`,
      expIn: (days: number, d?: string) => `O seu selo de verificação expira em ${days} dia(s) (${d}).`,
      soon: 'Em breve',
      activeTitle: 'Selo de qualidade ativo',
      activeUntil: (d: string) => `A entidade possui selo de verificação ativo até ${d}.`,
      activePlain: 'A entidade possui selo de qualidade ativo.',
      activeLabel: 'Ativo',
      expiredTitle: 'Selo expirado ou suspenso',
      expiredWithDate: (d: string) => `O selo de verificação deixou de estar ativo (validade registada: ${d}).`,
      expiredPlain: 'O selo de verificação está expirado ou suspenso pela equipa NHIMY.',
      actionNeeded: 'Ação necessária',
      gpsOkTitle: 'Verificação GPS validada',
      gpsOkMsg: (lat: string, lng: string) => `Coordenadas confirmadas pela equipa NHIMY (${lat}, ${lng}).`,
      validated: 'Validado',
      gpsBadTitle: 'Localização GPS pendente ou inválida',
      gpsBadMsg: 'Atualize o pino GPS dentro de Angola para manter a visibilidade pública e a verificação ativa.',
      pending: 'Pendente',
      bkPendingTitle: 'Nova reserva pendente',
      bkNewTitle: 'Reserva recebida',
      revTitle: (r: string) => `Nova avaliação (${r}/5)`,
      published: 'Publicada',
    },
    en: {
      expTitle: 'Quality badge expiring soon',
      expToday: (d?: string) => `Your verification badge expires today (${d}).`,
      expIn: (days: number, d?: string) => `Your verification badge expires in ${days} day(s) (${d}).`,
      soon: 'Soon',
      activeTitle: 'Quality badge active',
      activeUntil: (d: string) => `This entity has an active verification badge until ${d}.`,
      activePlain: 'This entity has an active quality badge.',
      activeLabel: 'Active',
      expiredTitle: 'Badge expired or suspended',
      expiredWithDate: (d: string) => `The verification badge is no longer active (recorded validity: ${d}).`,
      expiredPlain: 'The verification badge is expired or suspended by the NHIMY team.',
      actionNeeded: 'Action required',
      gpsOkTitle: 'GPS verification confirmed',
      gpsOkMsg: (lat: string, lng: string) => `Coordinates confirmed by the NHIMY team (${lat}, ${lng}).`,
      validated: 'Verified',
      gpsBadTitle: 'GPS location pending or invalid',
      gpsBadMsg: 'Update the GPS pin inside Angola to keep public visibility and active verification.',
      pending: 'Pending',
      bkPendingTitle: 'New pending booking',
      bkNewTitle: 'Booking received',
      revTitle: (r: string) => `New review (${r}/5)`,
      published: 'Published',
    },
    fr: {
      expTitle: 'Label de qualité bientôt expiré',
      expToday: (d?: string) => `Votre label de vérification expire aujourd’hui (${d}).`,
      expIn: (days: number, d?: string) => `Votre label de vérification expire dans ${days} jour(s) (${d}).`,
      soon: 'Bientôt',
      activeTitle: 'Label de qualité actif',
      activeUntil: (d: string) => `L’entité dispose d’un label de vérification actif jusqu’au ${d}.`,
      activePlain: 'L’entité dispose d’un label de qualité actif.',
      activeLabel: 'Actif',
      expiredTitle: 'Label expiré ou suspendu',
      expiredWithDate: (d: string) => `Le label de vérification n’est plus actif (validité enregistrée : ${d}).`,
      expiredPlain: 'Le label de vérification est expiré ou suspendu par l’équipe NHIMY.',
      actionNeeded: 'Action requise',
      gpsOkTitle: 'Vérification GPS validée',
      gpsOkMsg: (lat: string, lng: string) => `Coordonnées confirmées par l’équipe NHIMY (${lat}, ${lng}).`,
      validated: 'Validé',
      gpsBadTitle: 'Position GPS en attente ou invalide',
      gpsBadMsg: 'Mettez à jour le repère GPS en Angola pour conserver la visibilité publique et la vérification active.',
      pending: 'En attente',
      bkPendingTitle: 'Nouvelle réservation en attente',
      bkNewTitle: 'Réservation reçue',
      revTitle: (r: string) => `Nouvel avis (${r}/5)`,
      published: 'Publié',
    },
  }[language];

  // Owner-only governance notifications (badge & GPS verification)
  if (!isStaffMember) {
    if (entity.badgeStatus === 'active') {
      const expMs = parseIsoDateMs(entity.badgeActiveUntil);
      const daysUntil = expMs > 0 ? Math.ceil((expMs - nowMs) / (24 * 60 * 60 * 1000)) : null;

      if (daysUntil !== null && daysUntil >= 0 && daysUntil <= BADGE_EXPIRING_DAYS) {
        items.push({
          id: `badge_expiring_${entity.badgeActiveUntil || 'soon'}`,
          kind: 'badge_expiring',
          severity: 'warning',
          title: copy.expTitle,
          message:
            daysUntil === 0
              ? copy.expToday(entity.badgeActiveUntil)
              : copy.expIn(daysUntil, entity.badgeActiveUntil),
          timestampLabel: entity.badgeActiveUntil || copy.soon,
          sortKey: nowMs + 5000,
          targetTab: 'overview',
          ownerOnly: true,
        });
      } else {
        items.push({
          id: `badge_active_${entity.badgeActiveUntil || 'active'}`,
          kind: 'badge_active',
          severity: 'success',
          title: copy.activeTitle,
          message: entity.badgeActiveUntil
            ? copy.activeUntil(entity.badgeActiveUntil)
            : copy.activePlain,
          timestampLabel: entity.badgeActiveUntil || copy.activeLabel,
          sortKey: nowMs - 1000,
          targetTab: 'overview',
          ownerOnly: true,
        });
      }
    } else if (entity.badgeStatus === 'expired') {
      items.push({
        id: `badge_expired_${entity.badgeActiveUntil || 'expired'}`,
        kind: 'badge_expired',
        severity: 'danger',
        title: copy.expiredTitle,
        message: entity.badgeActiveUntil
          ? copy.expiredWithDate(entity.badgeActiveUntil)
          : copy.expiredPlain,
        timestampLabel: entity.badgeActiveUntil || copy.actionNeeded,
        sortKey: nowMs + 6000,
        targetTab: 'overview',
        ownerOnly: true,
      });
    }

    const validCoords = isValidAngolaCoordinates(entity.latitude, entity.longitude);
    if (entity.hasValidGps === true && validCoords && entity.gpsConfirmedByAdmin === true) {
      items.push({
        id: `gps_confirmed_${entity.latitude.toFixed(4)}_${entity.longitude.toFixed(4)}`,
        kind: 'gps_confirmed',
        severity: 'success',
        title: copy.gpsOkTitle,
        message: copy.gpsOkMsg(entity.latitude.toFixed(4), entity.longitude.toFixed(4)),
        timestampLabel: copy.validated,
        sortKey: nowMs - 2000,
        targetTab: 'gps',
        ownerOnly: true,
      });
    } else if (entity.hasValidGps === false || !validCoords) {
      items.push({
        id: `gps_invalid_${entity.hasValidGps === false ? 'false' : 'coords'}`,
        kind: 'gps_invalid',
        severity: 'warning',
        title: copy.gpsBadTitle,
        message: copy.gpsBadMsg,
        timestampLabel: copy.pending,
        sortKey: nowMs + 4000,
        targetTab: 'gps',
        ownerOnly: true,
      });
    }
  }

  // Operational notifications: pending or recent bookings (visible to owner & active staff)
  const relevantBookings = bookings
    .filter((b) => {
      if (b.status === 'pending') return true;
      const createdMs = parseIsoDateMs(b.createdDate);
      return createdMs > 0 && nowMs - createdMs <= BOOKING_NEW_WINDOW_MS;
    })
    .sort((a, b) => (b.createdDate || '').localeCompare(a.createdDate || ''))
    .slice(0, 15);

  for (const bk of relevantBookings) {
    const bkMs = parseIsoDateMs(bk.createdDate) || nowMs - 10_000;
    const isPending = bk.status === 'pending';
    items.push({
      id: `booking_new_${bk.id}`,
      kind: 'booking_new',
      severity: isPending ? 'warning' : 'info',
      title: isPending ? copy.bkPendingTitle : copy.bkNewTitle,
      message: `${bk.touristName} · ${bk.serviceName} (${bk.checkInDate || bk.createdDate}).`,
      timestampLabel: bk.createdDate || bk.checkInDate || '',
      sortKey: isPending ? bkMs + 3000 : bkMs,
      targetTab: 'bookings',
      ownerOnly: false,
    });
  }

  // Operational notifications: published reviews (visible to owner & active staff)
  const sortedReviews = [...reviews]
    .sort((a, b) => (b.stayDate || '').localeCompare(a.stayDate || ''))
    .slice(0, 15);

  for (const rev of sortedReviews) {
    const revMs = parseIsoDateMs(rev.stayDate) || nowMs - 20_000;
    items.push({
      id: `review_new_${rev.id}`,
      kind: 'review_new',
      severity: rev.rating <= 2 ? 'warning' : 'info',
      title: copy.revTitle(rev.rating.toFixed(1)),
      message: `${rev.touristName}${rev.serviceName ? ` · ${rev.serviceName}` : ''}: "${rev.comment.slice(0, 90)}${rev.comment.length > 90 ? '…' : ''}"`,
      timestampLabel: rev.stayDate || copy.published,
      sortKey: revMs,
      targetTab: 'reviews',
      ownerOnly: false,
    });
  }

  // Operational notification: open guide requests in this guide's province (zero fan-out)
  if (entity.category === 'guias' && openGuideRequestsCount > 0) {
    items.push({
      id: `guide_requests_open_${openGuideRequestsCount}`,
      kind: 'guide_request',
      severity: 'info',
      title:
        language === 'en'
          ? `${openGuideRequestsCount} open guide request(s)`
          : language === 'fr'
            ? `${openGuideRequestsCount} demande(s) de guide ouverte(s)`
            : `${openGuideRequestsCount} pedido(s) de guia aberto(s)`,
      message:
        language === 'en'
          ? 'Tourists in your province sent new guide contact requests.'
          : language === 'fr'
            ? 'Des touristes de votre province ont envoyé des demandes de guide.'
            : 'Turistas na sua província enviaram pedidos de contacto para guia.',
      timestampLabel:
        language === 'en' ? 'Open' : language === 'fr' ? 'Ouvert' : 'Aberto',
      sortKey: nowMs + 4500,
      targetTab: 'overview',
      ownerOnly: false,
    });
  }

  return items.sort((a, b) => b.sortKey - a.sortKey).slice(0, 35);
}

// ==========================================
// Item 22: Exportação CSV (UTF-8 BOM) & PDF real
// ==========================================

export function csvEscapeSafe(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  // Neutralize spreadsheet formula injection on untrusted text values
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function downloadUtf8CsvWithBom(fileName: string, rows: Array<Array<unknown>>): void {
  const content = `\uFEFF${rows.map((r) => r.map(csvEscapeSafe).join(';')).join('\r\n')}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugifyExportFileName(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'entidade'
  );
}

export interface BookingExportRow {
  id: string;
  createdDate: string;
  touristName: string;
  touristCountry: string;
  serviceName: string;
  checkInDate: string;
  checkOutDate: string;
  statusLabel: string;
  status: string;
  totalAoa?: number;
  paymentMethodLabel?: string;
  receiptReference?: string;
}

export interface ReviewExportRow {
  id: string;
  stayDate: string;
  touristName: string;
  serviceName: string;
  rating: number;
  cleanliness?: number;
  service?: number;
  location?: number;
  value?: number;
  comment: string;
  replyText: string;
  repliedAt: string;
}

export function buildBookingsCsvRows(
  rows: BookingExportRow[],
  isStaffMember: boolean,
  language: Language = 'pt'
): Array<Array<unknown>> {
  const headersByLang = {
    pt: {
      base: [
        'ID Reserva',
        'Data Criação',
        'Turista',
        'País',
        'Serviço',
        'Check-in',
        'Check-out',
        'Estado',
      ],
      financial: ['Valor (Kz)', 'Método de Pagamento', 'Ref. Comprovativo'],
    },
    en: {
      base: [
        'Booking ID',
        'Created Date',
        'Tourist',
        'Country',
        'Service',
        'Check-in',
        'Check-out',
        'Status',
      ],
      financial: ['Amount (Kz)', 'Payment Method', 'Receipt Ref.'],
    },
    fr: {
      base: [
        'ID Réservation',
        'Date Création',
        'Touriste',
        'Pays',
        'Service',
        'Arrivée',
        'Départ',
        'Statut',
      ],
      financial: ['Montant (Kz)', 'Méthode de Paiement', 'Réf. Justificatif'],
    },
  }[language];
  const header = isStaffMember
    ? headersByLang.base
    : [...headersByLang.base, ...headersByLang.financial];

  const dataRows = rows.map((r) =>
    isStaffMember
      ? [
          r.id,
          r.createdDate,
          r.touristName,
          r.touristCountry,
          r.serviceName,
          r.checkInDate,
          r.checkOutDate,
          r.statusLabel,
        ]
      : [
          r.id,
          r.createdDate,
          r.touristName,
          r.touristCountry,
          r.serviceName,
          r.checkInDate,
          r.checkOutDate,
          r.statusLabel,
          Number(r.totalAoa) || 0,
          r.paymentMethodLabel || '',
          r.receiptReference || '',
        ]
  );

  return [header, ...dataRows];
}

export function buildReviewsCsvRows(
  rows: ReviewExportRow[],
  language: Language = 'pt'
): Array<Array<unknown>> {
  const header = {
    pt: [
      'ID Avaliação',
      'Data Estadia',
      'Turista',
      'Serviço',
      'Nota Global (1-5)',
      'Limpeza',
      'Atendimento',
      'Localização',
      'Preço Justo',
      'Comentário',
      'Resposta da Entidade',
      'Data Resposta',
    ],
    en: [
      'Review ID',
      'Stay Date',
      'Tourist',
      'Service',
      'Overall Rating (1-5)',
      'Cleanliness',
      'Service Rating',
      'Location',
      'Fair Value',
      'Comment',
      'Entity Reply',
      'Reply Date',
    ],
    fr: [
      'ID Avis',
      'Date Séjour',
      'Touriste',
      'Service',
      'Note Globale (1-5)',
      'Propreté',
      'Accueil',
      'Emplacement',
      'Rapport Qualité/Prix',
      'Commentaire',
      'Réponse de l’Entité',
      'Date Réponse',
    ],
  }[language];

  const dataRows = rows.map((r) => [
    r.id,
    r.stayDate,
    r.touristName,
    r.serviceName,
    r.rating.toFixed(1),
    r.cleanliness ?? '',
    r.service ?? '',
    r.location ?? '',
    r.value ?? '',
    r.comment,
    r.replyText,
    r.repliedAt,
  ]);

  return [header, ...dataRows];
}

export function isOfflineOrWeakNetworkError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }
  const code = String((err as { code?: string })?.code || '').toLowerCase();
  const msg = String((err as { message?: string })?.message || '').toLowerCase();
  return (
    code.includes('unavailable') ||
    code.includes('deadline-exceeded') ||
    msg.includes('network') ||
    msg.includes('offline') ||
    msg.includes('timeout') ||
    msg.includes('failed to fetch')
  );
}

export async function withNetworkTimeout<T>(promise: Promise<T>, timeoutMs = 15000): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('NETWORK_OFFLINE');
  }
  let timer: number | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = window.setTimeout(() => reject(new Error('NETWORK_TIMEOUT')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      window.clearTimeout(timer);
    }
  }
}

export async function downloadEntityPdfExport(params: {
  idToken: string;
  exportType: 'bookings' | 'reviews';
  entityName: string;
  periodLabel: string;
  filterSummary: string;
  isStaffExport: boolean;
  bookings?: BookingExportRow[];
  reviews?: ReviewExportRow[];
}): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('NETWORK_OFFLINE');
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch('/api/entity/export-pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        exportType: params.exportType,
        entityName: params.entityName,
        periodLabel: params.periodLabel,
        filterSummary: params.filterSummary,
        isStaffExport: params.isStaffExport,
        bookings: params.bookings,
        reviews: params.reviews,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || `HTTP_${res.status}`);
    }

    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const fileName =
      match?.[1] ||
      `nhimy-${slugifyExportFileName(params.entityName)}-${params.exportType}-${new Date()
        .toISOString()
        .slice(0, 10)}.pdf`;

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      throw new Error('NETWORK_TIMEOUT');
    }
    throw err;
  } finally {
    window.clearTimeout(timeout);
  }
}

