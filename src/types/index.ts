export type Language = 'pt' | 'en' | 'fr';

export type CategorySlug = 
  | 'hoteis' 
  | 'alojamentos' 
  | 'guias' 
  | 'restaurantes' 
  | 'transportes_experiencias'
  | 'saude';

export type HealthSubcategory =
  | 'hospital_clinica'
  | 'farmacia'
  | 'dentista'
  | 'otica'
  | 'ambulancia';

export type TransportServiceType = 'transporte_experiencia' | 'combustivel';

export interface CategoryItem {
  id: number;
  slug: CategorySlug;
  icon: string;
  nameKey: string;
  descKey: string;
}

export interface DayItinerary {
  morning: {
    title: string;
    description: string;
    activityType: string;
  };
  afternoon: {
    title: string;
    description: string;
    activityType: string;
  };
  evening: {
    title: string;
    description: string;
    activityType: string;
  };
}

export interface ProvinceItem {
  id: string;
  name: string;
  capital: string;
  region: 'Norte' | 'Centro' | 'Sul' | 'Leste';
  tagline: string;
  imageUrl?: string;
  entitiesCount: number; // Stored count directly from DB
  hotelsCount: number;
  housesCount: number;
  guidesCount: number;
  restaurantsCount: number;
  transportsCount: number;
  healthCount?: number;
  descriptionKey: string;
  highlights: string[];
  suggestedItinerary: DayItinerary;
  centerCoordinates: {
    latitude: number;
    longitude: number;
  };
}

export interface BaseEntity {
  id: string;
  name: string;
  category: CategorySlug;
  provinceId: string;
  isPrimaryProvince: boolean;
  municipality: string;
  referencePoint: string;
  entrancePhotoUrl: string;
  verifiedBadge: boolean;
  rating: number; // 0 if unrated
  reviewsCount: number;
  hasGps: boolean;
  latitude: number;
  longitude: number;
}

export interface HotelEntity extends BaseEntity {
  category: 'hoteis';
  priceAoa: number;
  stars?: number;
  amenities: string[];
  checkInTime: string;
  checkOutTime: string;
}

export interface HouseEntity extends BaseEntity {
  category: 'alojamentos';
  pricePerDayAoa: number;
  guestCapacity: number;
  houseType: string;
}

export interface GuideEntity extends BaseEntity {
  category: 'guias';
  guideName: string;
  age: number;
  languages: string[];
  coverageZones: string[];
  specialty: string;
  dailyRateAoa: number;
}

export interface RestaurantEntity extends BaseEntity {
  category: 'restaurantes';
  dishOfDayName: string;
  dishOfDayPhotoUrl: string;
  dishOfDayPriceAoa: number;
  cuisineType: string;
  openingHours: string;
}

export interface TransportEntity extends BaseEntity {
  category: 'transportes_experiencias';
  transportServiceType?: TransportServiceType;
  fuelTypesAvailable?: string[];
  fuelOpen24h?: boolean;
  openingHours?: string;
  experienceTitle: string;
  driverOrLeaderName: string;
  vehicleOrActivityType: string;
  priceAoa: number;
  duration: string;
  capacity: string;
}

export interface HealthEntity extends BaseEntity {
  category: 'saude';
  healthSubcategory: HealthSubcategory;
  openingHours: string;
  specialties: string[];
  emergency24h: boolean;
  nightDuty24h: boolean;
  deliveryAvailable: boolean;
  opticalServices: string[];
  ambulanceVehicleType: string;
  ambulanceEquipment: string[];
  coverageZones: string[];
  pricePerCallAoa: number;
  pricePerKmAoa: number;
}

export type ProvinceEntity = 
  | HotelEntity 
  | HouseEntity 
  | GuideEntity 
  | RestaurantEntity 
  | TransportEntity
  | HealthEntity;

export interface VerifiedEntity {
  id: string;
  name: string;
  category: CategorySlug;
  province: string;
  municipality: string;
  referencePoint: string;
  entrancePhotoUrl: string;
  verifiedBadge: boolean;
  rating: number; // 0 if unrated
  reviewsCount: number;
  priceEstimateAoa: number;
  priceUnitKey: string;
  hasGps: boolean;
  latitude: number;
  longitude: number;
  ownerUid?: string;
  avgResponseMinutes?: number | null;
  responseCount?: number;
}

// ==========================================
// Tela 3: Página Individual da Entidade
// ==========================================

export type AvailabilityStatus = 'available' | 'limited' | 'occupied';

export interface CalendarDaySlot {
  date: string; // YYYY-MM-DD
  dayNumber: number;
  status: AvailabilityStatus;
}

export interface HotelRoomItem {
  id: string;
  name: { pt: string; en: string; fr: string };
  photoUrl: string;
  hasVideoPreview: boolean;
  pricePerNightAoa: number;
  capacity: number;
  isAvailable: boolean;
  bedType: { pt: string; en: string; fr: string };
}

export interface HotelExtraService {
  id: string;
  label: { pt: string; en: string; fr: string };
  included: boolean;
  priceAoa?: number;
}

export interface HouseRentalOption {
  id: string;
  title: { pt: string; en: string; fr: string };
  description: { pt: string; en: string; fr: string };
  photoUrl: string;
  pricePerDayAoa: number;
  guests: number;
  bedrooms: number;
  isFullHouse: boolean;
  isAvailable: boolean;
}

export interface GuideExcursionItem {
  id: string;
  title: { pt: string; en: string; fr: string };
  description: { pt: string; en: string; fr: string };
  photoUrl: string;
  hasVideoPreview: boolean;
  priceAoa: number;
  duration: { pt: string; en: string; fr: string };
  gpsPoint: {
    label: string;
    latitude: number;
    longitude: number;
  };
}

export interface RestaurantDishItem {
  id: string;
  name: { pt: string; en: string; fr: string };
  description: { pt: string; en: string; fr: string };
  photoUrl?: string; // Strict rule: dishes without a photo are hidden from the public menu
  priceAoa: number;
  categoryLabel: { pt: string; en: string; fr: string };
}

export interface TransportExperiencePackage {
  id: string;
  title: { pt: string; en: string; fr: string };
  photoUrl: string;
  driverOrGuideName: string;
  vehicleInfo: { pt: string; en: string; fr: string };
  priceAoa: number;
  duration: { pt: string; en: string; fr: string };
  includes: { pt: string; en: string; fr: string }[];
}

export interface HealthServiceItem {
  id: string;
  subcategory: HealthSubcategory;
  title: { pt: string; en: string; fr: string };
  description: { pt: string; en: string; fr: string };
  photoUrl?: string; // Golden rule: items without a photo are never featured
  videoUrl?: string;
  priceAoa: number;
  isAvailable: boolean;
  duration?: { pt: string; en: string; fr: string };
  equipmentInfo?: string;
  coverageArea?: string;
}

export interface ReviewCriteriaRatings {
  cleanliness: number; // Limpeza (1-5)
  service: number;     // Atendimento (1-5)
  location: number;    // Localização (1-5)
  value: number;       // Preço justo (1-5)
}

export interface EntityReviewItem {
  id: string;
  touristName: string;
  stayDate: string;
  serviceName?: string;
  rating: number;
  criteriaRatings?: ReviewCriteriaRatings;
  comment: string;
  replyText?: string;
  repliedAt?: string;
  isVerifiedBooking: boolean;
}

export type WeeklyDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface WeeklyMenuDayEntry {
  day: WeeklyDayKey;
  dishName: string;
  priceAoa: number;
  photoUrl?: string;
}

export interface EntityDetailRecord {
  id: string;
  isTestSample: boolean;
  name: string;
  category: CategorySlug;
  primaryProvinceId: string;
  primaryProvinceName: string;
  otherProvinces: string[];
  municipality: string;
  referencePoint: string;
  description: { pt: string; en: string; fr: string };
  coverPhotoUrl: string;
  entrancePhotoUrl: string;
  galleryPhotos: { url: string; caption: { pt: string; en: string; fr: string } }[];
  hasPromoVideoPlaceholder: boolean;
  promoVideoUrl?: string;
  verifiedBadge: boolean;
  verifiedDate?: string; // ISO date e.g. '2026-10-18'
  verificationDocumentsNote?: { pt: string; en: string; fr: string };
  rating: number; // Strictly 0 if no real reviews exist
  reviewsCount: number; // Strictly 0 if no real reviews exist
  reviews: EntityReviewItem[];
  ownerUid?: string;
  paymentMethods?: PaymentMethodSlug[];
  paymentInstructions?: string;
  openingHours?: string;
  contactPhone?: string;
  avgResponseMinutes?: number | null;
  responseCount?: number;
  latitude: number;
  longitude: number;
  basePriceAoa: number;
  basePriceUnit: { pt: string; en: string; fr: string };
  availabilityMonthLabel: { pt: string; en: string; fr: string };
  availabilityCalendar: CalendarDaySlot[];
  relatedEntityIds: string[];
  // Category-specific payloads
  hotelDetails?: {
    rooms: HotelRoomItem[];
    additionalServices: HotelExtraService[];
  };
  houseDetails?: {
    options: HouseRentalOption[];
    amenities: { pt: string; en: string; fr: string }[];
    checkIn?: string;
    checkOut?: string;
    smokingAllowed?: boolean;
    petsAllowed?: boolean;
    videoUrl?: string;
  };
  guideDetails?: {
    guideFullName: string;
    languages: string[];
    excursions: GuideExcursionItem[];
  };
  restaurantDetails?: {
    dailyDish: {
      name: { pt: string; en: string; fr: string };
      photoUrl: string;
      priceAoa: number;
      availableUntil: string;
    };
    weeklyMenu?: WeeklyMenuDayEntry[];
    menuItems: RestaurantDishItem[];
  };
  transportDetails?: {
    serviceType?: TransportServiceType;
    fuelTypesAvailable?: string[];
    open24h?: boolean;
    packages: TransportExperiencePackage[];
  };
  healthDetails?: {
    subcategory: HealthSubcategory;
    specialties: string[];
    emergency24h: boolean;
    nightDuty24h: boolean;
    deliveryAvailable: boolean;
    opticalServices: string[];
    ambulanceVehicleType: string;
    ambulanceEquipment: string[];
    coverageZones: string[];
    pricePerKmAoa: number;
    services: HealthServiceItem[];
  };
}

// ==========================================
// Tela 4: Painel Privado da Entidade
// ==========================================

export type AccountRole = 'entity' | 'entity_staff' | 'tourist';

export type EntityStaffRoleLabel = 'gerente' | 'rececao';
export type EntityStaffStatus = 'none' | 'invited' | 'active' | 'revoked';

export type PaymentMethodSlug =
  | 'multicaixa_express'
  | 'tpa'
  | 'visa'
  | 'mastercard'
  | 'transferencia'
  | 'local';

export type BadgeStatus = 'pending' | 'active' | 'expired';

export interface UserAccountDoc {
  uid: string;
  email: string;
  displayName: string;
  role: AccountRole;
  entityId?: string;
  mustChangePassword?: boolean;
}

export interface EntityProfileDoc {
  id: string;
  ownerUid: string;
  entityEmail?: string;
  mustChangePassword?: boolean;
  name: string;
  category: CategorySlug;
  primaryProvinceId: string;
  otherProvinces: string[];
  municipality: string;
  referencePoint: string;
  descriptionPt?: string;
  descriptionEn?: string;
  descriptionFr?: string;
  latitude: number;
  longitude: number;
  entrancePhotoUrl: string;
  galleryPhotos?: string[];
  promoVideoUrl?: string;
  badgeStatus: BadgeStatus;
  badgeActiveUntil: string;
  paymentMethods: PaymentMethodSlug[];
  paymentInstructions: string;
  basePriceAoa: number;
  contactPhone?: string;
  // Restaurante
  openingHours?: string;
  dailyDishName?: string;
  dailyDishPhotoUrl?: string;
  dailyDishPriceAoa?: number;
  dailyDishAvailableUntil?: string;
  dailyDishPublishedDate?: string;
  weeklyMenu?: WeeklyMenuDayEntry[];
  // Casa / Alojamento
  houseFullOrRoomsMode?: 'full_house' | 'rooms' | 'both';
  houseVideoUrl?: string;
  houseAmenities?: string[];
  houseCheckIn?: string;
  houseCheckOut?: string;
  houseSmokingAllowed?: boolean;
  housePetsAllowed?: boolean;
  // Guia Turístico
  guideAge?: number;
  guidePhotoUrl?: string;
  guideLanguages?: string[];
  guideZones?: string[];
  // Hotel
  hotelExtraServices?: string[];
  // Transportes e Experiências + Bombas de Combustível
  transportServiceType?: TransportServiceType;
  fuelTypesAvailable?: string[];
  fuelOpen24h?: boolean;
  // Saúde (6.ª Categoria + 5 Subcategorias)
  healthSubcategory?: HealthSubcategory;
  healthSpecialties?: string[];
  healthEmergency24h?: boolean;
  healthNightDuty24h?: boolean;
  healthDeliveryAvailable?: boolean;
  healthOpticalServices?: string[];
  healthAmbulanceVehicleType?: string;
  healthAmbulanceEquipment?: string[];
  healthCoverageZones?: string[];
  healthPricePerKmAoa?: number;
  // Telemetria / Administração NHIMY (Tela 6 & Fase 8 GPS)
  isActive?: boolean;
  gpsMethod?: GpsMarkingMethod;
  hasValidGps?: boolean;
  gpsConfirmedByAdmin?: boolean;
  verificationStage?: VerificationStage;
  verificationNote?: string;
  // Máquina de estados unificada (Fase 1 - Confiança) — aditiva, mantém campos legados
  entityStatus?: EntityLifecycleStatus;
  entityStatusUpdatedAt?: unknown;
  rejectionReason?: string;
  rejectedAtMs?: number;
  entityInviteHash?: string;
  // Dados fiscais, documentais e capacidade consolidada (Fase 1 - privados, nunca em publicEntities)
  nif?: string;
  alvaraNumber?: string;
  alvaraExpiresAt?: string;
  alvaraNotApplicable?: boolean;
  alvaraNotApplicableReason?: string;
  alvaraNotApplicableByUid?: string;
  alvaraNotApplicableAtMs?: number;
  alvaraStoragePath?: string;
  alvaraFileName?: string;
  alvaraMimeType?: string;
  alvaraUploadedAtMs?: number;
  staffCount?: number;
  capacityValue?: number;
  capacityUnit?:
    | 'quartos'
    | 'unidades'
    | 'mesas'
    | 'pessoas_grupo'
    | 'lugares'
    | 'postos'
    | 'leitos'
    | 'vagas'
    | 'cadeiras'
    | 'macas';
  complianceUpdatedAtMs?: number;
  // Fecho Mensal (Fase 2 - Ponto 2: metadados não-financeiros; faturação fica só em subcoleção privada)
  lastMonthlyClosingPeriod?: string;
  lastMonthlyClosingSubmittedAtMs?: number;
  badgeProposal?: BadgeProposalType;
  badgeProposalReason?: string;
  badgeProposedByUid?: string;
  // Tempo real de resposta (Fase 9 - calculado apenas com respostas reais no chat)
  responseCount?: number;
  totalResponseMs?: number;
  avgResponseMinutes?: number | null;
  // Equipa / Multiutilizador da Entidade (Fase C - Item 16: máximo 1 gerente/receção)
  staffUid?: string;
  staffEmail?: string;
  staffDisplayName?: string;
  staffStatus?: EntityStaffStatus;
  staffRoleLabel?: EntityStaffRoleLabel;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicEntityDoc {
  id: string;
  ownerUid?: string;
  name: string;
  category: CategorySlug;
  primaryProvinceId: string;
  otherProvinces: string[];
  municipality: string;
  referencePoint: string;
  descriptionPt?: string;
  descriptionEn?: string;
  descriptionFr?: string;
  latitude: number;
  longitude: number;
  hasValidGps: boolean;
  gpsConfirmedByAdmin: boolean;
  gpsMethod: GpsMarkingMethod;
  entrancePhotoUrl: string;
  galleryPhotos?: string[];
  promoVideoUrl?: string;
  badgeStatus: BadgeStatus;
  badgeActiveUntil: string;
  paymentMethods?: PaymentMethodSlug[];
  paymentInstructions?: string;
  basePriceAoa: number;
  contactPhone?: string;
  openingHours?: string;
  dailyDishName?: string;
  dailyDishPhotoUrl?: string;
  dailyDishPriceAoa?: number;
  dailyDishAvailableUntil?: string;
  dailyDishPublishedDate?: string;
  weeklyMenu?: WeeklyMenuDayEntry[];
  houseFullOrRoomsMode?: 'full_house' | 'rooms' | 'both';
  houseVideoUrl?: string;
  houseAmenities?: string[];
  houseCheckIn?: string;
  houseCheckOut?: string;
  houseSmokingAllowed?: boolean;
  housePetsAllowed?: boolean;
  guideAge?: number;
  guideLanguages?: string[];
  guideZones?: string[];
  hotelExtraServices?: string[];
  transportServiceType?: TransportServiceType;
  fuelTypesAvailable?: string[];
  fuelOpen24h?: boolean;
  healthSubcategory?: HealthSubcategory;
  healthSpecialties?: string[];
  healthEmergency24h?: boolean;
  healthNightDuty24h?: boolean;
  healthDeliveryAvailable?: boolean;
  healthOpticalServices?: string[];
  healthAmbulanceVehicleType?: string;
  healthAmbulanceEquipment?: string[];
  healthCoverageZones?: string[];
  healthPricePerKmAoa?: number;
  isActive: boolean;
  responseCount?: number;
  totalResponseMs?: number;
  avgResponseMinutes?: number | null;
}

export interface AdminCreatedEntityHandoff {
  entityId: string;
  entityName: string;
  category: CategorySlug;
  healthSubcategory?: HealthSubcategory;
  transportServiceType?: TransportServiceType;
  primaryProvinceId: string;
  otherProvinces: string[];
  email: string;
  initialPassword: string;
  loginUrl: string;
}

export type SosAlertStatus = 'open' | 'acknowledged' | 'resolved';
export type SosLocationSource = 'gps' | 'manual';
export type SosRequestType = 'sos' | 'care_request';

export interface SosAlertDoc {
  id: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  locationSource: SosLocationSource;
  zoneLabel: string;
  provinceId: string;
  targetEntityId: string;
  targetEntityName: string;
  targetEntityOwnerUid: string;
  requestType?: SosRequestType;
  note: string;
  status: SosAlertStatus;
  responderNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CatalogItemType =
  | 'room'
  | 'house_unit'
  | 'excursion'
  | 'dish'
  | 'transport_package'
  | 'health_service';

export interface EntityCatalogItemDoc {
  id: string;
  entityId: string;
  ownerUid: string;
  itemType: CatalogItemType;
  title: string;
  description: string;
  photoUrl: string;
  videoUrl: string;
  priceAoa: number;
  capacity: number;
  isAvailable: boolean;
  duration: string;
  driverName: string;
  vehicleInfo: string;
  gpsStartLat?: number;
  gpsStartLng?: number;
  gpsStartLabel?: string;
  gpsEndLat?: number;
  gpsEndLng?: number;
  gpsEndLabel?: string;
  healthSubcategory?: HealthSubcategory;
  healthEquipment?: string;
  healthCoverageArea?: string;
  healthEmergency24h?: boolean;
  healthDeliveryAvailable?: boolean;
  healthPricePerKmAoa?: number;
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface EntityBookingDoc {
  id: string;
  entityId: string;
  ownerUid: string;
  touristUid?: string;
  touristName: string;
  touristCountry: string;
  serviceName: string;
  checkInDate: string;
  checkOutDate: string;
  totalAoa: number;
  selectedPaymentMethod?: PaymentMethodSlug;
  status: BookingStatus;
  usedForTrip?: boolean;
  receiptReference?: string;
  receiptUrl?: string;
  createdDate: string;
}

export interface EntityConversationDoc {
  id: string;
  entityId: string;
  ownerUid: string;
  touristName: string;
  touristPhotoUrl: string;
  touristCountry: string;
  touristLanguage: string;
  lastMessagePreview: string;
  unreadCount: number;
}

export interface EntityCalendarSlotDoc {
  id: string;
  entityId: string;
  ownerUid: string;
  date: string;
  serviceItemId: string;
  serviceLabel: string;
  status: AvailabilityStatus;
  priceAoa: number;
  note?: string;
}

export interface EntityReviewDoc {
  id: string;
  bookingId?: string;
  entityId: string;
  ownerUid: string;
  touristName: string;
  serviceName?: string;
  stayDate?: string;
  criteriaRatings?: ReviewCriteriaRatings;
  rating: number;
  comment: string;
  replyText?: string;
  repliedAt?: string;
}

// ==========================================
// Tela 5: Perfil do Turista e Linha do Turista
// ==========================================

export type TouristBookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export type TouristInterestSlug = 'praia' | 'cultura' | 'gastronomia' | 'natureza';

export type TouristNationalitySlug =
  | 'angola'
  | 'portugal'
  | 'brasil'
  | 'franca'
  | 'estados_unidos'
  | 'cabo_verde'
  | 'mocambique'
  | 'espanha'
  | 'alemanha'
  | 'italia'
  | 'outro';

export type TouristTravelerTypeSlug =
  | 'natureza'
  | 'praia'
  | 'cultura'
  | 'aventura'
  | 'gastronomia'
  | 'saude';

export type TouristTravelCompanion = 'sozinho' | 'familia' | 'grupo' | 'casal';

export type ReviewNightsOption = '1' | '2' | '3_plus';

export interface TouristProfileDoc {
  uid: string;
  fullName: string;
  photoUrl: string;
  /** Campo legado mantido sincronizado com `nationality` para retrocompatibilidade */
  country: string;
  /** Lista fechada controlada (obrigatória para perfil completo) */
  nationality?: TouristNationalitySlug;
  /** Preenchido apenas quando nationality === 'outro' */
  nationalityOther?: string;
  /** ID de uma das 21 províncias de Angola quando nationality === 'angola' */
  originProvince?: string;
  /** País de origem editável quando nationality !== 'angola' (default = nacionalidade) */
  originCountry?: string;
  /** Tipos de turismo preferidos (complementar / opcional) */
  travelerType?: TouristTravelerTypeSlug[];
  /** Com quem costuma viajar (complementar / opcional) */
  travelCompanion?: TouristTravelCompanion | '';
  preferredLanguage: Language;
  gpsSharingEnabled: boolean;
  visitsCount: number;
  lastVisitBookingId?: string;
  /** Consentimento opcional e separado para uso em estatísticas agregadas e anónimas */
  statsConsent?: boolean;
  statsConsentUpdatedAtMs?: number;
  /** Marcador de anonimização após pedido/eliminação de conta pelo próprio turista */
  accountDeleted?: boolean;
  deletedAtMs?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TouristBookingDoc {
  id: string;
  touristUid: string;
  entityId: string;
  entityOwnerUid?: string;
  entityName: string;
  category: CategorySlug;
  provinceName: string;
  serviceName: string;
  checkInDate: string;
  checkOutDate: string;
  totalAoa: number;
  selectedPaymentMethod?: PaymentMethodSlug;
  status: TouristBookingStatus;
  receiptReference: string;
  receiptUrl: string;
  usedForTrip: boolean;
}

export interface TouristConversationDoc {
  id: string;
  touristUid: string;
  entityId: string;
  entityName: string;
  entityCategory: CategorySlug;
  entityPhotoUrl: string;
  lastMessagePreview: string;
  unreadCount: number;
}

export interface TouristFavoriteDoc {
  id: string;
  touristUid: string;
  entityId: string;
  entityName: string;
  category: CategorySlug;
  provinceId: string;
  provinceName: string;
  photoUrl: string;
  basePriceAoa: number;
}

export interface TouristReviewDoc {
  id: string;
  touristUid: string;
  bookingId: string;
  entityId: string;
  entityName: string;
  serviceName?: string;
  stayDate?: string;
  criteriaRatings?: ReviewCriteriaRatings;
  rating: number;
  comment: string;
  placeActuallyExisted?: boolean;
  nightsStayed?: ReviewNightsOption;
  replyText?: string;
  repliedAt?: string;
}

export interface SharedBookingDoc {
  id: string;
  touristUid: string;
  touristName: string;
  touristCountry: string;
  entityId: string;
  entityOwnerUid: string;
  entityName: string;
  category: CategorySlug;
  provinceName: string;
  serviceName: string;
  checkInDate: string;
  checkOutDate: string;
  totalAoa: number;
  selectedPaymentMethod: PaymentMethodSlug;
  status: TouristBookingStatus;
  receiptReference: string;
  receiptUrl: string;
  usedForTrip: boolean;
  visitCounted?: boolean;
  createdAtMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VerifiedReviewDoc {
  id: string;
  bookingId: string;
  touristUid: string;
  touristName: string;
  entityId: string;
  entityOwnerUid: string;
  entityName: string;
  serviceName: string;
  stayDate: string;
  criteriaRatings: ReviewCriteriaRatings;
  rating: number;
  comment: string;
  placeActuallyExisted?: boolean;
  nightsStayed?: ReviewNightsOption;
  replyText: string;
  repliedAt: string;
  createdAtMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EntityReviewStats {
  count: number;
  averageRating: number;
  criteriaAverages: ReviewCriteriaRatings;
}

export interface BookingTargetPayload {
  entityId?: string;
  entityName: string;
  entityOwnerUid?: string;
  category: CategorySlug;
  provinceName?: string;
  serviceName?: string;
  totalAoa?: number;
  paymentMethods?: PaymentMethodSlug[];
  paymentInstructions?: string;
  photoUrl?: string;
  isTestSample?: boolean;
  defaultCheckInDate?: string;
}

export interface TouristJourneyPlanDoc {
  id: string;
  touristUid: string;
  // Passo 1: Cheguei
  arrivalDate: string;
  airport: string;
  arrivalTime: string;
  destinationProvinceId: string;
  selectedTransportId: string;
  selectedTransportName: string;
  // Passo 2: Onde Fico
  checkInDate: string;
  checkOutDate: string;
  selectedStayId: string;
  selectedStayName: string;
  // Passo 3: O que Faço
  interests: TouristInterestSlug[];
  suggestedItineraryAccepted: boolean;
  customActivities: string[];
  // Passo 4: Como Volto
  returnDate: string;
  selectedReturnTransportId: string;
  selectedReturnTransportName: string;
  wantsAirportGuide: boolean;
  selectedAirportGuideId: string;
  selectedAirportGuideName: string;
}

// ==========================================
// Tela 6: Painel Administrativo NHIMY
// ==========================================

export type AdminLevel = 1 | 2 | 3;

export type GpsMarkingMethod = 'presencial' | 'painel' | 'endereco';

export type VerificationStage =
  | 'pending_visit'
  | 'docs_checked'
  | 'gps_verified'
  | 'approved'
  | 'rejected';

export type EntityLifecycleStatus =
  | 'DRAFT'
  | 'PENDING_DATA'
  | 'PENDING_VERIFICATION'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'EXPIRED_DOCUMENTS';

export type EntityInviteStatus = 'pending' | 'used' | 'revoked';

export interface EntityInviteDoc {
  id: string; // tokenHash SHA-256 (64 chars hex)
  entityId: string;
  entityName: string;
  category: CategorySlug;
  primaryProvinceId: string;
  email: string;
  status: EntityInviteStatus;
  revoked: boolean;
  expiresAtMs: number;
  invitedByUid: string;
  usedByUid?: string;
  usedAtMs?: number;
  emailDeliveryStatus?: InviteEmailDeliveryStatus;
  emailDeliveryError?: string;
  emailSentAtMs?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type BadgeProposalType = 'none' | 'grant' | 'remove';

export type ModerationSourceType = 'complaint' | 'review';

export type ModerationStatus = 'open' | 'under_review' | 'resolved' | 'dismissed';

export interface AdminMemberDoc {
  uid: string;
  email: string;
  displayName: string;
  level: AdminLevel;
  isBlocked: boolean;
  invitedByUid: string;
  twoFactorEnabled?: boolean;
  lastLoginAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type InviteEmailDeliveryStatus = 'pending' | 'sent' | 'failed';

export interface AdminInviteDoc {
  id: string;
  email: string;
  displayName: string;
  level: AdminLevel;
  revoked: boolean;
  invitedByUid: string;
  emailDeliveryStatus?: InviteEmailDeliveryStatus;
  emailDeliveryError?: string;
  emailLastAttemptAtMs?: number;
  emailSentAtMs?: number;
  inviteUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminTwoFactorDoc {
  uid: string;
  enabled: boolean;
  totpSecret: string;
  verifiedAtMs: number;
  verifiedUntilMs: number;
  verificationProof: string;
  lastVerifiedStep: number;
  enrolledAtMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminAuditLogDoc {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorName: string;
  actorLevel: AdminLevel;
  actionType: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface ModerationReportDoc {
  id: string;
  targetEntityId: string;
  targetEntityName: string;
  sourceType: ModerationSourceType;
  reporterLabel: string;
  reason: string;
  status: ModerationStatus;
  operationalNote: string;
  resolutionNote: string;
  createdByUid: string;
  resolvedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// ==========================================
// Fase 9: Chat Direto & Tradução Automática
// ==========================================

export type ChatSenderRole = 'tourist' | 'entity';
export type ChatTranslationStatus = 'translated' | 'error' | 'none';
export type ChatAttachmentMimeType =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'application/pdf'
  | '';

export interface ChatTranslationsMap {
  pt: string;
  en: string;
  fr: string;
}

export interface ChatTargetEntity {
  id: string;
  name: string;
  category: CategorySlug;
  photoUrl: string;
  provinceName: string;
  ownerUid?: string;
}

export interface DirectConversationDoc {
  id: string;
  touristUid: string;
  entityId: string;
  entityOwnerUid: string;
  // Privacy projection (exclusively the 5 allowed fields shown to entity)
  touristName: string;
  touristPhotoUrl: string;
  touristCountry: string;
  touristLanguage: Language;
  touristVisitsCount: number;
  // Entity summary metadata
  entityName: string;
  entityCategory: CategorySlug;
  entityPhotoUrl: string;
  entityProvinceName: string;
  // Live state
  lastMessagePreview: string;
  lastMessageSenderRole: ChatSenderRole;
  lastMessageAtMs: number;
  unreadForTourist: number;
  unreadForEntity: number;
  awaitingEntityReplySinceMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DirectMessageDoc {
  id: string;
  conversationId: string;
  senderRole: ChatSenderRole;
  senderUid: string;
  originalText: string;
  originalLang: Language;
  translations: ChatTranslationsMap;
  translationStatus: ChatTranslationStatus;
  translationError?: string;
  attachmentName: string;
  attachmentMimeType: ChatAttachmentMimeType;
  attachmentDataUrl: string;
  seenByRecipient: boolean;
  seenAtMs: number;
  createdAtMs: number;
  createdAt?: unknown;
}

// ==========================================
// Gestão Multi-Grupo de Parceiros Oficiais
// ==========================================

export interface PartnerGroupDoc {
  id: string;
  namePt: string;
  nameEn: string;
  nameFr: string;
  sortOrder: number;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PartnerDoc {
  id: string;
  groupId: string;
  name: string;
  logoUrl: string;
  descriptionPt: string;
  descriptionEn: string;
  descriptionFr: string;
  websiteUrl: string;
  isActive: boolean;
  sortOrder: number;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// ==========================================
// Relatórios Agendados em PDF por E-mail (Fase B - Item 14)
// ==========================================

export type ScheduledReportFrequency = 'weekly' | 'monthly';
export type ScheduledReportScope = 'all' | 'province';
export type ScheduledReportDeliveryStatus = 'never' | 'pending' | 'sent' | 'failed';

export interface ScheduledReportDoc {
  id: string;
  name: string;
  frequency: ScheduledReportFrequency;
  recipientEmail: string;
  recipientName: string;
  scopeType: ScheduledReportScope;
  provinceId: string;
  enabled: boolean;
  dayOfWeek: number; // 1 (Seg) .. 7 (Dom) for weekly
  dayOfMonth: number; // 1 .. 28 for monthly
  lastDeliveryStatus: ScheduledReportDeliveryStatus;
  lastDeliveryError: string;
  lastSentAtMs: number;
  lastAttemptAtMs: number;
  lastPdfPeriodLabel: string;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
// ==========================================
// Fase C: Multiutilizador da Entidade & Promoções/Sazonalidade (Itens 16 e 19)
// ==========================================

export type EntityStaffInviteStatus = 'pending' | 'accepted' | 'revoked';

export interface EntityStaffInviteDoc {
  email: string;
  entityId: string;
  entityName: string;
  entityOwnerUid: string;
  displayName: string;
  roleLabel: EntityStaffRoleLabel;
  status: EntityStaffInviteStatus;
  invitedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EntityStaffAuditLogDoc {
  id: string;
  entityId: string;
  actorUid: string;
  actorEmail: string;
  actorRole: 'owner' | 'staff';
  actionType: string;
  targetEmail: string;
  summary: string;
  createdAt?: unknown;
}

export type PromotionKind = 'promo' | 'season' | 'holiday';
export type PromotionPriceRuleType = 'fixed_price' | 'percent_discount' | 'percent_surcharge';
export type PromotionAvailabilityRule = 'unchanged' | AvailabilityStatus;

export interface EntityPromotionDoc {
  id: string;
  entityId: string;
  ownerUid: string;
  title: string;
  kind: PromotionKind;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  serviceItemId: string;
  serviceLabel: string;
  priceRuleType: PromotionPriceRuleType;
  ruleValue: number;
  availabilityStatus: PromotionAvailabilityRule;
  conditions: string;
  active: boolean;
  lastAppliedAtMs: number;
  lastAppliedDaysCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// ==========================================
// Fase C: Notificações em Tempo Real (Item 20)
// ==========================================

export type EntityNotificationKind =
  | 'badge_active'
  | 'badge_expiring'
  | 'badge_expired'
  | 'gps_confirmed'
  | 'gps_invalid'
  | 'booking_new'
  | 'review_new';

export type EntityNotificationTargetTab = 'overview' | 'gps' | 'bookings' | 'reviews';

export interface EntityNotificationReadsDoc {
  entityId: string;
  readerUid: string;
  readIds: string[];
  updatedAt?: unknown;
}

// ==========================================
// Fase 2 (Dados) - Ponto 2: Fecho Mensal das Entidades
// ==========================================

export type MonthlyClosingSubmissionWindow = 'on_time' | 'overdue';
export type MonthlyClosingUnitType = 'nights' | 'services';
export type MonthlyClosingTrackingStatus =
  | 'not_required_yet'
  | 'confirmed_on_time'
  | 'confirmed_overdue'
  | 'pending'
  | 'overdue_1m'
  | 'overdue_2m_plus';

export interface EntityMonthlyClosingDoc {
  periodKey: string; // YYYY-MM (igual ao ID do documento)
  entityId: string;
  entityName: string;
  entityOwnerUid: string;
  category: CategorySlug;
  primaryProvinceId: string;
  // Valores sugeridos pelo sistema (apenas reservas com status == 'completed')
  systemCompletedBookingsCount: number;
  systemServiceUnitsCount: number;
  serviceUnitType: MonthlyClosingUnitType;
  systemCalculatedAtMs: number;
  // Valores originais declarados pela entidade (IMUTÁVEIS após confirmação)
  declaredCompletedBookingsCount: number;
  declaredServiceUnitsCount: number;
  declaredRevenueAoa: number; // Sempre autodeclarado — nunca auditado
  declaredStaffCount: number;
  notes?: string;
  submissionWindow: MonthlyClosingSubmissionWindow;
  submittedByUid: string;
  submittedAtMs: number;
  source: 'entity_self_declared';
  // Correção administrativa auditável (preserva os valores originais acima intactos)
  adminCorrected?: boolean;
  correctedCompletedBookingsCount?: number;
  correctedServiceUnitsCount?: number;
  correctedRevenueAoa?: number;
  correctedStaffCount?: number;
  correctionReason?: string;
  correctedByUid?: string;
  correctedByName?: string;
  correctedAtMs?: number;
  correctionCount?: number;
  correctedAt?: unknown;
  submittedAt?: unknown;
  createdAt?: unknown;
}

// ==========================================
// Fase 2 (Dados) - Pontos 3 e 4: Telemetria Anónima & Agregados Mensais
// ==========================================

export interface SearchLogDoc {
  provinceId: string; // ID válido de província ou ''
  categorySlug: string; // CategorySlug válido ou ''
  periodKey: string; // YYYY-MM
  createdAt?: unknown;
}

export interface StatsMonthlyProvinceBucket {
  searches: number;
  completedBookings: number;
  verifiedReviews: number;
  declaredRevenueAoa: number;
  /** Turistas distintos com reservas completed nesta província visitada (opcional em snapshots antigos) */
  uniqueTourists?: number;
  /** Noites/serviços efetivos declarados/corrigidos nos fechos mensais desta província */
  declaredServiceUnits?: number;
  /** Noites/serviços sugeridos pelo sistema nos fechos mensais desta província */
  systemServiceUnits?: number;
  /** Categoria mais pesquisada em /searchLogs nesta província */
  topCategory?: string;
  /** Nº de pesquisas da categoria mais pesquisada nesta província */
  topCategorySearches?: number;
  /** Contagem exata de pesquisas anónimas por categoria nesta província */
  searchesByCategory?: Record<string, number>;
}

export interface StatsMonthlyCategoryBucket {
  searches: number;
  completedBookings: number;
  verifiedReviews: number;
  declaredRevenueAoa: number;
  /** Campos opcionais aditivos (Fase 3 · Bloco 2) */
  ratingCount?: number;
  ratingSum?: number;
  averageRating?: number | null;
  uniqueTourists?: number;
  declaredServiceUnits?: number;
  systemServiceUnits?: number;
  /** Média ACUMULADA ATUAL das entidades ativas da categoria com respostas reais (NÃO exclusiva do mês) */
  currentAvgResponseMinutes?: number | null;
  currentResponseEntitiesCount?: number;
}

export interface StatsMonthlyNationalityBucketMap {
  /** Apenas nacionalidades com >= minGroupThreshold (3) turistas distintos */
  groups: Record<string, number>;
  /** Soma das nacionalidades (e not_informed quando < 3) com 1 ou 2 turistas distintos */
  smallSample: number;
  /** Perfis antigos sem nationality preenchida quando >= 3 (nunca inferida) */
  notInformed: number;
  /** Total de turistas distintos neste recorte */
  totalDistinct: number;
}

export interface StatsMonthlyNationalitySummary {
  minGroupThreshold: number; // sempre >= 3
  newTourists: StatsMonthlyNationalityBucketMap;
  byProvince: Record<string, StatsMonthlyNationalityBucketMap>;
  byCategory: Record<string, StatsMonthlyNationalityBucketMap>;
}

export interface StatsMonthlyDoc {
  periodKey: string; // YYYY-MM (ID determinístico)
  searchesCount: number;
  newTouristsCount: number;
  /** APENAS reservas com status == 'completed' */
  completedBookingsCount: number;
  verifiedReviewsCount: number;
  monthlyClosingsSubmittedCount: number;
  /** Valores sugeridos pelo sistema (reservas concluídas) */
  closingSystemBookingsTotal: number;
  closingSystemUnitsTotal: number;
  /** Valores efetivos declarados (com correção admin quando existir — autodeclarados / não auditados) */
  closingDeclaredBookingsTotal: number;
  closingDeclaredUnitsTotal: number;
  closingDeclaredRevenueAoaTotal: number;
  byProvince: Record<string, StatsMonthlyProvinceBucket>;
  byCategory: Record<string, StatsMonthlyCategoryBucket>;
  /** Agregados de nacionalidade com limiar mínimo de privacidade (>= 3) embutido no cálculo */
  byNationality?: StatsMonthlyNationalitySummary;
  truncatedSources: string[];
  generatedByUid: string;
  generatedByName: string;
  generatedAtMs: number;
  generatedAt?: unknown;
}

// ==========================================
// Fase 3 · Bloco 3: Candidaturas de Entidades & Pedidos de Guia
// ==========================================

export type EntityApplicationStatus = 'pending' | 'needs_changes' | 'approved' | 'rejected';

export interface EntityApplicationDoc {
  id: string;
  entityName: string;
  category: CategorySlug;
  provinceId: string;
  municipality: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  message: string;
  status: EntityApplicationStatus;
  reviewNote?: string;
  linkedEntityId?: string;
  reviewedByUid?: string;
  reviewedAtMs?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type GuideRequestStatus = 'open' | 'accepted' | 'closed' | 'cancelled';
export type GuideRequestLanguage = 'pt' | 'en' | 'fr' | 'other';

/** ZERO email / telefone no documento: contacto só via /conversations após aceite do turista */
export interface GuideRequestDoc {
  id: string;
  touristUid: string;
  touristFirstName: string;
  provinceId: string;
  preferredDate: string; // YYYY-MM-DD
  groupSize: number;
  language: GuideRequestLanguage;
  languageOther?: string;
  message: string;
  status: GuideRequestStatus;
  acceptedEntityId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type GuideRequestResponseStatus = 'sent' | 'accepted' | 'declined';

export interface GuideRequestResponseDoc {
  id: string; // == entityId
  entityId: string;
  entityName: string;
  responderUid: string;
  message: string;
  proposedPriceAoa?: number;
  status: GuideRequestResponseStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

