import { createContext, useContext, useState, useEffect, type ReactNode, type FC } from 'react';
import { auth } from '../lib/firebase';
import { Language } from '../types';
import {
  extendedTranslations,
  translateAppError,
  type ExtendedTranslationBundle,
} from './extendedTranslations';

export interface Translations {
  nav: {
    explore: string;
    categories: string;
    provinces: string;
    verified: string;
    login: string;
    startTrip: string;
    backToHome: string;
  };
  hero: {
    slogan: string;
    subtext: string;
    searchTab: string;
    viewMussulo: string;
    viewKalandula: string;
    viewSerraLeba: string;
    viewTundavala: string;
    viewDesertoNamibe: string;
    viewBaiaAzul: string;
    viewMbanzaKongo: string;
  };
  search: {
    whereTo: string;
    selectProvince: string;
    allProvinces: string;
    whatToDo: string;
    allCategories: string;
    when: string;
    datePlaceholder: string;
    searchBtn: string;
    nearMeBtn: string;
    gpsMapBtn: string;
    locating: string;
    locatedMsg: string;
  };
  journey: {
    badge: string;
    title: string;
    subtitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    step4Title: string;
    step4Desc: string;
    guideCta: string;
    guideSubtext: string;
  };
  provinces: {
    badge: string;
    title: string;
    subtitle: string;
    entitiesLabel: string;
    zeroEntitiesNotice: string;
    viewAllProvinces: string;
    selectedProvince: string;
    capital: string;
    region: string;
    status: string;
    inspectionsRunning: string;
    // Specific to Province Page (Tela 2)
    viewOnMapBtn: string;
    directionsGpsBtn: string;
    requestGuideInProvinceBtn: string;
    filterToolbarTitle: string;
    maxPriceFilter: string;
    allPrices: string;
    upTo50k: string;
    upTo100k: string;
    above100k: string;
    allCategoriesFilter: string;
    primaryEntitiesTitle: string;
    primaryEntitiesSubtitle: string;
    secondaryEntitiesTitle: string;
    secondaryEntitiesSubtitle: string;
    daySuggestionBadge: string;
    daySuggestionTitle: string;
    daySuggestionSubtitle: string;
    morningLabel: string;
    afternoonLabel: string;
    eveningLabel: string;
    reviewsTitle: string;
    reviewsSubtitle: string;
    reviewsEmptyTitle: string;
    reviewsEmptyDesc: string;
    gpsMapTitle: string;
    gpsMapSubtitle: string;
    gpsMapEmptyNotice: string;
    cardHotel: {
      calendar: string;
      reserveBtn: string;
      amenities: string;
    };
    cardHouse: {
      capacity: string;
      perDay: string;
      reserveBtn: string;
    };
    cardGuide: {
      age: string;
      languages: string;
      zones: string;
      specialty: string;
      requestGuideBtn: string;
    };
    cardRestaurant: {
      dishOfDay: string;
      hours: string;
      menuBtn: string;
    };
    cardTransport: {
      driver: string;
      duration: string;
      capacity: string;
    };
  };
  categories: {
    badge: string;
    title: string;
    subtitle: string;
    hoteis: string;
    hoteisDesc: string;
    alojamentos: string;
    alojamentosDesc: string;
    guias: string;
    guiasDesc: string;
    restaurantes: string;
    restaurantesDesc: string;
    transportes: string;
    transportesDesc: string;
    saude: string;
    saudeDesc: string;
  };
  verified: {
    badge: string;
    title: string;
    subtitle: string;
    ruleNotice: string;
    emptyTitle: string;
    emptyDesc: string;
    previewBadgeToggle: string;
    verifiedBadgeLabel: string;
    doorGpsVerified: string;
    referencePoint: string;
    fromPrice: string;
    viewGps: string;
    contactBtn: string;
  };
  testimonials: {
    badge: string;
    title: string;
    subtitle: string;
    emptyNoticeTitle: string;
    emptyNoticeDesc: string;
  };
  sponsors: {
    badge: string;
    title: string;
    subtitle: string;
  };
  footer: {
    brandDesc: string;
    aboutUs: string;
    howVerificationWorks: string;
    forEntities: string;
    helpCenter: string;
    contact: string;
    safetyTravel: string;
    terms: string;
    privacy: string;
    joinEntityBtn: string;
    joinEntityDesc: string;
    rights: string;
    angolaProud: string;
  };
  sos: {
    btnText: string;
    title: string;
    desc: string;
    police: string;
    policeNum: string;
    medical: string;
    medicalNum: string;
    firefighters: string;
    firefightersNum: string;
    nhimyHelp: string;
    nhimyHelpNum: string;
    close: string;
  };
  modals: {
    loginTitle: string;
    loginNotice: string;
    joinTitle: string;
    joinStep1: string;
    joinStep2: string;
    joinStep3: string;
    joinClose: string;
    guideModalTitle: string;
    guideModalDesc: string;
  };
  entityPage: {
    backToProvince: string;
    testSwitcherLabel: string;
    testSampleNotice: string;
    goldBadgeLabel: string;
    verifiedSince: string;
    videoPlaceholderTitle: string;
    videoPlaceholderSub: string;
    backToPhotoLabel: string;
    photoLabel: string;
    primaryProvinceLabel: string;
    otherProvincesLabel: string;
    reviewsCountZero: string;
    reviewsLabel: string;
    gpsDirectionsBtn: string;
    directChatBtn: string;
    bookNowBtn: string;
    locationTitle: string;
    entrancePhotoLabel: string;
    referencePointLabel: string;
    distanceSlotTitle: string;
    distanceSlotPending: string;
    coordinatesLabel: string;
    servicesTitle: string;
    hotelRoomsTitle: string;
    hotelExtraServicesTitle: string;
    roomVideoBadge: string;
    roomAvailable: string;
    roomOccupied: string;
    guestsCapacity: string;
    includedLabel: string;
    houseOptionsTitle: string;
    houseAmenitiesTitle: string;
    bedroomsLabel: string;
    guideExcursionsTitle: string;
    guideLanguagesLabel: string;
    excursionGpsLabel: string;
    restaurantDailyDishTitle: string;
    availableUntilLabel: string;
    restaurantMenuTitle: string;
    photoRuleNote: string;
    transportPackagesTitle: string;
    driverLeaderLabel: string;
    vehicleLabel: string;
    includesLabel: string;
    availabilityTitle: string;
    availabilitySubtitle: string;
    statusAvailable: string;
    statusLimited: string;
    statusOccupied: string;
    currencyTitle: string;
    currencyNote: string;
    smartSuggestionsTitle: string;
    smartSuggestionsSubtitle: string;
    viewEntityBtn: string;
    whyTrustTitle: string;
    whyTrustSubtitle: string;
    trustBadgeTitle: string;
    trustBadgeDesc: string;
    trustPhotosTitle: string;
    trustPhotosDesc: string;
    trustReviewsTitle: string;
    trustReviewsDesc: string;
    viewDocsBtn: string;
    docsModalTitle: string;
    docsModalSubtitle: string;
    docsModalPlaceholderNote: string;
    reviewsTitle: string;
    reviewsRuleBadge: string;
    reviewsEmptyTitle: string;
    reviewsEmptyDesc: string;
    reviewEligibilityNotice: string;
  };
  entityPanel: {
    panelBadge: string;
    panelTitle: string;
    logoutBtn: string;
    viewMyPublicPageBtn: string;
    backToPanelBtn: string;
    securityBanner: string;
    // Auth / Login / Reset / Verification
    loginTab: string;
    registerTab: string;
    forgotTab: string;
    emailLabel: string;
    passwordLabel: string;
    displayNameLabel: string;
    signInBtn: string;
    createAccountBtn: string;
    sendResetBtn: string;
    forgotNotice: string;
    resetSentSuccess: string;
    orDivider: string;
    googleSignInBtn: string;
    emailNotVerifiedTitle: string;
    emailNotVerifiedDesc: string;
    resendVerifyBtn: string;
    refreshVerifyBtn: string;
    verifyEmailSentMsg: string;
    roleDeniedTitle: string;
    roleDeniedDesc: string;
    emailProviderNoticeTitle: string;
    emailProviderNoticeSteps: string;
    // Initial Onboarding
    onboardingTitle: string;
    onboardingSubtitle: string;
    entityNameLabel: string;
    categoryLabel: string;
    primaryProvinceLabel: string;
    municipalityLabel: string;
    referencePointLabel: string;
    basePriceLabel: string;
    createProfileBtn: string;
    // Navigation Tabs
    tabOverview: string;
    tabMessages: string;
    tabBookings: string;
    tabCalendar: string;
    tabReviews: string;
    tabGps: string;
    tabAccount: string;
    tabPayments: string;
    tabCategoryModule: string;
    // Overview
    bookingsTodayLabel: string;
    newMessagesLabel: string;
    badgeStatusLabel: string;
    badgeActiveUntilPrefix: string;
    badgePendingLabel: string;
    badgeExpiredLabel: string;
    zeroFictionPanelNote: string;
    // Messages
    messagesTitle: string;
    messagesPhaseNotice: string;
    messagesEmpty: string;
    countryLabel: string;
    languageLabel: string;
    unreadLabel: string;
    // Bookings
    bookingsTitle: string;
    bookingsPhaseNotice: string;
    bookingsEmpty: string;
    statusPending: string;
    statusConfirmed: string;
    statusCancelled: string;
    confirmOneClickBtn: string;
    cancelBookingBtn: string;
    // Calendar
    calendarTitle: string;
    calendarSubtitle: string;
    selectDateLabel: string;
    selectServiceLabel: string;
    dayStatusLabel: string;
    dayPriceLabel: string;
    saveSlotBtn: string;
    savedSuccess: string;
    // Reviews
    reviewsEmptyPanel: string;
    replyPlaceholder: string;
    sendReplyBtn: string;
    repliedBadge: string;
    // GPS & Location
    gpsTitle: string;
    gpsSubtitle: string;
    gpsPhaseNotice: string;
    dragPinHint: string;
    entrancePhotoUrlLabel: string;
    otherProvincesLabel: string;
    saveLocationBtn: string;
    // Account
    accountTitle: string;
    accountEmailReadonly: string;
    accountRoleReadonly: string;
    changePasswordTitle: string;
    currentPasswordLabel: string;
    newPasswordLabel: string;
    updatePasswordBtn: string;
    passwordUpdatedMsg: string;
    // Payment Methods
    paymentsTitle: string;
    paymentsSubtitle: string;
    paymentsNoProcessNotice: string;
    paymentInstructionsLabel: string;
    savePaymentsBtn: string;
    // Category-Specific Modules
    hotelRoomsHeading: string;
    hotelServicesHeading: string;
    houseModuleHeading: string;
    houseRulesHeading: string;
    guideProfileHeading: string;
    guideExcursionsHeading: string;
    restaurantDailyDishHeading: string;
    restaurantDailyDishReminder: string;
    restaurantMenuHeading: string;
    restaurantPhotoRequiredWarn: string;
    transportModuleHeading: string;
    transportVideoRequiredWarn: string;
    addNewItemBtn: string;
    itemNameLabel: string;
    itemDescLabel: string;
    itemPhotoLabel: string;
    itemVideoLabel: string;
    itemPriceLabel: string;
    itemCapacityLabel: string;
    itemAvailableLabel: string;
    itemDurationLabel: string;
    itemDriverLabel: string;
    itemVehicleLabel: string;
    gpsStartLabel: string;
    gpsEndLabel: string;
    deleteItemBtn: string;
    saveChangesBtn: string;
  };
  touristArea: {
    areaBadge: string;
    areaTitle: string;
    securityBanner: string;
    roleDeniedTitle: string;
    roleDeniedDesc: string;
    onboardingTitle: string;
    onboardingSubtitle: string;
    fullNameLabel: string;
    photoUrlLabel: string;
    countryLabel: string;
    preferredLangLabel: string;
    gpsToggleInitialLabel: string;
    createProfileBtn: string;
    tabProfile: string;
    tabJourney: string;
    tabBookings: string;
    tabConversations: string;
    tabFavorites: string;
    tabReviews: string;
    tabAccount: string;
    // Privacy Shield & Location
    privacyTitle: string;
    privacyRuleSummary: string;
    privacyVisibleToEntityLabel: string;
    privacyHiddenFromEntityLabel: string;
    visitsCountLabel: string;
    gpsCardTitle: string;
    gpsCardDesc: string;
    gpsOnLabel: string;
    gpsOffLabel: string;
    gpsPhase8Notice: string;
    saveProfileBtn: string;
    profileSavedMsg: string;
    // Bookings & Receipts
    bookingsTitle: string;
    bookingsSubtitle: string;
    bookingsEmpty: string;
    receiptRefLabel: string;
    receiptUrlLabel: string;
    attachReceiptBtn: string;
    statusPending: string;
    statusConfirmed: string;
    statusCompleted: string;
    statusCancelled: string;
    // Conversations
    conversationsTitle: string;
    conversationsSubtitle: string;
    conversationsEmpty: string;
    conversationsPhase9Notice: string;
    // Favorites
    favoritesTitle: string;
    favoritesSubtitle: string;
    favoritesEmpty: string;
    addFavoriteBtn: string;
    removeFavoriteBtn: string;
    savedInFavorites: string;
    quickAddFromVerifiedLabel: string;
    // Reviews (strictly used only)
    reviewsTitle: string;
    reviewsRuleBanner: string;
    reviewsEmpty: string;
    noCompletedBookingsNotice: string;
    selectCompletedBookingLabel: string;
    ratingLabel: string;
    commentLabel: string;
    submitReviewBtn: string;
    // Linha do Turista (7 passos)
    journeyHeaderTitle: string;
    journeyHeaderSubtitle: string;
    saveJourneyBtn: string;
    journeySavedMsg: string;
    step1Title: string;
    step2Title: string;
    step3Title: string;
    step4Title: string;
    step5Title: string;
    step6Title: string;
    step7Title: string;
    arrivalDateLabel: string;
    airportLabel: string;
    arrivalTimeLabel: string;
    destinationProvLabel: string;
    suggestedTransportLabel: string;
    selectTransportBtn: string;
    selectedLabel: string;
    noTransportInProvNotice: string;
    checkInLabel: string;
    checkOutLabel: string;
    availableStaysTitle: string;
    noAvailableStayNotice: string;
    selectStayBtn: string;
    interestsLabel: string;
    interestBeach: string;
    interestCulture: string;
    interestFood: string;
    interestNature: string;
    suggestedItineraryTitle: string;
    acceptItineraryBtn: string;
    itineraryAcceptedBadge: string;
    swapActivitiesLabel: string;
    returnDateLabel: string;
    returnTransportLabel: string;
    wantsAirportGuideLabel: string;
    selectGuideLabel: string;
    ticketTitle: string;
    ticketSubtitle: string;
    ticketPassengerLabel: string;
    ticketArrivalLabel: string;
    ticketStayLabel: string;
    ticketActivitiesLabel: string;
    ticketReturnLabel: string;
    ticketReceiptsLabel: string;
    ticketGpsLabel: string;
    ticketSosBtn: string;
    printTicketBtn: string;
    duringTripTitle: string;
    duringTripGpsState: string;
    duringTripChatNote: string;
    duringTripPhaseNotice: string;
    afterTripTitle: string;
    afterTripDesc: string;
  };
  adminPanel: {
    panelBadge: string;
    panelTitle: string;
    panelSubtitle: string;
    securityBanner: string;
    loginTab: string;
    registerInvitedTab: string;
    forgotTab: string;
    emailLabel: string;
    passwordLabel: string;
    displayNameLabel: string;
    signInBtn: string;
    createInvitedAccountBtn: string;
    sendResetBtn: string;
    forgotNotice: string;
    resetSentSuccess: string;
    orDivider: string;
    googleSignInBtn: string;
    emailNotVerifiedTitle: string;
    emailNotVerifiedDesc: string;
    resendVerifyBtn: string;
    refreshVerifyBtn: string;
    verifyEmailSentMsg: string;
    blockedTitle: string;
    blockedDesc: string;
    unauthorizedTitle: string;
    unauthorizedDesc: string;
    inviteHelperNote: string;
    logoutBtn: string;
    // Level labels
    level1Label: string;
    level2Label: string;
    level3Label: string;
    // Strictly 5 Menu Elements
    tabOverview: string;
    tabEntities: string;
    tabVerifications: string;
    tabModeration: string;
    tabReports: string;
    // Header Own Password
    changePasswordBtn: string;
    changePasswordTitle: string;
    currentPasswordLabel: string;
    newPasswordLabel: string;
    updatePasswordBtn: string;
    passwordUpdatedMsg: string;
    googleNoPasswordNotice: string;
    // Visao Geral
    overviewTitle: string;
    liveDbBadge: string;
    kpiVerifiedEntities: string;
    kpiTotalEntities: string;
    kpiPendingVerifications: string;
    kpiRegisteredTourists: string;
    kpiOpenModeration: string;
    categoryBreakdownTitle: string;
    chartNoticeTitle: string;
    chartNoticeDesc: string;
    // Level 1 Confidential Area inside Overview
    level1ConfidentialTitle: string;
    level1ConfidentialSubtitle: string;
    level2And3RestrictedNotice: string;
    inviteMemberTitle: string;
    inviteEmailLabel: string;
    inviteNameLabel: string;
    inviteLevelLabel: string;
    sendInviteBtn: string;
    inviteSentMsg: string;
    teamListTitle: string;
    activeStatus: string;
    blockedStatus: string;
    blockOneClickBtn: string;
    unblockBtn: string;
    pendingInvitesTitle: string;
    revokeInviteBtn: string;
    auditLogTitle: string;
    auditLogEmpty: string;
    // Entidades Tab
    entitiesTitle: string;
    addEntityTitle: string;
    addEntityReadOnlyNote: string;
    entityNameLabel: string;
    categoryLabel: string;
    provinceLabel: string;
    municipalityLabel: string;
    referencePointLabel: string;
    basePriceLabel: string;
    entrancePhotoLabel: string;
    gpsMethodLabel: string;
    gpsMethodPresencial: string;
    gpsMethodPainel: string;
    gpsMethodEndereco: string;
    gpsPainelHint: string;
    gpsEnderecoNote: string;
    badgeStatusLabel: string;
    badgeActive: string;
    badgePending: string;
    badgeExpired: string;
    badgeActiveUntilLabel: string;
    createEntityBtn: string;
    entityCreatedMsg: string;
    filterAllProvinces: string;
    filterAllCategories: string;
    searchEntityPlaceholder: string;
    activeStateLabel: string;
    inactiveStateLabel: string;
    grantBadgeBtn: string;
    removeBadgeBtn: string;
    deactivateBtn: string;
    reactivateBtn: string;
    proposeBadgeTitle: string;
    proposeGrantOption: string;
    proposeRemoveOption: string;
    proposalReasonPlaceholder: string;
    submitProposalBtn: string;
    proposalSubmittedMsg: string;
    noContractsNote: string;
    // Verificacoes Tab
    verificationsTitle: string;
    verificationsSubtitle: string;
    verificationsEmpty: string;
    stageLabel: string;
    stagePendingVisit: string;
    stageDocsChecked: string;
    stageGpsVerified: string;
    stageApproved: string;
    stageRejected: string;
    verificationNotePlaceholder: string;
    saveProgressBtn: string;
    pendingProposalLabel: string;
    approveProposalBtn: string;
    rejectProposalBtn: string;
    // Reclamacoes / Avaliacoes Tab
    moderationTitle: string;
    moderationSubtitle: string;
    logReportTitle: string;
    targetEntityLabel: string;
    sourceTypeLabel: string;
    sourceComplaint: string;
    sourceReview: string;
    reporterLabel: string;
    reasonLabel: string;
    submitReportBtn: string;
    reportsEmpty: string;
    statusOpen: string;
    statusUnderReview: string;
    statusResolved: string;
    statusDismissed: string;
    operationalNoteLabel: string;
    saveOperationalNoteBtn: string;
    resolutionNoteLabel: string;
    resolveBtn: string;
    dismissBtn: string;
    level3ModerationNote: string;
    // Relatorios Tab
    reportsTitle: string;
    reportsSubtitle: string;
    reportsZeroFictionNotice: string;
    exportEntitiesCsv: string;
    exportEntitiesJson: string;
    exportVerificationsCsv: string;
    exportModerationCsv: string;
    exportAuditCsv: string;
    auditExportLevel1Only: string;
    recordsAvailableLabel: string;
  };
  chat: {
    modalTitle: string;
    completeProfileGateTitle: string;
    completeProfileGateDesc: string;
    missingFieldsPrefix: string;
    missingFieldName: string;
    missingFieldPhoto: string;
    missingFieldCountry: string;
    missingFieldLang: string;
    completeNowBtn: string;
    uploadAvatarBtn: string;
    uploadingPhoto: string;
    photoReadyBadge: string;
    loginRequiredTitle: string;
    loginRequiredDesc: string;
    openTouristAreaBtn: string;
    privacyBadgeEntity: string;
    visitsBadgeLabel: string;
    autoTranslateActive: string;
    originalToggle: string;
    translatedToggle: string;
    translationErrorBadge: string;
    retryTranslateBtn: string;
    attachReceiptLabel: string;
    attachLimitHint: string;
    attachedLabel: string;
    downloadReceiptBtn: string;
    seenLabel: string;
    awaitingReplyLabel: string;
    slowReplyBannerTitle: string;
    slowReplyBannerDesc: string;
    openThreadBtn: string;
    responseSpeedLabel: string;
    responseSpeedNone: string;
    realResponsesSuffix: string;
    messagePlaceholder: string;
    sendBtn: string;
    sendingBtn: string;
    emptyMessagesHint: string;
    backToListBtn: string;
    selectThreadHint: string;
    yourWritingLangLabel: string;
    touristRoleNote: string;
  };
}

export const translations: Record<Language, Translations> = {
  pt: {
    nav: {
      explore: 'Explorar',
      categories: 'Categorias',
      provinces: 'Províncias',
      verified: 'Selo Verificado',
      login: 'Entrar',
      startTrip: 'Começar Viagem',
      backToHome: 'Voltar ao Portal Público',
    },
    hero: {
      slogan: 'Angola espera por ti. Nós mostramos o caminho.',
      subtext: 'Hotel, casa, guia, restaurante, transporte. Tudo num só lugar. Com segurança.',
      searchTab: 'Explorar Angola',
      viewMussulo: 'Ilha do Mussulo · Luanda',
      viewKalandula: 'Quedas de Kalandula · Malanje',
      viewSerraLeba: 'Serra da Leba · Namibe',
      viewTundavala: 'Fenda da Tundavala · Huíla',
      viewDesertoNamibe: 'Deserto do Namibe & Arco · Namibe',
      viewBaiaAzul: 'Baía Azul & Caotinha · Benguela',
      viewMbanzaKongo: 'Mbanza Kongo (UNESCO) · Zaire',
    },
    search: {
      whereTo: 'Onde queres ir?',
      selectProvince: 'Seleciona a Província',
      allProvinces: 'Todas as 21 Províncias',
      whatToDo: 'O que queres fazer?',
      allCategories: 'Todas as 6 Categorias',
      when: 'Quando?',
      datePlaceholder: 'Selecionar período',
      searchBtn: 'Pesquisar',
      nearMeBtn: 'Perto de mim',
      gpsMapBtn: 'GPS - Ver no mapa',
      locating: 'A obter localização...',
      locatedMsg: 'Província sugerida com base no seu GPS:',
    },
    journey: {
      badge: 'Linha do Turista',
      title: 'A Tua Jornada em 4 Passos Claros',
      subtitle: 'Sem intermediários desnecessários e com toda a assistência desde a chegada até à despedida.',
      step1Title: 'Cheguei',
      step1Desc: 'Recepção no aeroporto, conectividade local e orientações essenciais de boas-vindas.',
      step2Title: 'Onde Fico',
      step2Desc: 'Hotéis e casas certificados com coordenadas exatas da porta e sem surpresas.',
      step3Title: 'O que Faço',
      step3Desc: 'Gastronomia angolana, trilhas naturais, safaris, história e cultura viva.',
      step4Title: 'Como Volto',
      step4Desc: 'Transportes e traslados verificados com motoristas e itinerários seguros.',
      guideCta: 'Quero ser acompanhado por um guia',
      guideSubtext: 'Guias credenciados e poliglotas prontos para te guiar em qualquer província.',
    },
    provinces: {
      badge: '21 Províncias de Angola',
      title: 'Descobre Angola de Norte a Sul e a Leste',
      subtitle: 'Cada província exibe o número real de operadores verificados em base de dados.',
      entitiesLabel: 'entidades verificadas',
      zeroEntitiesNotice: '0 registos (em fase de auditoria)',
      viewAllProvinces: 'Ver todas as 21 províncias',
      selectedProvince: 'Província Selecionada',
      capital: 'Capital',
      region: 'Região',
      status: 'Estado da Inspeção',
      inspectionsRunning: 'Equipa de verificação em processo de recolha de coordenadas GPS de porta.',
      viewOnMapBtn: 'Ver no Mapa',
      directionsGpsBtn: 'GPS Como Chegar',
      requestGuideInProvinceBtn: 'Quero um guia nesta província',
      filterToolbarTitle: 'Filtro Rápido do Turista',
      maxPriceFilter: 'Faixa de Preço',
      allPrices: 'Todos os preços',
      upTo50k: 'Até 50.000 Kz',
      upTo100k: 'Até 100.000 Kz',
      above100k: 'Mais de 100.000 Kz',
      allCategoriesFilter: 'Todas as categorias',
      primaryEntitiesTitle: 'Entidades Principais desta Província',
      primaryEntitiesSubtitle: 'Operadores com sede física e atividade prioritária estabelecida nesta província.',
      secondaryEntitiesTitle: 'Também trabalham aqui (Secundárias)',
      secondaryEntitiesSubtitle: 'Operadores móveis, guias ou rotas de transporte com cobertura nesta província.',
      daySuggestionBadge: 'Roteiro Recomendado',
      daySuggestionTitle: 'Sugestão de Dia em',
      daySuggestionSubtitle: 'Roteiro elaborado com base nas características e atrações emblemáticas desta província.',
      morningLabel: 'Manhã',
      afternoonLabel: 'Tarde',
      eveningLabel: 'Noite',
      reviewsTitle: 'Avaliações de Turistas nesta Província',
      reviewsSubtitle: 'Comentários auditados de viajantes que concluíram reservas reais nesta província.',
      reviewsEmptyTitle: 'Ainda sem avaliações registadas para esta província',
      reviewsEmptyDesc: 'Assim que as primeiras estadias e passeios forem concluídos por turistas com comprovativo bancário, os comentários reais aparecerão aqui.',
      gpsMapTitle: 'Pinos GPS das Entidades',
      gpsMapSubtitle: 'Coordenadas exatas da porta de entrada recolhidas pela equipa técnica.',
      gpsMapEmptyNotice: 'Nenhuma entidade verificada registada ainda nesta província. As vistorias presenciais estão a decorrer.',
      cardHotel: {
        calendar: 'Ver Calendário',
        reserveBtn: 'Reservar Quarto',
        amenities: 'Comodidades',
      },
      cardHouse: {
        capacity: 'Capacidade',
        perDay: 'por dia',
        reserveBtn: 'Reservar Alojamento',
      },
      cardGuide: {
        age: 'anos',
        languages: 'Idiomas',
        zones: 'Zonas de Atuação',
        specialty: 'Especialidade',
        requestGuideBtn: 'Quero este guia',
      },
      cardRestaurant: {
        dishOfDay: 'Prato do Dia',
        hours: 'Horário',
        menuBtn: 'Ver Menu Completo',
      },
      cardTransport: {
        driver: 'Condutor / Líder',
        duration: 'Duração',
        capacity: 'Lotação',
      },
    },
    categories: {
      badge: 'Ecossistema Turístico',
      title: 'As 6 Categorias Oficiais do NHIMY',
      subtitle: 'Estruturas desenhadas com especificidades reais para cada tipo de serviço turístico e de saúde.',
      hoteis: 'Hotéis',
      hoteisDesc: 'Quartos executivos, resorts de praia, pensões e comodidades com check-in seguro.',
      alojamentos: 'Casas e Alojamentos',
      alojamentosDesc: 'Vivendas no Mussulo, apartamentos urbanos mobilados e lodges sustentáveis.',
      guias: 'Guias Turísticos',
      guiasDesc: 'Profissionais certificados, fluentes em vários idiomas e profundos conhecedores da terra.',
      restaurantes: 'Restaurantes',
      restaurantesDesc: 'Gastronomia rica: Muamba, Mufete, Calulu e culinária internacional de excelência.',
      transportes: 'Transportes e Experiências',
      transportesDesc: 'Viaturas 4x4, transfers de aeroporto, passeios de barco e excursões guiadas.',
      saude: 'Saúde',
      saudeDesc: 'Hospitais, clínicas, farmácias, dentistas, óticas e transporte médico com GPS auditado.',
    },
    verified: {
      badge: 'Garantia de Qualidade',
      title: 'Destaques com Selo NHIMY Verificado',
      subtitle: 'Toda entidade com selo foi fisicamente auditada com foto de entrada e GPS de porta conferidos.',
      ruleNotice: 'Regra estrita: apenas dados reais da base de dados são mostrados.',
      emptyTitle: 'Auditorias de campo em curso',
      emptyDesc: 'A nossa equipa técnica está atualmente a verificar documentação, contratos e coordenadas de porta dos primeiros operadores. Nenhum número é inventado nesta plataforma.',
      previewBadgeToggle: 'Ver prévia do formato do selo verificado',
      verifiedBadgeLabel: 'NHIMY VERIFICADO',
      doorGpsVerified: 'GPS de Porta Auditado',
      referencePoint: 'Ponto de Referência',
      fromPrice: 'A partir de',
      viewGps: 'Ver GPS',
      contactBtn: 'Contacto / Chat',
    },
    testimonials: {
      badge: 'Transparência Total',
      title: 'O Que os Turistas Dizem',
      subtitle: 'Avaliações reais de viajantes que completaram as suas estadias através da plataforma.',
      emptyNoticeTitle: 'Espaço reservado para avaliações reais pós-estadia',
      emptyNoticeDesc: 'No NHIMY TURISMO não existem testemunhos fictícios. As primeiras avaliações serão publicadas assim que os turistas concluírem as suas viagens com comprovativos.',
    },
    sponsors: {
      badge: 'Cooperação Institucional',
      title: 'Parceiros Oficiais do Turismo Angolano',
      subtitle: 'Comprometidos com a valorização, segurança e promoção de Angola para o mundo.',
    },
    footer: {
      brandDesc: 'Plataforma digital integrada de turismo, alojamento, gastronomia, experiências, transportes e orientação turística em Angola.',
      aboutUs: 'Sobre o NHIMY',
      howVerificationWorks: 'Como Funciona o Selo',
      forEntities: 'Para Operadores Turísticos',
      helpCenter: 'Centro de Ajuda',
      contact: 'Fale Connosco',
      safetyTravel: 'Segurança do Turista',
      terms: 'Termos de Utilização',
      privacy: 'Política de Privacidade',
      joinEntityBtn: 'Quero colocar a minha entidade no NHIMY',
      joinEntityDesc: 'Tens um hotel, alojamento, restaurante ou serviço de guia? Junta-te à rede verificada.',
      rights: 'Todos os direitos reservados. Feito com orgulho por e para Angola.',
      angolaProud: 'Angola espera por ti. Nós mostramos o caminho.',
    },
    sos: {
      btnText: 'Apoio NHIMY',
      title: 'Precisas de ajuda? Fala connosco agora',
      desc: 'A nossa equipa de apoio e orientação ao viajante está disponível para te ajudar em qualquer província de Angola.',
      police: '',
      policeNum: '',
      medical: '',
      medicalNum: '',
      firefighters: '',
      firefightersNum: '',
      nhimyHelp: 'Linha Direta de Apoio NHIMY',
      nhimyHelpNum: '+244 923 000 000',
      close: 'Fechar',
    },
    modals: {
      loginTitle: 'Acesso à Plataforma NHIMY',
      loginNotice: 'O sistema de autenticação segura (com contas independentes para Turistas, Entidades e 3 Níveis de Administração) será ativado na Fase de Autenticação.',
      joinTitle: 'Aderir à Rede NHIMY VERIFICADO',
      joinStep1: '1. Solicitação de Cadastro e Contrato Institucional.',
      joinStep2: '2. Visita técnica com recolha de foto da entrada e GPS da porta.',
      joinStep3: '3. Atribuição do Selo Oficial no Painel Administrativo Nível 1 ou 2.',
      joinClose: 'Entendido',
      guideModalTitle: 'Acompanhamento por Guia Turístico',
      guideModalDesc: 'O serviço de ligação direta com guias turísticos certificados de cada província estará disponível na fase seguinte de interação com as entidades.',
    },
    entityPage: {
      backToProvince: 'Voltar à Província',
      testSwitcherLabel: 'Testar Entidade por Categoria:',
      testSampleNotice: 'Exemplo de Teste da Tela 3 (Estrutura real ligada a coordenadas e regras da base de dados — zero avaliações fictícias)',
      goldBadgeLabel: 'NHIMY VERIFICADO',
      verifiedSince: 'Verificado em',
      videoPlaceholderTitle: 'Vídeo Curto de Apresentação (10s)',
      videoPlaceholderSub: 'Espaço reservado para pré-visualização automática da entidade',
      backToPhotoLabel: 'Voltar à Fotografia Principal',
      photoLabel: 'Foto',
      primaryProvinceLabel: 'Província Principal',
      otherProvincesLabel: 'Também opera em',
      reviewsCountZero: '0 avaliações ainda',
      reviewsLabel: 'avaliações verificadas',
      gpsDirectionsBtn: 'GPS - Como Chegar',
      directChatBtn: 'Chat Direto',
      bookNowBtn: 'Reservar',
      locationTitle: 'Localização Exata & Acesso à Porta',
      entrancePhotoLabel: 'Foto Real da Entrada / Fachada',
      referencePointLabel: 'Ponto de Referência',
      distanceSlotTitle: 'Distância a partir de ti',
      distanceSlotPending: 'Cálculo de rota e distância em tempo real será ativado na Fase 8 (GPS Completo)',
      coordinatesLabel: 'Coordenadas da Porta',
      servicesTitle: 'Serviços e Ofertas da Entidade',
      hotelRoomsTitle: 'Quartos Disponíveis & Tarifas',
      hotelExtraServicesTitle: 'Serviços Adicionais do Hotel',
      roomVideoBadge: 'Vídeo do Quarto',
      roomAvailable: 'Disponível',
      roomOccupied: 'Ocupado',
      guestsCapacity: 'hóspedes',
      includedLabel: 'Incluído',
      houseOptionsTitle: 'Opções de Alojamento (Casa Completa ou Quartos)',
      houseAmenitiesTitle: 'Comodidades Incluídas',
      bedroomsLabel: 'quartos',
      guideExcursionsTitle: 'Excursões & Roteiros Oferecidos',
      guideLanguagesLabel: 'Idiomas do Guia',
      excursionGpsLabel: 'Ponto GPS da Excursão',
      restaurantDailyDishTitle: 'Prato do Dia (Hoje)',
      availableUntilLabel: 'Disponível até às',
      restaurantMenuTitle: 'Menu Completo com Fotografia',
      photoRuleNote: 'Regra de qualidade NHIMY: pratos sem fotografia real não são exibidos no menu público.',
      transportPackagesTitle: 'Frota, Viaturas e Experiências',
      driverLeaderLabel: 'Motorista / Guia Responsável',
      vehicleLabel: 'Viatura / Equipamento',
      includesLabel: 'O que inclui',
      availabilityTitle: 'Calendário de Disponibilidade',
      availabilitySubtitle: 'Estado em tempo real conforme registado na base de dados da entidade',
      statusAvailable: 'Livre',
      statusLimited: 'Quase cheio',
      statusOccupied: 'Ocupado',
      currencyTitle: 'Conversão Transparente de Preços',
      currencyNote: 'Valor base definido em Kwanzas pela própria entidade (USD e EUR indicativos de referência).',
      smartSuggestionsTitle: 'Sugestão Inteligente na Região',
      smartSuggestionsSubtitle: 'Outras entidades verificadas relacionadas na mesma área para completar a tua viagem',
      viewEntityBtn: 'Ver Página da Entidade',
      whyTrustTitle: 'Por que confiar nesta entidade?',
      whyTrustSubtitle: 'Verificação presencial rigorosa realizada pela equipa técnica do NHIMY TURISMO',
      trustBadgeTitle: 'Selo Dourado Ativo',
      trustBadgeDesc: 'Contrato validado e auditoria técnica concluída com sucesso.',
      trustPhotosTitle: 'Fotos Reais da Porta',
      trustPhotosDesc: 'Entrada física e coordenadas registadas no local pela nossa equipa.',
      trustReviewsTitle: 'Avaliações Autênticas',
      trustReviewsDesc: 'Apenas turistas com reserva concluída e comprovada podem avaliar.',
      viewDocsBtn: 'Ver documentos de verificação',
      docsModalTitle: 'Dossier de Verificação Documental',
      docsModalSubtitle: 'Controlo de conformidade e auditoria presencial NHIMY',
      docsModalPlaceholderNote: 'A visualização segura dos anexos contratuais e alvarás será ligada ao repositório de documentos auditados na fase do Painel Administrativo.',
      reviewsTitle: 'Avaliações de Turistas',
      reviewsRuleBadge: 'Exclusivo para reservas comprovadas',
      reviewsEmptyTitle: 'Ainda sem avaliações registadas',
      reviewsEmptyDesc: 'Esta entidade ainda não recebeu avaliações verificadas. Nenhuma avaliação é inventada ou importada.',
      reviewEligibilityNotice: 'Regra de Transparência: Só podes publicar uma avaliação após concluíres uma reserva real e visita confirmada nesta entidade.',
    },
    entityPanel: {
      panelBadge: 'Área Privada da Entidade',
      panelTitle: 'Painel de Gestão da Entidade',
      logoutBtn: 'Terminar Sessão',
      viewMyPublicPageBtn: 'Ver a minha página como o turista vê',
      backToPanelBtn: 'Voltar ao Painel da Entidade',
      securityBanner: 'Acesso exclusivo por conta de Entidade. A tua password é privada — a equipa NHIMY nunca a vê nem a repõe manualmente.',
      loginTab: 'Entrar',
      registerTab: 'Criar Conta',
      forgotTab: 'Esqueci a password',
      emailLabel: 'E-mail da Entidade',
      passwordLabel: 'Password Própria',
      displayNameLabel: 'Nome do Responsável / Operador',
      signInBtn: 'Entrar no Painel',
      createAccountBtn: 'Registar Conta de Entidade',
      sendResetBtn: 'Enviar link seguro de recuperação',
      forgotNotice: 'A reposição é feita exclusivamente por ti através de link/código seguro enviado para o teu e-mail.',
      resetSentSuccess: 'Link seguro de recuperação enviado para o teu e-mail. Verifica a caixa de entrada e spam.',
      orDivider: 'ou aceder com conta Google',
      googleSignInBtn: 'Continuar com Google',
      emailNotVerifiedTitle: 'Confirma o teu e-mail antes de aceder aos dados privados',
      emailNotVerifiedDesc: 'Enviámos um link de verificação para o teu e-mail. Só contas verificadas podem gravar dados na base de dados NHIMY.',
      resendVerifyBtn: 'Reenviar E-mail de Verificação',
      refreshVerifyBtn: 'Já confirmei o meu e-mail',
      verifyEmailSentMsg: 'E-mail de verificação reenviado com sucesso.',
      roleDeniedTitle: 'Acesso restrito a contas de Entidade',
      roleDeniedDesc: 'Esta sessão não tem nível de permissão de Entidade (turistas e administradores usam áreas separadas).',
      emailProviderNoticeTitle: 'Ativação de E-mail/Password no Firebase Console',
      emailProviderNoticeSteps: 'O projeto Firebase exige que o provedor "Email/Password" esteja ativo em Authentication > Sign-in method para registos diretos com senha, ou podes usar "Continuar com Google" imediatamente.',
      onboardingTitle: 'Configuração Inicial da Tua Entidade',
      onboardingSubtitle: 'Define os dados base da tua operação turística. Todas as métricas começam em zero até existirem movimentos reais.',
      entityNameLabel: 'Nome Oficial da Entidade',
      categoryLabel: 'Categoria Principal',
      primaryProvinceLabel: 'Província Principal',
      municipalityLabel: 'Município / Bairro',
      referencePointLabel: 'Ponto de Referência Exato',
      basePriceLabel: 'Preço Base (Kz)',
      createProfileBtn: 'Criar Painel da Entidade',
      tabOverview: 'Visão Geral',
      tabMessages: 'Mensagens',
      tabBookings: 'Reservas',
      tabCalendar: 'Calendário',
      tabReviews: 'Avaliações',
      tabGps: 'Localização GPS',
      tabAccount: 'Minha Conta',
      tabPayments: 'Pagamentos',
      tabCategoryModule: 'Módulo da Categoria',
      bookingsTodayLabel: 'Reservas de Hoje',
      newMessagesLabel: 'Mensagens Novas',
      badgeStatusLabel: 'Estado do Selo NHIMY',
      badgeActiveUntilPrefix: 'Ativo até',
      badgePendingLabel: 'Em Auditoria Presencial (Pendente)',
      badgeExpiredLabel: 'Selo Expirado — Renovar',
      zeroFictionPanelNote: 'Transparência absoluta: todos os contadores refletem exclusivamente registos reais desta entidade na base de dados.',
      messagesTitle: 'Conversas com Turistas',
      messagesPhaseNotice: 'Chat direto ao vivo com tradução automática (PT/EN/FR) e registo de comprovativos. Só vês nome, foto, país, idioma e nº de visitas do turista.',
      messagesEmpty: 'Ainda não existem mensagens de turistas para esta entidade.',
      countryLabel: 'País',
      languageLabel: 'Idioma',
      unreadLabel: 'não lidas',
      bookingsTitle: 'Gestão de Reservas',
      bookingsPhaseNotice: 'Podes confirmar pedidos pendentes em 1 clique. O fluxo completo de comprovativo e chat abre na Fase 9.',
      bookingsEmpty: 'Ainda não existem reservas registadas para esta entidade.',
      statusPending: 'Pendente',
      statusConfirmed: 'Confirmada',
      statusCancelled: 'Cancelada',
      confirmOneClickBtn: 'Confirmar (1 clique)',
      cancelBookingBtn: 'Cancelar',
      calendarTitle: 'Calendário de Disponibilidade & Tarifas',
      calendarSubtitle: 'Define a disponibilidade e o preço em Kwanzas por data e quarto/serviço.',
      selectDateLabel: 'Data',
      selectServiceLabel: 'Quarto ou Serviço',
      dayStatusLabel: 'Estado da Data',
      dayPriceLabel: 'Tarifa do Dia (Kz)',
      saveSlotBtn: 'Guardar Data no Calendário',
      savedSuccess: 'Alterações guardadas na base de dados.',
      reviewsEmptyPanel: 'Ainda não existem avaliações verificadas para responder.',
      replyPlaceholder: 'Escreve a tua resposta oficial como entidade...',
      sendReplyBtn: 'Publicar Resposta',
      repliedBadge: 'Respondida em',
      gpsTitle: 'A Minha Localização & Pino de Porta',
      gpsSubtitle: 'Clica ou arrasta o pino no mapa exatamente até à porta de entrada da tua entidade.',
      gpsPhaseNotice: 'Coordenadas reais da porta guardadas na base de dados. Cálculo de distância e rota ao vivo fica para a Fase 8.',
      dragPinHint: 'Clica ou arrasta o pino no quadro abaixo para ajustar Latitude/Longitude da porta:',
      entrancePhotoUrlLabel: 'URL da Fotografia Real da Entrada',
      otherProvincesLabel: 'Outras Províncias onde Trabalha',
      saveLocationBtn: 'Guardar Localização da Porta',
      accountTitle: 'Segurança da Conta da Entidade',
      accountEmailReadonly: 'E-mail de Acesso',
      accountRoleReadonly: 'Nível de Permissão',
      changePasswordTitle: 'Alterar a Minha Password',
      currentPasswordLabel: 'Password Atual',
      newPasswordLabel: 'Nova Password (mín. 6 caracteres)',
      updatePasswordBtn: 'Atualizar Password',
      passwordUpdatedMsg: 'Password alterada com segurança.',
      paymentsTitle: 'Os Meus Métodos de Pagamento',
      paymentsSubtitle: 'Seleciona os meios aceites pela tua entidade para informar o turista.',
      paymentsNoProcessNotice: 'Aviso Legal NHIMY: A plataforma nunca processa nem retém pagamentos. Esta lista serve exclusivamente para informar o turista antes da reserva.',
      paymentInstructionsLabel: 'Instruções de Pagamento para o Turista (opcional)',
      savePaymentsBtn: 'Guardar Métodos de Pagamento',
      hotelRoomsHeading: 'Os Meus Quartos',
      hotelServicesHeading: 'Os Meus Serviços Adicionais',
      houseModuleHeading: 'Dados da Casa & Modalidade de Aluguer',
      houseRulesHeading: 'Regras da Casa',
      guideProfileHeading: 'Perfil do Guia Turístico',
      guideExcursionsHeading: 'Os Meus Serviços / Excursões',
      restaurantDailyDishHeading: 'Prato do Dia (Destaque Diário)',
      restaurantDailyDishReminder: 'Lembrete Diário: Ainda não publicaste o Prato do Dia de hoje! Publica para atrair turistas agora.',
      restaurantMenuHeading: 'Menu do Restaurante (Fotografia Obrigatória)',
      restaurantPhotoRequiredWarn: 'Regra de Qualidade NHIMY: Pratos sem fotografia não aparecem no menu público. Preenche o URL da foto.',
      transportModuleHeading: 'Viaturas, Motorista & Experiências',
      transportVideoRequiredWarn: 'Obrigatório: Indica o URL do vídeo da viatura ou experiência para publicar.',
      addNewItemBtn: 'Adicionar Novo Registo',
      itemNameLabel: 'Nome / Título',
      itemDescLabel: 'Descrição / Detalhes',
      itemPhotoLabel: 'URL da Fotografia',
      itemVideoLabel: 'URL do Vídeo',
      itemPriceLabel: 'Preço (Kz)',
      itemCapacityLabel: 'Capacidade (pessoas)',
      itemAvailableLabel: 'Disponível agora',
      itemDurationLabel: 'Duração',
      itemDriverLabel: 'Motorista / Responsável',
      itemVehicleLabel: 'Viatura / Equipamento',
      gpsStartLabel: 'Ponto GPS de Partida',
      gpsEndLabel: 'Ponto GPS de Chegada',
      deleteItemBtn: 'Remover',
      saveChangesBtn: 'Guardar Alterações',
    },
    touristArea: {
      areaBadge: 'Área Privada do Turista',
      areaTitle: 'Perfil do Turista & Linha do Turista',
      securityBanner: 'A tua conta e password são geridas exclusivamente por ti. A equipa NHIMY nunca vê nem repõe a tua palavra-passe.',
      roleDeniedTitle: 'Acesso Exclusivo a Contas de Turista',
      roleDeniedDesc: 'Esta conta pertence ao perfil de Entidade. Para aceder à Área do Turista, inicia sessão com uma conta de Turista.',
      onboardingTitle: 'Completa o teu Perfil de Viajante',
      onboardingSubtitle: 'Define apenas os teus dados essenciais e decide se queres partilhar a tua localização GPS.',
      fullNameLabel: 'Nome Completo',
      photoUrlLabel: 'Fotografia de Perfil (obrigatória para o chat)',
      countryLabel: 'País de Origem',
      preferredLangLabel: 'Idioma Preferido',
      gpsToggleInitialLabel: 'Partilhar a minha localização GPS (podes desligar a qualquer momento)',
      createProfileBtn: 'Entrar na Minha Área de Turista',
      tabProfile: 'O Meu Perfil & Privacidade',
      tabJourney: 'Linha do Turista (7 Passos)',
      tabBookings: 'As Minhas Reservas',
      tabConversations: 'As Minhas Conversas',
      tabFavorites: 'Os Meus Favoritos',
      tabReviews: 'As Minhas Avaliações',
      tabAccount: 'Segurança da Conta',
      privacyTitle: 'Escudo de Privacidade do Turista',
      privacyRuleSummary: 'Quando falas com uma entidade, ela vê exclusivamente estes 5 dados mínimos — nada mais:',
      privacyVisibleToEntityLabel: 'Visível para a Entidade no Chat',
      privacyHiddenFromEntityLabel: 'Sempre oculto (e-mail, reservas, favoritos, comprovativos, roteiro)',
      visitsCountLabel: 'Visitas registadas a Angola',
      gpsCardTitle: 'A Minha Localização (Controlo GPS)',
      gpsCardDesc: 'Tu decides se queres partilhar a localização GPS durante a viagem.',
      gpsOnLabel: 'Partilha GPS Ativada',
      gpsOffLabel: 'Partilha GPS Desligada',
      gpsPhase8Notice: 'Preferência guardada na base de dados. Cálculo real de distância e rotas GPS ao vivo ativos.',
      saveProfileBtn: 'Guardar Dados do Perfil',
      profileSavedMsg: 'Perfil de turista atualizado com segurança.',
      bookingsTitle: 'As Minhas Reservas & Comprovativos',
      bookingsSubtitle: 'Histórico real das tuas reservas na plataforma e comprovativos guardados.',
      bookingsEmpty: 'Ainda não efetuaste nenhuma reserva na plataforma (0 registos).',
      receiptRefLabel: 'Referência do Comprovativo',
      receiptUrlLabel: 'URL do Comprovativo Guardado',
      attachReceiptBtn: 'Guardar Comprovativo',
      statusPending: 'Pendente',
      statusConfirmed: 'Confirmada',
      statusCompleted: 'Concluída (Usada)',
      statusCancelled: 'Cancelada',
      conversationsTitle: 'As Minhas Conversas (por Entidade)',
      conversationsSubtitle: 'Cada conversa é separada por entidade turística e ligada à base de dados.',
      conversationsEmpty: 'Ainda não tens conversas iniciadas com entidades.',
      conversationsPhase9Notice: 'Chat direto ao vivo ativo com tradução automática (PT/EN/FR) e envio seguro de comprovativos.',
      favoritesTitle: 'Os Meus Favoritos Guardados',
      favoritesSubtitle: 'Hotéis, casas, guias, restaurantes e transportes guardados para a tua viagem.',
      favoritesEmpty: 'Ainda não guardaste nenhuma entidade nos teus favoritos.',
      addFavoriteBtn: 'Guardar nos Favoritos',
      removeFavoriteBtn: 'Remover',
      savedInFavorites: 'Nos Favoritos',
      quickAddFromVerifiedLabel: 'Guardar rapidamente a partir das entidades de referência:',
      reviewsTitle: 'As Minhas Avaliações (Apenas o que Realmente Usaste)',
      reviewsRuleBanner: 'Regra de Transparência NHIMY: Só podes avaliar entidades onde tenhas uma reserva concluída e utilizada.',
      reviewsEmpty: 'Ainda não publicaste nenhuma avaliação.',
      noCompletedBookingsNotice: 'Ainda não tens reservas concluídas para avaliar. Assim que concluires uma estadia ou serviço real, o formulário desbloqueia-se automaticamente.',
      selectCompletedBookingLabel: 'Serviço Utilizado',
      ratingLabel: 'Classificação (1 a 5)',
      commentLabel: 'O teu comentário real',
      submitReviewBtn: 'Publicar Avaliação Verificada',
      journeyHeaderTitle: 'Linha do Turista — O Teu Plano em 7 Passos',
      journeyHeaderSubtitle: 'Planeia do desembarque ao regresso e gera o teu Bilhete Consolidado NHIMY.',
      saveJourneyBtn: 'Guardar Progresso na Base',
      journeySavedMsg: 'Linha do Turista guardada com segurança.',
      step1Title: '1. Cheguei',
      step2Title: '2. Onde Fico',
      step3Title: '3. O que Faço',
      step4Title: '4. Como Volto',
      step5Title: '5. O Meu Resumo',
      step6Title: '6. Durante a Viagem',
      step7Title: '7. Depois da Viagem',
      arrivalDateLabel: 'Data de Chegada',
      airportLabel: 'Aeroporto de Chegada',
      arrivalTimeLabel: 'Hora Prevista',
      destinationProvLabel: 'Província de Destino',
      suggestedTransportLabel: 'Sugestões de Transporte Verificado nesta Província',
      selectTransportBtn: 'Selecionar Transporte',
      selectedLabel: 'Selecionado',
      noTransportInProvNotice: 'Sem transportes registados nesta província ainda. Podes explorar noutra província ou avançar.',
      checkInLabel: 'Check-in',
      checkOutLabel: 'Check-out',
      availableStaysTitle: 'Hotéis e Alojamentos com Calendário Livre para esta Data',
      noAvailableStayNotice: 'Nenhum hotel ou casa tem disponibilidade registada para esta data exata nesta província.',
      selectStayBtn: 'Escolher Estadia',
      interestsLabel: 'Os Teus Interesses na Viagem',
      interestBeach: 'Praia & Mar',
      interestCulture: 'Cultura & História',
      interestFood: 'Gastronomia Angolana',
      interestNature: 'Natureza & Paisagens',
      suggestedItineraryTitle: 'Roteiro Sugerido para a Província',
      acceptItineraryBtn: 'Aceitar Roteiro Sugerido',
      itineraryAcceptedBadge: 'Roteiro Aceite',
      swapActivitiesLabel: 'Ou troca/adiciona atividades reais da província:',
      returnDateLabel: 'Data de Regresso',
      returnTransportLabel: 'Transporte para Regresso ao Aeroporto',
      wantsAirportGuideLabel: 'Quero um guia de acompanhamento até ao aeroporto',
      selectGuideLabel: 'Escolher Guia Disponível',
      ticketTitle: 'Bilhete Consolidado — O Meu Resumo NHIMY',
      ticketSubtitle: 'Todos os elementos da tua viagem reunidos num único cartão oficial.',
      ticketPassengerLabel: 'Viajante',
      ticketArrivalLabel: 'Chegada & Transporte',
      ticketStayLabel: 'Alojamento / Estadia',
      ticketActivitiesLabel: 'Interesses & Roteiro',
      ticketReturnLabel: 'Regresso & Guia ao Aeroporto',
      ticketReceiptsLabel: 'Comprovativos Guardados',
      ticketGpsLabel: 'Estado GPS',
      ticketSosBtn: 'Apoio SOS NHIMY',
      printTicketBtn: 'Imprimir Bilhete',
      duringTripTitle: 'Durante a Viagem — Acompanhamento da Estadia',
      duringTripGpsState: 'Estado atual da tua partilha de GPS:',
      duringTripChatNote: 'Conversas ativas com entidades para esta viagem:',
      duringTripPhaseNotice: 'Navegação GPS real e chat direto traduzido (PT/EN/FR) operacionais durante toda a estadia.',
      afterTripTitle: 'Depois da Viagem — Avalia Apenas o que Usaste',
      afterTripDesc: 'Avaliações são aceites exclusivamente para serviços ligados a reservas concluídas e usadas.',
    },
    adminPanel: {
      panelBadge: 'Administração Interna',
      panelTitle: 'Painel Administrativo NHIMY',
      panelSubtitle: 'Governação oficial do ecossistema, verificações e selos.',
      securityBanner: 'Acesso restrito à equipa NHIMY com controlo por níveis e registo de auditoria imutável.',
      loginTab: 'Entrar',
      registerInvitedTab: 'Ativar Convite',
      forgotTab: 'Esqueci a password',
      emailLabel: 'E-mail Institucional / Pessoal',
      passwordLabel: 'Password própria',
      displayNameLabel: 'Nome Completo',
      signInBtn: 'Entrar no Painel NHIMY',
      createInvitedAccountBtn: 'Criar Conta com Convite',
      sendResetBtn: 'Enviar Link de Recuperação',
      forgotNotice: 'Geres a tua password sozinho. Receberás um link oficial de reposição no teu e-mail.',
      resetSentSuccess: 'E-mail de recuperação enviado. Verifica a tua caixa de entrada.',
      orDivider: 'ou',
      googleSignInBtn: 'Entrar com Google',
      emailNotVerifiedTitle: 'Confirma o teu e-mail primeiro',
      emailNotVerifiedDesc: 'Por segurança da equipa NHIMY, só podes entrar no painel após validar o teu endereço de e-mail.',
      resendVerifyBtn: 'Reenviar E-mail de Verificação',
      refreshVerifyBtn: 'Já confirmei o e-mail',
      verifyEmailSentMsg: 'E-mail de verificação reenviado.',
      blockedTitle: 'Conta Bloqueada pelo Proprietário',
      blockedDesc: 'Esta conta foi desativada por saída da equipa ou medida de segurança. Todas as permissões foram revogadas.',
      unauthorizedTitle: 'Acesso Não Autorizado',
      unauthorizedDesc: 'Este e-mail não possui acesso ativo ou convite emitido pelo Proprietário (Nível 1) da NHIMY.',
      inviteHelperNote: 'Só membros previamente convidados pelo Proprietário (Nível 1) podem ativar conta aqui.',
      logoutBtn: 'Terminar Sessão',
      level1Label: 'Nível 1 · Proprietário',
      level2Label: 'Nível 2 · Segundo Responsável',
      level3Label: 'Nível 3 · Operacional',
      tabOverview: 'Visão Geral',
      tabEntities: 'Entidades',
      tabVerifications: 'Verificações',
      tabModeration: 'Reclamações / Avaliações',
      tabReports: 'Relatórios',
      changePasswordBtn: 'Alterar Password',
      changePasswordTitle: 'Alterar a Minha Password',
      currentPasswordLabel: 'Password Atual',
      newPasswordLabel: 'Nova Password (mín. 6 car.)',
      updatePasswordBtn: 'Atualizar Password',
      passwordUpdatedMsg: 'Password atualizada e registada em auditoria.',
      googleNoPasswordNotice: 'Iniciaste sessão via Google. A password é gerida na tua conta Google.',
      overviewTitle: 'Visão Geral em Tempo Real',
      liveDbBadge: 'Base de Dados Ao Vivo',
      kpiVerifiedEntities: 'Entidades Verificadas',
      kpiTotalEntities: 'Total de Entidades',
      kpiPendingVerifications: 'Verificações / Propostas',
      kpiRegisteredTourists: 'Turistas Registados',
      kpiOpenModeration: 'Ocorrências Abertas',
      categoryBreakdownTitle: 'Distribuição Real por Categoria',
      chartNoticeTitle: 'Gráfico Temporal Indisponível',
      chartNoticeDesc: 'Sem dados históricos temporais suficientes para gerar um gráfico real de evolução. Mostramos apenas contagens reais ao vivo.',
      level1ConfidentialTitle: 'Área Confidencial Nível 1 · Equipa & Auditoria',
      level1ConfidentialSubtitle: 'Exclusivo do Proprietário: gestão de níveis, bloqueio em 1 clique e histórico de ações.',
      level2And3RestrictedNotice: 'A gestão da equipa e o registo de auditoria confidencial são exclusivos do Nível 1 (Proprietário).',
      inviteMemberTitle: 'Convidar Membro da Equipa (Nível 2 ou 3)',
      inviteEmailLabel: 'E-mail do Membro',
      inviteNameLabel: 'Nome do Membro',
      inviteLevelLabel: 'Nível de Acesso',
      sendInviteBtn: 'Emitir Convite',
      inviteSentMsg: 'Convite registado. O membro já pode ativar conta no painel.',
      teamListTitle: 'Membros Ativos e Bloqueados',
      activeStatus: 'Ativo',
      blockedStatus: 'Bloqueado',
      blockOneClickBtn: 'Bloquear em 1 Clique',
      unblockBtn: 'Reativar Acesso',
      pendingInvitesTitle: 'Convites Emitidos',
      revokeInviteBtn: 'Revogar',
      auditLogTitle: 'Registo de Auditoria (Quem, Quando, O que Fez)',
      auditLogEmpty: 'Ainda não existem registos de auditoria.',
      entitiesTitle: 'Gestão de Entidades',
      addEntityTitle: 'Adicionar Nova Entidade (Nível 1 e 2)',
      addEntityReadOnlyNote: 'Modo Nível 3 (Operacional): podes consultar entidades e propor alterações de selo para decisão do Nível 1 ou 2.',
      entityNameLabel: 'Nome da Entidade',
      categoryLabel: 'Categoria',
      provinceLabel: 'Província Principal',
      municipalityLabel: 'Município',
      referencePointLabel: 'Ponto de Referência / Endereço',
      basePriceLabel: 'Preço Base (Kz)',
      entrancePhotoLabel: 'Foto da Entrada (URL)',
      gpsMethodLabel: 'Método de Marcação GPS (Fase 1)',
      gpsMethodPresencial: '1. Coordenadas Presenciais',
      gpsMethodPainel: '2. Pino no Painel',
      gpsMethodEndereco: '3. Endereço Escrito / Referência',
      gpsPainelHint: 'Clica ou toca na área abaixo para marcar a localização exata em Angola.',
      gpsEnderecoNote: 'O endereço escrito e município ficam gravados com coordenadas centro da província até inspeção presencial.',
      badgeStatusLabel: 'Estado do Selo',
      badgeActive: 'Selo Ativo',
      badgePending: 'Pendente',
      badgeExpired: 'Expirado / Removido',
      badgeActiveUntilLabel: 'Selo ativo até (data)',
      createEntityBtn: 'Registar Entidade',
      entityCreatedMsg: 'Entidade adicionada à base de dados.',
      filterAllProvinces: 'Todas as Províncias',
      filterAllCategories: 'Todas as Categorias',
      searchEntityPlaceholder: 'Pesquisar por nome ou município...',
      activeStateLabel: 'Visível',
      inactiveStateLabel: 'Desativada',
      grantBadgeBtn: 'Atribuir Selo',
      removeBadgeBtn: 'Remover Selo',
      deactivateBtn: 'Desativar',
      reactivateBtn: 'Reativar',
      proposeBadgeTitle: 'Propor Ação de Selo (Operacional)',
      proposeGrantOption: 'Propor Atribuição de Selo',
      proposeRemoveOption: 'Propor Remoção de Selo',
      proposalReasonPlaceholder: 'Motivo técnico da proposta...',
      submitProposalBtn: 'Enviar Proposta',
      proposalSubmittedMsg: 'Proposta submetida ao Nível 1 ou 2.',
      noContractsNote: 'Sem contratos financeiros neste painel — apenas estado operacional e "Selo ativo até [data]".',
      verificationsTitle: 'Processo de Verificações & Propostas de Selo',
      verificationsSubtitle: 'Acompanhamento de vistorias pendentes e validação de propostas do Nível 3.',
      verificationsEmpty: 'Nenhuma verificação pendente ou proposta por decidir.',
      stageLabel: 'Fase do Processo',
      stagePendingVisit: 'Visita Pendente',
      stageDocsChecked: 'Documentos Conferidos',
      stageGpsVerified: 'GPS Verificado',
      stageApproved: 'Aprovado',
      stageRejected: 'Rejeitado',
      verificationNotePlaceholder: 'Nota operacional da vistoria...',
      saveProgressBtn: 'Guardar Etapa',
      pendingProposalLabel: 'Proposta Nível 3 Pendente',
      approveProposalBtn: 'Aprovar Decisão',
      rejectProposalBtn: 'Rejeitar Proposta',
      moderationTitle: 'Reclamações & Moderação de Avaliações',
      moderationSubtitle: 'Registo e tratamento de reclamações ou avaliações reportadas.',
      logReportTitle: 'Registar Nova Ocorrência / Denúncia',
      targetEntityLabel: 'Entidade Alvo',
      sourceTypeLabel: 'Tipo de Ocorrência',
      sourceComplaint: 'Reclamação de Turista',
      sourceReview: 'Avaliação Reportada',
      reporterLabel: 'Identificação do Reportante',
      reasonLabel: 'Descrição / Motivo',
      submitReportBtn: 'Registar Ocorrência',
      reportsEmpty: 'Sem reclamações ou avaliações denunciadas neste momento.',
      statusOpen: 'Aberta',
      statusUnderReview: 'Em Análise',
      statusResolved: 'Resolvida',
      statusDismissed: 'Arquivada',
      operationalNoteLabel: 'Nota Operacional',
      saveOperationalNoteBtn: 'Guardar Nota',
      resolutionNoteLabel: 'Nota de Decisão Final',
      resolveBtn: 'Resolver (Nível 1/2)',
      dismissBtn: 'Arquivar (Nível 1/2)',
      level3ModerationNote: 'Nível 3 pode registar notas operacionais; apenas Nível 1 ou 2 fecha a decisão.',
      reportsTitle: 'Relatórios & Exportação de Dados Reais',
      reportsSubtitle: 'Exportação direta da base de dados atual sem qualquer projeção artificial.',
      reportsZeroFictionNotice: 'Todos os ficheiros exportam exclusivamente os registos reais existentes na Firestore neste instante.',
      exportEntitiesCsv: 'Exportar Entidades (CSV)',
      exportEntitiesJson: 'Exportar Entidades (JSON)',
      exportVerificationsCsv: 'Exportar Verificações (CSV)',
      exportModerationCsv: 'Exportar Ocorrências (CSV)',
      exportAuditCsv: 'Exportar Auditoria Confidencial (CSV)',
      auditExportLevel1Only: 'Exportação de auditoria disponível apenas para Nível 1 (Proprietário).',
      recordsAvailableLabel: 'registos reais disponíveis',
    },
    chat: {
      modalTitle: 'Chat Direto com Entidade',
      completeProfileGateTitle: 'Completa o teu Perfil para Iniciar o Chat',
      completeProfileGateDesc: 'Por segurança e transparência, o chat só abre depois de preencheres nome, fotografia, país e idioma preferido.',
      missingFieldsPrefix: 'Em falta:',
      missingFieldName: 'Nome',
      missingFieldPhoto: 'Fotografia',
      missingFieldCountry: 'País',
      missingFieldLang: 'Idioma',
      completeNowBtn: 'Guardar Perfil e Abrir Chat',
      uploadAvatarBtn: 'Carregar Foto',
      uploadingPhoto: 'A otimizar foto...',
      photoReadyBadge: 'Foto pronta',
      loginRequiredTitle: 'Inicia Sessão como Turista',
      loginRequiredDesc: 'Para enviar mensagens traduzidas e comprovativos em segurança, entra na tua conta de turista verificada.',
      openTouristAreaBtn: 'Abrir Área do Turista / Entrar',
      privacyBadgeEntity: 'Dados visíveis para a entidade: apenas nome, foto, país, idioma e visitas',
      visitsBadgeLabel: 'visitas',
      autoTranslateActive: 'Tradução automática PT / EN / FR ativa',
      originalToggle: 'Ver original',
      translatedToggle: 'Ver tradução',
      translationErrorBadge: 'Tradução indisponível no momento',
      retryTranslateBtn: 'Tentar traduzir novamente',
      attachReceiptLabel: 'Anexar Comprovativo',
      attachLimitHint: 'JPG/PNG/WebP ou PDF (até 260 KB)',
      attachedLabel: 'Comprovativo anexado',
      downloadReceiptBtn: 'Abrir / Descarregar',
      seenLabel: 'Visto',
      awaitingReplyLabel: 'A aguardar resposta há',
      slowReplyBannerTitle: 'Lembrete de Resposta Pendente',
      slowReplyBannerDesc: 'Tens conversas com turistas à espera de resposta há mais de 15 minutos:',
      openThreadBtn: 'Responder Agora',
      responseSpeedLabel: 'Tempo médio de resposta',
      responseSpeedNone: 'Sem histórico de resposta',
      realResponsesSuffix: 'respostas reais',
      messagePlaceholder: 'Escreve a tua mensagem no teu idioma...',
      sendBtn: 'Enviar',
      sendingBtn: 'A traduzir e enviar...',
      emptyMessagesHint: 'Inicia a conversa escrevendo abaixo. Cada lado lê na sua própria língua.',
      backToListBtn: 'Conversas',
      selectThreadHint: 'Seleciona uma conversa para abrir as mensagens.',
      yourWritingLangLabel: 'A escrever em',
      touristRoleNote: 'Sem custódia bancária: os comprovativos ficam guardados apenas nesta conversa privada.',
    },
  },
  en: {
    nav: {
      explore: 'Explore',
      categories: 'Categories',
      provinces: 'Provinces',
      verified: 'Verified Badge',
      login: 'Sign In',
      startTrip: 'Start Journey',
      backToHome: 'Back to Main Portal',
    },
    hero: {
      slogan: 'Angola awaits you. We show the way.',
      subtext: 'Hotel, home, guide, restaurant, transport. All in one place. With safety.',
      searchTab: 'Explore Angola',
      viewMussulo: 'Mussulo Island · Luanda',
      viewKalandula: 'Kalandula Falls · Malanje',
      viewSerraLeba: 'Serra da Leba Pass · Namibe',
      viewTundavala: 'Tundavala Gap · Huíla',
      viewDesertoNamibe: 'Namib Desert & Arco · Namibe',
      viewBaiaAzul: 'Baía Azul & Caotinha · Benguela',
      viewMbanzaKongo: 'Mbanza Kongo (UNESCO) · Zaire',
    },
    search: {
      whereTo: 'Where do you want to go?',
      selectProvince: 'Select Province',
      allProvinces: 'All 21 Provinces',
      whatToDo: 'What do you want to do?',
      allCategories: 'All 6 Categories',
      when: 'When?',
      datePlaceholder: 'Select travel dates',
      searchBtn: 'Search',
      nearMeBtn: 'Near me',
      gpsMapBtn: 'GPS - View on map',
      locating: 'Getting location...',
      locatedMsg: 'Suggested province based on your GPS:',
    },
    journey: {
      badge: 'Tourist Journey',
      title: 'Your Journey in 4 Clear Steps',
      subtitle: 'Without unnecessary middlemen and with full assistance from arrival to departure.',
      step1Title: 'Arrived',
      step1Desc: 'Airport reception, local connectivity, and essential welcome guidance.',
      step2Title: 'Where to Stay',
      step2Desc: 'Certified hotels and homes with door GPS coordinates and zero surprises.',
      step3Title: 'What to Do',
      step3Desc: 'Angolan gastronomy, nature trails, safaris, history, and vibrant culture.',
      step4Title: 'How to Return',
      step4Desc: 'Verified transportation and transfers with vetted drivers and secure routes.',
      guideCta: 'I want to be accompanied by a guide',
      guideSubtext: 'Certified multilingual guides ready to lead you across any province.',
    },
    provinces: {
      badge: '21 Provinces of Angola',
      title: 'Discover Angola from North to South and East',
      subtitle: 'Each province displays the exact real count of verified operators from the database.',
      entitiesLabel: 'verified operators',
      zeroEntitiesNotice: '0 records (under audit phase)',
      viewAllProvinces: 'View all 21 provinces',
      selectedProvince: 'Selected Province',
      capital: 'Capital',
      region: 'Region',
      status: 'Inspection Status',
      inspectionsRunning: 'Audit team currently collecting entrance photo and door GPS coordinates.',
      viewOnMapBtn: 'View on Map',
      directionsGpsBtn: 'GPS Directions',
      requestGuideInProvinceBtn: 'I want a guide in this province',
      filterToolbarTitle: 'Tourist Fast Filter',
      maxPriceFilter: 'Price Range',
      allPrices: 'All prices',
      upTo50k: 'Up to 50,000 Kz',
      upTo100k: 'Up to 100,000 Kz',
      above100k: 'Over 100,000 Kz',
      allCategoriesFilter: 'All categories',
      primaryEntitiesTitle: 'Primary Operators in this Province',
      primaryEntitiesSubtitle: 'Certified operators with primary physical headquarters in this province.',
      secondaryEntitiesTitle: 'Also Operating Here (Secondary Coverage)',
      secondaryEntitiesSubtitle: 'Mobile guides, transport routes, or regional tours covering this province.',
      daySuggestionBadge: 'Recommended Itinerary',
      daySuggestionTitle: 'Day Suggestion in',
      daySuggestionSubtitle: 'Curated itinerary based on the most iconic attractions of this province.',
      morningLabel: 'Morning',
      afternoonLabel: 'Afternoon',
      eveningLabel: 'Evening',
      reviewsTitle: 'Tourist Reviews in this Province',
      reviewsSubtitle: 'Audited comments from travelers who completed real bookings in this province.',
      reviewsEmptyTitle: 'No verified reviews yet for this province',
      reviewsEmptyDesc: 'Once genuine travelers complete verified stays with proof of payment, authentic reviews will be published here.',
      gpsMapTitle: 'Verified Operator GPS Pins',
      gpsMapSubtitle: 'Accurate doorstep coordinates gathered by our field team.',
      gpsMapEmptyNotice: 'No verified operators registered yet for this province. On-site audits are underway.',
      cardHotel: {
        calendar: 'View Calendar',
        reserveBtn: 'Book Room',
        amenities: 'Amenities',
      },
      cardHouse: {
        capacity: 'Capacity',
        perDay: 'per day',
        reserveBtn: 'Book Home',
      },
      cardGuide: {
        age: 'yrs',
        languages: 'Languages',
        zones: 'Coverage Zones',
        specialty: 'Specialty',
        requestGuideBtn: 'Request this guide',
      },
      cardRestaurant: {
        dishOfDay: 'Special of the Day',
        hours: 'Hours',
        menuBtn: 'View Full Menu',
      },
      cardTransport: {
        driver: 'Driver / Leader',
        duration: 'Duration',
        capacity: 'Capacity',
      },
    },
    categories: {
      badge: 'Tourism Ecosystem',
      title: 'The 6 Official NHIMY Categories',
      subtitle: 'Specialized architectures crafted for each specific tourism and health service branch.',
      hoteis: 'Hotels',
      hoteisDesc: 'Executive rooms, beach resorts, guest houses, and secure check-in amenities.',
      alojamentos: 'Homes & Lodges',
      alojamentosDesc: 'Mussulo beach houses, furnished urban apartments, and eco-lodges.',
      guias: 'Tour Guides',
      guiasDesc: 'Certified professionals fluent in multiple languages with deep local knowledge.',
      restaurantes: 'Restaurants',
      restaurantesDesc: 'Authentic Angolan cuisine: Muamba, Mufete, Calulu, and world-class dining.',
      transportes: 'Transport & Experiences',
      transportesDesc: '4x4 safari vehicles, airport transfers, boat excursions, and guided tours.',
      saude: 'Health',
      saudeDesc: 'Hospitals, clinics, pharmacies, dentists, opticians, and audited GPS medical transport.',
    },
    verified: {
      badge: 'Quality Assurance',
      title: 'Highlights with NHIMY Verified Badge',
      subtitle: 'Every badged operator has been physically audited with entrance photos and door GPS.',
      ruleNotice: 'Strict rule: only real data from the database is ever displayed.',
      emptyTitle: 'Field audits currently in progress',
      emptyDesc: 'Our inspection team is currently verifying contracts, documents, and doorstep coordinates. No numbers are ever invented on this platform.',
      previewBadgeToggle: 'Preview verified badge card design',
      verifiedBadgeLabel: 'NHIMY VERIFIED',
      doorGpsVerified: 'Audited Door GPS',
      referencePoint: 'Reference Point',
      fromPrice: 'From',
      viewGps: 'View GPS',
      contactBtn: 'Contact / Chat',
    },
    testimonials: {
      badge: 'Full Transparency',
      title: 'What Tourists Say',
      subtitle: 'Real verified reviews from travelers who completed their bookings through the platform.',
      emptyNoticeTitle: 'Reserved space for genuine post-stay reviews',
      emptyNoticeDesc: 'No fictional testimonials exist on NHIMY. The first reviews will appear once travelers finish their stays with valid payment proofs.',
    },
    sponsors: {
      badge: 'Institutional Cooperation',
      title: 'Official Partners of Angolan Tourism',
      subtitle: 'Committed to safety, cultural heritage, and promoting Angola to the world.',
    },
    footer: {
      brandDesc: 'Integrated digital platform for tourism, accommodation, gastronomy, experiences, transport, and travel guidance in Angola.',
      aboutUs: 'About NHIMY',
      howVerificationWorks: 'How Verification Works',
      forEntities: 'For Tourism Operators',
      helpCenter: 'Help Center',
      contact: 'Contact Us',
      safetyTravel: 'Tourist Safety',
      terms: 'Terms of Service',
      privacy: 'Privacy Policy',
      joinEntityBtn: 'List my business on NHIMY',
      joinEntityDesc: 'Run a hotel, lodge, restaurant, or guide service? Join the verified network.',
      rights: 'All rights reserved. Built with pride for and by Angola.',
      angolaProud: 'Angola awaits you. We show the way.',
    },
    sos: {
      btnText: 'NHIMY Support',
      title: 'Need help? Talk to us now',
      desc: 'Our traveler assistance and guidance team is ready to support you across any province in Angola.',
      police: '',
      policeNum: '',
      medical: '',
      medicalNum: '',
      firefighters: '',
      firefightersNum: '',
      nhimyHelp: 'NHIMY Support Hotline',
      nhimyHelpNum: '+244 923 000 000',
      close: 'Close',
    },
    modals: {
      loginTitle: 'Access NHIMY Platform',
      loginNotice: 'The secure authentication system (with distinct accounts for Tourists, Operators, and 3 Admin tiers) will be unlocked in the Authentication Phase.',
      joinTitle: 'Join the NHIMY VERIFIED Network',
      joinStep1: '1. Registration request and institutional service agreement.',
      joinStep2: '2. On-site technical inspection with entrance photo and doorstep GPS.',
      joinStep3: '3. Official badge grant by Level 1 or Level 2 Administrators.',
      joinClose: 'Understood',
      guideModalTitle: 'Accompanied by a Tour Guide',
      guideModalDesc: 'Direct dispatch and communication with certified guides will be available in the entity interaction phase.',
    },
    entityPage: {
      backToProvince: 'Back to Province',
      testSwitcherLabel: 'Test Entity by Category:',
      testSampleNotice: 'Screen 3 Test Example (Real structure tied to coordinates and database rules — zero fictional reviews)',
      goldBadgeLabel: 'NHIMY VERIFIED',
      verifiedSince: 'Verified on',
      videoPlaceholderTitle: 'Short Intro Video (10s)',
      videoPlaceholderSub: 'Reserved slot for automated entity preview video',
      backToPhotoLabel: 'Back to Main Photo',
      photoLabel: 'Photo',
      primaryProvinceLabel: 'Primary Province',
      otherProvincesLabel: 'Also operates in',
      reviewsCountZero: '0 reviews yet',
      reviewsLabel: 'verified reviews',
      gpsDirectionsBtn: 'GPS - Directions',
      directChatBtn: 'Direct Chat',
      bookNowBtn: 'Book Now',
      locationTitle: 'Exact Location & Doorstep Access',
      entrancePhotoLabel: 'Real Entrance / Facade Photo',
      referencePointLabel: 'Reference Point',
      distanceSlotTitle: 'Distance from you',
      distanceSlotPending: 'Live route and distance calculation will be activated in Phase 8 (Full GPS)',
      coordinatesLabel: 'Doorstep Coordinates',
      servicesTitle: 'Entity Services & Offerings',
      hotelRoomsTitle: 'Available Rooms & Rates',
      hotelExtraServicesTitle: 'Additional Hotel Services',
      roomVideoBadge: 'Room Video',
      roomAvailable: 'Available',
      roomOccupied: 'Occupied',
      guestsCapacity: 'guests',
      includedLabel: 'Included',
      houseOptionsTitle: 'Accommodation Options (Full Home or Rooms)',
      houseAmenitiesTitle: 'Included Amenities',
      bedroomsLabel: 'bedrooms',
      guideExcursionsTitle: 'Excursions & Guided Tours',
      guideLanguagesLabel: 'Guide Languages',
      excursionGpsLabel: 'Excursion GPS Point',
      restaurantDailyDishTitle: 'Dish of the Day (Today)',
      availableUntilLabel: 'Available until',
      restaurantMenuTitle: 'Full Photo Menu',
      photoRuleNote: 'NHIMY quality rule: dishes without a real photo are hidden from the public menu.',
      transportPackagesTitle: 'Fleet, Vehicles & Experiences',
      driverLeaderLabel: 'Driver / Lead Guide',
      vehicleLabel: 'Vehicle / Equipment',
      includesLabel: 'What is included',
      availabilityTitle: 'Availability Calendar',
      availabilitySubtitle: 'Real-time status as recorded in the entity database',
      statusAvailable: 'Available',
      statusLimited: 'Almost full',
      statusOccupied: 'Occupied',
      currencyTitle: 'Transparent Price Conversion',
      currencyNote: 'Base price set in Angolan Kwanzas by the operator (USD & EUR shown for reference).',
      smartSuggestionsTitle: 'Smart Local Suggestions',
      smartSuggestionsSubtitle: 'Other verified nearby operators in the same area to complete your itinerary',
      viewEntityBtn: 'View Entity Page',
      whyTrustTitle: 'Why trust this operator?',
      whyTrustSubtitle: 'Rigorous on-site verification conducted by the NHIMY TURISMO technical team',
      trustBadgeTitle: 'Active Gold Badge',
      trustBadgeDesc: 'Contract validated and on-site technical audit successfully completed.',
      trustPhotosTitle: 'Real Doorstep Photos',
      trustPhotosDesc: 'Physical entrance and coordinates captured on site by our inspectors.',
      trustReviewsTitle: 'Authentic Reviews',
      trustReviewsDesc: 'Only travelers with completed, proof-backed bookings may submit reviews.',
      viewDocsBtn: 'View verification documents',
      docsModalTitle: 'Document Verification Dossier',
      docsModalSubtitle: 'Compliance control and NHIMY on-site audit',
      docsModalPlaceholderNote: 'Secure viewing of audited licenses and contract attachments will connect to the Admin Panel document vault.',
      reviewsTitle: 'Tourist Reviews',
      reviewsRuleBadge: 'Exclusive to verified bookings',
      reviewsEmptyTitle: 'No reviews recorded yet',
      reviewsEmptyDesc: 'This operator has not received verified reviews yet. Zero reviews are ever invented or imported.',
      reviewEligibilityNotice: 'Transparency Rule: You may only submit a review after completing a real booking and verified stay at this operator.',
    },
    entityPanel: {
      panelBadge: 'Private Entity Area',
      panelTitle: 'Entity Management Dashboard',
      logoutBtn: 'Sign Out',
      viewMyPublicPageBtn: 'View my page as tourists see it',
      backToPanelBtn: 'Back to Entity Dashboard',
      securityBanner: 'Exclusive access for Entity accounts. Your password is private — NHIMY staff never view or reset it manually.',
      loginTab: 'Sign In',
      registerTab: 'Create Account',
      forgotTab: 'Forgot Password',
      emailLabel: 'Entity Email',
      passwordLabel: 'Own Password',
      displayNameLabel: 'Manager / Operator Name',
      signInBtn: 'Enter Dashboard',
      createAccountBtn: 'Register Entity Account',
      sendResetBtn: 'Send secure recovery link',
      forgotNotice: 'Password recovery is strictly self-service via a secure email link/code.',
      resetSentSuccess: 'Secure recovery link sent to your email. Please check inbox and spam.',
      orDivider: 'or continue with Google',
      googleSignInBtn: 'Continue with Google',
      emailNotVerifiedTitle: 'Verify your email before accessing private data',
      emailNotVerifiedDesc: 'We sent a verification link to your email. Only verified accounts can write to the NHIMY database.',
      resendVerifyBtn: 'Resend Verification Email',
      refreshVerifyBtn: 'I have verified my email',
      verifyEmailSentMsg: 'Verification email resent successfully.',
      roleDeniedTitle: 'Restricted to Entity Accounts',
      roleDeniedDesc: 'This session does not hold the Entity permission level (tourists and admins use separate portals).',
      emailProviderNoticeTitle: 'Enable Email/Password in Firebase Console',
      emailProviderNoticeSteps: 'Enable the "Email/Password" provider under Authentication > Sign-in method in Firebase Console, or use "Continue with Google" right away.',
      onboardingTitle: 'Initial Setup for Your Entity',
      onboardingSubtitle: 'Configure your core tourism listing. All dashboard metrics start at zero until real activity arrives.',
      entityNameLabel: 'Official Entity Name',
      categoryLabel: 'Primary Category',
      primaryProvinceLabel: 'Primary Province',
      municipalityLabel: 'Municipality / Neighborhood',
      referencePointLabel: 'Exact Reference Point',
      basePriceLabel: 'Base Price (Kz)',
      createProfileBtn: 'Create Entity Dashboard',
      tabOverview: 'Overview',
      tabMessages: 'Messages',
      tabBookings: 'Bookings',
      tabCalendar: 'Calendar',
      tabReviews: 'Reviews',
      tabGps: 'GPS Location',
      tabAccount: 'My Account',
      tabPayments: 'Payments',
      tabCategoryModule: 'Category Module',
      bookingsTodayLabel: "Today's Bookings",
      newMessagesLabel: 'New Messages',
      badgeStatusLabel: 'NHIMY Badge Status',
      badgeActiveUntilPrefix: 'Active until',
      badgePendingLabel: 'On-site Audit Pending',
      badgeExpiredLabel: 'Badge Expired — Renew',
      zeroFictionPanelNote: 'Strict transparency: every counter reflects only real database records for this entity.',
      messagesTitle: 'Tourist Conversations',
      messagesPhaseNotice: 'Live direct chat with automatic PT/EN/FR translation and receipt storage. You strictly see tourist name, photo, country, language and visits.',
      messagesEmpty: 'No tourist messages recorded for this entity yet.',
      countryLabel: 'Country',
      languageLabel: 'Language',
      unreadLabel: 'unread',
      bookingsTitle: 'Bookings Management',
      bookingsPhaseNotice: 'Confirm pending requests in 1 click. Full receipt verification flow opens in Phase 9.',
      bookingsEmpty: 'No bookings recorded for this entity yet.',
      statusPending: 'Pending',
      statusConfirmed: 'Confirmed',
      statusCancelled: 'Cancelled',
      confirmOneClickBtn: 'Confirm (1 click)',
      cancelBookingBtn: 'Cancel',
      calendarTitle: 'Availability & Pricing Calendar',
      calendarSubtitle: 'Manage availability status and Kwanzas price by date and room/service.',
      selectDateLabel: 'Date',
      selectServiceLabel: 'Room or Service',
      dayStatusLabel: 'Date Status',
      dayPriceLabel: 'Day Price (Kz)',
      saveSlotBtn: 'Save Date to Calendar',
      savedSuccess: 'Changes saved to database.',
      reviewsEmptyPanel: 'No verified reviews recorded to reply to yet.',
      replyPlaceholder: 'Write your official operator reply...',
      sendReplyBtn: 'Publish Reply',
      repliedBadge: 'Replied on',
      gpsTitle: 'My Location & Doorstep Pin',
      gpsSubtitle: 'Click or drag the map pin directly to your physical entrance door.',
      gpsPhaseNotice: 'Exact door coordinates saved to database. Live tourist route & distance calculation comes in Phase 8.',
      dragPinHint: 'Click or drag the pin below to adjust entrance Latitude/Longitude:',
      entrancePhotoUrlLabel: 'Real Entrance Photo URL',
      otherProvincesLabel: 'Secondary Operating Provinces',
      saveLocationBtn: 'Save Door Location',
      accountTitle: 'Entity Account Security',
      accountEmailReadonly: 'Sign-In Email',
      accountRoleReadonly: 'Permission Level',
      changePasswordTitle: 'Change My Password',
      currentPasswordLabel: 'Current Password',
      newPasswordLabel: 'New Password (min. 6 chars)',
      updatePasswordBtn: 'Update Password',
      passwordUpdatedMsg: 'Password updated securely.',
      paymentsTitle: 'My Accepted Payment Methods',
      paymentsSubtitle: 'Select the payment methods your entity accepts to inform tourists.',
      paymentsNoProcessNotice: 'NHIMY Notice: The platform never processes or holds funds. These options are shown strictly as information for tourists.',
      paymentInstructionsLabel: 'Payment Instructions for Tourists (optional)',
      savePaymentsBtn: 'Save Payment Methods',
      hotelRoomsHeading: 'My Rooms',
      hotelServicesHeading: 'My Additional Services',
      houseModuleHeading: 'House Details & Rental Mode',
      houseRulesHeading: 'House Rules',
      guideProfileHeading: 'Tour Guide Profile',
      guideExcursionsHeading: 'My Services / Excursions',
      restaurantDailyDishHeading: 'Dish of the Day (Today)',
      restaurantDailyDishReminder: 'Daily Reminder: You have not published today’s Dish of the Day yet!',
      restaurantMenuHeading: 'Restaurant Menu (Photo Mandatory)',
      restaurantPhotoRequiredWarn: 'NHIMY Quality Rule: Dishes without a photo never appear on the public menu. Add a valid photo URL.',
      transportModuleHeading: 'Fleet, Driver & Experiences',
      transportVideoRequiredWarn: 'Mandatory: Provide a vehicle or experience video URL to publish.',
      addNewItemBtn: 'Add New Item',
      itemNameLabel: 'Name / Title',
      itemDescLabel: 'Description / Details',
      itemPhotoLabel: 'Photo URL',
      itemVideoLabel: 'Video URL',
      itemPriceLabel: 'Price (Kz)',
      itemCapacityLabel: 'Capacity (guests)',
      itemAvailableLabel: 'Available now',
      itemDurationLabel: 'Duration',
      itemDriverLabel: 'Driver / Lead Guide',
      itemVehicleLabel: 'Vehicle / Equipment',
      gpsStartLabel: 'Departure GPS Point',
      gpsEndLabel: 'Arrival GPS Point',
      deleteItemBtn: 'Remove',
      saveChangesBtn: 'Save Changes',
    },
    touristArea: {
      areaBadge: 'Private Tourist Area',
      areaTitle: 'Tourist Profile & Traveler Journey',
      securityBanner: 'Your account and password are managed strictly by you. NHIMY staff never see or reset your password.',
      roleDeniedTitle: 'Restricted to Tourist Accounts',
      roleDeniedDesc: 'This session belongs to an Entity account. Please sign in with a Tourist account to access this area.',
      onboardingTitle: 'Complete Your Traveler Profile',
      onboardingSubtitle: 'Provide only essential travel details and choose whether to share GPS location.',
      fullNameLabel: 'Full Name',
      photoUrlLabel: 'Profile Photo (required for chat)',
      countryLabel: 'Home Country',
      preferredLangLabel: 'Preferred Language',
      gpsToggleInitialLabel: 'Share my GPS location (you can switch it off anytime)',
      createProfileBtn: 'Enter My Tourist Area',
      tabProfile: 'My Profile & Privacy',
      tabJourney: 'Traveler Journey (7 Steps)',
      tabBookings: 'My Bookings',
      tabConversations: 'My Conversations',
      tabFavorites: 'My Favorites',
      tabReviews: 'My Reviews',
      tabAccount: 'Account Security',
      privacyTitle: 'Tourist Privacy Shield',
      privacyRuleSummary: 'When you chat with an operator, they strictly see only these 5 fields — nothing more:',
      privacyVisibleToEntityLabel: 'Visible to Operator in Chat',
      privacyHiddenFromEntityLabel: 'Always hidden (email, bookings, favorites, receipts, itinerary)',
      visitsCountLabel: 'Recorded visits to Angola',
      gpsCardTitle: 'My Location (GPS Control)',
      gpsCardDesc: 'You control whether to enable GPS location sharing during your trip.',
      gpsOnLabel: 'GPS Sharing Enabled',
      gpsOffLabel: 'GPS Sharing Off',
      gpsPhase8Notice: 'Preference saved to database. Real distance calculation and live GPS routing active.',
      saveProfileBtn: 'Save Profile',
      profileSavedMsg: 'Tourist profile saved securely.',
      bookingsTitle: 'My Bookings & Saved Receipts',
      bookingsSubtitle: 'Real history of your platform bookings and attached payment receipts.',
      bookingsEmpty: 'You have not made any bookings yet (0 records).',
      receiptRefLabel: 'Receipt Reference',
      receiptUrlLabel: 'Saved Receipt URL',
      attachReceiptBtn: 'Save Receipt',
      statusPending: 'Pending',
      statusConfirmed: 'Confirmed',
      statusCompleted: 'Completed (Used)',
      statusCancelled: 'Cancelled',
      conversationsTitle: 'My Conversations (by Operator)',
      conversationsSubtitle: 'Separate conversation threads per operator connected to the database.',
      conversationsEmpty: 'No conversations started with operators yet.',
      conversationsPhase9Notice: 'Live direct chat active with automatic PT/EN/FR translation and private receipt attachment.',
      favoritesTitle: 'My Saved Favorites',
      favoritesSubtitle: 'Saved hotels, homes, tour guides, restaurants, and transports for your trip.',
      favoritesEmpty: 'You have not saved any favorite operators yet.',
      addFavoriteBtn: 'Save to Favorites',
      removeFavoriteBtn: 'Remove',
      savedInFavorites: 'Saved',
      quickAddFromVerifiedLabel: 'Quick-save from reference operators:',
      reviewsTitle: 'My Reviews (Only Used Services)',
      reviewsRuleBanner: 'NHIMY Transparency Rule: You may only review operators where you have a completed and genuinely used booking.',
      reviewsEmpty: 'You have not submitted any verified reviews yet.',
      noCompletedBookingsNotice: 'No completed bookings available to review yet. Once you finish a real stay or service, the review form unlocks automatically.',
      selectCompletedBookingLabel: 'Completed Service',
      ratingLabel: 'Rating (1 to 5)',
      commentLabel: 'Your genuine review',
      submitReviewBtn: 'Publish Verified Review',
      journeyHeaderTitle: 'Traveler Journey — Your 7-Step Plan',
      journeyHeaderSubtitle: 'Plan from arrival to return and generate your consolidated NHIMY Travel Ticket.',
      saveJourneyBtn: 'Save Progress',
      journeySavedMsg: 'Traveler Journey saved securely.',
      step1Title: '1. Arrived',
      step2Title: '2. Where to Stay',
      step3Title: '3. What to Do',
      step4Title: '4. How to Return',
      step5Title: '5. My Summary',
      step6Title: '6. During Trip',
      step7Title: '7. After Trip',
      arrivalDateLabel: 'Arrival Date',
      airportLabel: 'Arrival Airport',
      arrivalTimeLabel: 'Expected Arrival Time',
      destinationProvLabel: 'Destination Province',
      suggestedTransportLabel: 'Verified Transport Suggestions in this Province',
      selectTransportBtn: 'Select Transport',
      selectedLabel: 'Selected',
      noTransportInProvNotice: 'No transport packages recorded for this province yet. Explore another province or continue.',
      checkInLabel: 'Check-in',
      checkOutLabel: 'Check-out',
      availableStaysTitle: 'Hotels & Homes with Open Calendar for this Date',
      noAvailableStayNotice: 'No hotels or homes have open availability recorded for this exact date in this province.',
      selectStayBtn: 'Choose Stay',
      interestsLabel: 'Your Trip Interests',
      interestBeach: 'Beach & Coast',
      interestCulture: 'Culture & Heritage',
      interestFood: 'Angolan Gastronomy',
      interestNature: 'Nature & Landscapes',
      suggestedItineraryTitle: 'Suggested Province Itinerary',
      acceptItineraryBtn: 'Accept Suggested Itinerary',
      itineraryAcceptedBadge: 'Itinerary Accepted',
      swapActivitiesLabel: 'Or swap / select real activities in this province:',
      returnDateLabel: 'Return Date',
      returnTransportLabel: 'Return Transport to Airport',
      wantsAirportGuideLabel: 'I want an escort guide to the airport',
      selectGuideLabel: 'Choose Available Guide',
      ticketTitle: 'Consolidated Travel Ticket — My NHIMY Summary',
      ticketSubtitle: 'Every part of your journey brought together in one official pass.',
      ticketPassengerLabel: 'Traveler',
      ticketArrivalLabel: 'Arrival & Transport',
      ticketStayLabel: 'Accommodation / Stay',
      ticketActivitiesLabel: 'Interests & Itinerary',
      ticketReturnLabel: 'Return & Airport Guide',
      ticketReceiptsLabel: 'Saved Receipts',
      ticketGpsLabel: 'GPS Status',
      ticketSosBtn: 'NHIMY SOS Support',
      printTicketBtn: 'Print Ticket',
      duringTripTitle: 'During the Trip — Stay Companion',
      duringTripGpsState: 'Current GPS sharing preference:',
      duringTripChatNote: 'Active operator threads for this stay:',
      duringTripPhaseNotice: 'Live GPS routing and real-time auto-translated chat (PT/EN/FR) active throughout your trip.',
      afterTripTitle: 'After the Trip — Review Only Used Services',
      afterTripDesc: 'Reviews are strictly gated to completed bookings you genuinely used.',
    },
    adminPanel: {
      panelBadge: 'Internal Administration',
      panelTitle: 'NHIMY Admin Panel',
      panelSubtitle: 'Official ecosystem governance, verifications and verified badges.',
      securityBanner: 'Restricted to NHIMY staff with tiered access control and immutable audit logging.',
      loginTab: 'Sign In',
      registerInvitedTab: 'Activate Invite',
      forgotTab: 'Forgot Password',
      emailLabel: 'Team / Personal E-mail',
      passwordLabel: 'Own Password',
      displayNameLabel: 'Full Name',
      signInBtn: 'Enter NHIMY Panel',
      createInvitedAccountBtn: 'Create Invited Account',
      sendResetBtn: 'Send Recovery Link',
      forgotNotice: 'You manage your own password. A secure reset link will be sent to your inbox.',
      resetSentSuccess: 'Recovery e-mail sent. Please check your inbox.',
      orDivider: 'or',
      googleSignInBtn: 'Sign in with Google',
      emailNotVerifiedTitle: 'Verify your e-mail first',
      emailNotVerifiedDesc: 'For NHIMY security, panel access requires e-mail address verification.',
      resendVerifyBtn: 'Resend Verification E-mail',
      refreshVerifyBtn: 'I have verified my e-mail',
      verifyEmailSentMsg: 'Verification e-mail resent.',
      blockedTitle: 'Account Blocked by Owner',
      blockedDesc: 'This staff account has been blocked upon departure or security lock. All permissions are revoked.',
      unauthorizedTitle: 'Unauthorized Access',
      unauthorizedDesc: 'This e-mail does not have an active staff role or an invitation issued by NHIMY Level 1 Owner.',
      inviteHelperNote: 'Only members previously invited by the Level 1 Owner can activate an account here.',
      logoutBtn: 'Sign Out',
      level1Label: 'Level 1 · Owner',
      level2Label: 'Level 2 · Operations Lead',
      level3Label: 'Level 3 · Operational Staff',
      tabOverview: 'Overview',
      tabEntities: 'Entities',
      tabVerifications: 'Verifications',
      tabModeration: 'Complaints / Reviews',
      tabReports: 'Reports',
      changePasswordBtn: 'Change Password',
      changePasswordTitle: 'Change My Password',
      currentPasswordLabel: 'Current Password',
      newPasswordLabel: 'New Password (min. 6 chars)',
      updatePasswordBtn: 'Update Password',
      passwordUpdatedMsg: 'Password updated and logged in audit trail.',
      googleNoPasswordNotice: 'Signed in via Google. Password is managed in your Google account.',
      overviewTitle: 'Live Real-Time Overview',
      liveDbBadge: 'Live Database',
      kpiVerifiedEntities: 'Verified Entities',
      kpiTotalEntities: 'Total Entities',
      kpiPendingVerifications: 'Verifications / Proposals',
      kpiRegisteredTourists: 'Registered Tourists',
      kpiOpenModeration: 'Open Reports',
      categoryBreakdownTitle: 'Live Breakdown by Category',
      chartNoticeTitle: 'Historical Chart Unavailable',
      chartNoticeDesc: 'Not enough historical temporal records yet to plot a real evolution chart. Showing live database totals only.',
      level1ConfidentialTitle: 'Level 1 Confidential · Team & Audit Log',
      level1ConfidentialSubtitle: 'Owner-exclusive controls: access tiers, 1-click blocking and activity logs.',
      level2And3RestrictedNotice: 'Team management and confidential audit logs are restricted to Level 1 (Owner).',
      inviteMemberTitle: 'Invite Team Member (Level 2 or 3)',
      inviteEmailLabel: 'Member E-mail',
      inviteNameLabel: 'Member Name',
      inviteLevelLabel: 'Access Level',
      sendInviteBtn: 'Issue Invite',
      inviteSentMsg: 'Invite issued. The staff member can now activate their account.',
      teamListTitle: 'Active & Blocked Staff',
      activeStatus: 'Active',
      blockedStatus: 'Blocked',
      blockOneClickBtn: '1-Click Block',
      unblockBtn: 'Restore Access',
      pendingInvitesTitle: 'Issued Invites',
      revokeInviteBtn: 'Revoke',
      auditLogTitle: 'Activity Audit Log (Who, When, What)',
      auditLogEmpty: 'No audit log entries recorded yet.',
      entitiesTitle: 'Entity Management',
      addEntityTitle: 'Add New Entity (Level 1 & 2)',
      addEntityReadOnlyNote: 'Level 3 Operational Mode: view entities and submit badge proposals for Level 1 or 2 decision.',
      entityNameLabel: 'Entity Name',
      categoryLabel: 'Category',
      provinceLabel: 'Primary Province',
      municipalityLabel: 'Municipality',
      referencePointLabel: 'Reference Point / Address',
      basePriceLabel: 'Base Price (AOA)',
      entrancePhotoLabel: 'Entrance Photo URL',
      gpsMethodLabel: 'GPS Marking Method (Phase 1)',
      gpsMethodPresencial: '1. On-site Coordinates',
      gpsMethodPainel: '2. Panel Pin Map',
      gpsMethodEndereco: '3. Written Address / Reference',
      gpsPainelHint: 'Click or touch anywhere below to place the exact pin coordinates.',
      gpsEnderecoNote: 'Written address and municipality saved with province center coordinates until on-site check.',
      badgeStatusLabel: 'Badge Status',
      badgeActive: 'Active Badge',
      badgePending: 'Pending',
      badgeExpired: 'Expired / Removed',
      badgeActiveUntilLabel: 'Badge active until (date)',
      createEntityBtn: 'Register Entity',
      entityCreatedMsg: 'Entity added to database.',
      filterAllProvinces: 'All Provinces',
      filterAllCategories: 'All Categories',
      searchEntityPlaceholder: 'Search by name or municipality...',
      activeStateLabel: 'Active',
      inactiveStateLabel: 'Deactivated',
      grantBadgeBtn: 'Assign Badge',
      removeBadgeBtn: 'Remove Badge',
      deactivateBtn: 'Deactivate',
      reactivateBtn: 'Reactivate',
      proposeBadgeTitle: 'Propose Badge Action (Operational)',
      proposeGrantOption: 'Propose Badge Grant',
      proposeRemoveOption: 'Propose Badge Removal',
      proposalReasonPlaceholder: 'Technical reason for proposal...',
      submitProposalBtn: 'Submit Proposal',
      proposalSubmittedMsg: 'Proposal sent to Level 1 or 2.',
      noContractsNote: 'No financial contracts shown here — strictly operational status and "Badge active until [date]".',
      verificationsTitle: 'Verification Pipeline & Badge Proposals',
      verificationsSubtitle: 'Pending entity inspections and Level 3 badge decisions.',
      verificationsEmpty: 'No pending verifications or proposals right now.',
      stageLabel: 'Verification Stage',
      stagePendingVisit: 'Pending Visit',
      stageDocsChecked: 'Docs Checked',
      stageGpsVerified: 'GPS Verified',
      stageApproved: 'Approved',
      stageRejected: 'Rejected',
      verificationNotePlaceholder: 'Inspection note...',
      saveProgressBtn: 'Save Stage',
      pendingProposalLabel: 'Pending Level 3 Proposal',
      approveProposalBtn: 'Approve Decision',
      rejectProposalBtn: 'Reject Proposal',
      moderationTitle: 'Complaints & Review Moderation',
      moderationSubtitle: 'Log and resolve tourist complaints or flagged reviews.',
      logReportTitle: 'Log New Complaint / Flagged Review',
      targetEntityLabel: 'Target Entity',
      sourceTypeLabel: 'Report Type',
      sourceComplaint: 'Tourist Complaint',
      sourceReview: 'Flagged Review',
      reporterLabel: 'Reporter Identifier',
      reasonLabel: 'Details / Reason',
      submitReportBtn: 'Log Report',
      reportsEmpty: 'No complaints or flagged reviews at this time.',
      statusOpen: 'Open',
      statusUnderReview: 'Under Review',
      statusResolved: 'Resolved',
      statusDismissed: 'Dismissed',
      operationalNoteLabel: 'Operational Note',
      saveOperationalNoteBtn: 'Save Note',
      resolutionNoteLabel: 'Final Decision Note',
      resolveBtn: 'Resolve (Level 1/2)',
      dismissBtn: 'Dismiss (Level 1/2)',
      level3ModerationNote: 'Level 3 can log operational notes; only Level 1 or 2 closes decisions.',
      reportsTitle: 'Real Data Reports & Exports',
      reportsSubtitle: 'Export live Firestore records directly without artificial projections.',
      reportsZeroFictionNotice: 'Every file exports strictly the live records currently stored in Firestore.',
      exportEntitiesCsv: 'Export Entities (CSV)',
      exportEntitiesJson: 'Export Entities (JSON)',
      exportVerificationsCsv: 'Export Verifications (CSV)',
      exportModerationCsv: 'Export Moderation (CSV)',
      exportAuditCsv: 'Export Confidential Audit (CSV)',
      auditExportLevel1Only: 'Audit log export is available strictly to Level 1 (Owner).',
      recordsAvailableLabel: 'live records available',
    },
    chat: {
      modalTitle: 'Direct Chat with Operator',
      completeProfileGateTitle: 'Complete Your Profile to Open Chat',
      completeProfileGateDesc: 'For trust and transparency, chat unlocks once you fill in name, photo, country, and preferred language.',
      missingFieldsPrefix: 'Missing:',
      missingFieldName: 'Name',
      missingFieldPhoto: 'Photo',
      missingFieldCountry: 'Country',
      missingFieldLang: 'Language',
      completeNowBtn: 'Save Profile & Open Chat',
      uploadAvatarBtn: 'Upload Photo',
      uploadingPhoto: 'Optimizing photo...',
      photoReadyBadge: 'Photo ready',
      loginRequiredTitle: 'Sign In as a Tourist',
      loginRequiredDesc: 'Sign in with your verified tourist account to send auto-translated messages and payment receipts securely.',
      openTouristAreaBtn: 'Open Tourist Area / Sign In',
      privacyBadgeEntity: 'Shared with operator: strictly name, photo, country, language & visits',
      visitsBadgeLabel: 'visits',
      autoTranslateActive: 'Auto-translation PT / EN / FR active',
      originalToggle: 'Show original',
      translatedToggle: 'Show translation',
      translationErrorBadge: 'Translation unavailable at the moment',
      retryTranslateBtn: 'Retry translation',
      attachReceiptLabel: 'Attach Receipt',
      attachLimitHint: 'JPG/PNG/WebP or PDF (up to 260 KB)',
      attachedLabel: 'Receipt attached',
      downloadReceiptBtn: 'Open / Download',
      seenLabel: 'Seen',
      awaitingReplyLabel: 'Waiting for reply for',
      slowReplyBannerTitle: 'Slow Reply Reminder',
      slowReplyBannerDesc: 'You have tourist threads waiting for your reply for over 15 minutes:',
      openThreadBtn: 'Reply Now',
      responseSpeedLabel: 'Avg. response time',
      responseSpeedNone: 'No reply history yet',
      realResponsesSuffix: 'real replies',
      messagePlaceholder: 'Write your message in your language...',
      sendBtn: 'Send',
      sendingBtn: 'Translating & sending...',
      emptyMessagesHint: 'Start the conversation below. Each side reads in their own language.',
      backToListBtn: 'Threads',
      selectThreadHint: 'Select a conversation thread to view messages.',
      yourWritingLangLabel: 'Writing in',
      touristRoleNote: 'No money custody: payment receipts stay stored strictly in this private thread.',
    },
  },
  fr: {
    nav: {
      explore: 'Explorer',
      categories: 'Catégories',
      provinces: 'Provinces',
      verified: 'Badge Vérifié',
      login: 'Se Connecter',
      startTrip: 'Commencer',
      backToHome: 'Retour au Portail Public',
    },
    hero: {
      slogan: "L'Angola vous attend. Nous vous montrons le chemin.",
      subtext: 'Hôtel, maison, guide, restaurant, transport. Tout en un seul endroit. En sécurité.',
      searchTab: "Explorer l'Angola",
      viewMussulo: 'Île de Mussulo · Luanda',
      viewKalandula: 'Chutes de Kalandula · Malanje',
      viewSerraLeba: 'Col de Serra da Leba · Namibe',
      viewTundavala: 'Faille de Tundavala · Huíla',
      viewDesertoNamibe: 'Désert du Namibe & Arco · Namibe',
      viewBaiaAzul: 'Baía Azul & Caotinha · Benguela',
      viewMbanzaKongo: 'Mbanza Kongo (UNESCO) · Zaire',
    },
    search: {
      whereTo: 'Où voulez-vous aller ?',
      selectProvince: 'Sélectionner une Province',
      allProvinces: 'Les 21 Provinces',
      whatToDo: 'Que voulez-vous faire ?',
      allCategories: 'Les 6 Catégories',
      when: 'Quand ?',
      datePlaceholder: 'Sélectionner des dates',
      searchBtn: 'Rechercher',
      nearMeBtn: 'Près de moi',
      gpsMapBtn: 'GPS - Voir sur la carte',
      locating: 'Localisation en cours...',
      locatedMsg: 'Province suggérée selon votre GPS :',
    },
    journey: {
      badge: 'Parcours du Touriste',
      title: 'Votre Voyage en 4 Étapes Claires',
      subtitle: 'Sans intermédiaires superflus et avec une assistance complète de l’arrivée au départ.',
      step1Title: 'Je suis arrivé',
      step1Desc: 'Accueil à l’aéroport, connectivité locale et conseils indispensables de bienvenue.',
      step2Title: 'Où loger',
      step2Desc: 'Hôtels et maisons certifiés avec coordonnées GPS de porte exactes et zéro mauvaise surprise.',
      step3Title: 'Que faire',
      step3Desc: 'Gastronomie angolaise, sentiers naturels, safaris, histoire et culture vivante.',
      step4Title: 'Comment rentrer',
      step4Desc: 'Transports et transferts contrôlés avec chauffeurs et itinéraires sécurisés.',
      guideCta: 'Je souhaite être accompagné par un guide',
      guideSubtext: 'Des guides certifiés et polyglottes prêts à vous accompagner dans chaque province.',
    },
    provinces: {
      badge: '21 Provinces de l’Angola',
      title: 'Découvrez l’Angola du Nord au Sud et à l’Est',
      subtitle: 'Chaque province affiche le nombre réel d’opérateurs vérifiés issus de la base de données.',
      entitiesLabel: 'opérateurs vérifiés',
      zeroEntitiesNotice: '0 enregistrements (phase d’audit)',
      viewAllProvinces: 'Voir les 21 provinces',
      selectedProvince: 'Province Sélectionnée',
      capital: 'Capitale',
      region: 'Région',
      status: 'Statut de l’Inspection',
      inspectionsRunning: 'Équipe d’audit en cours de collecte des photos d’entrée et GPS de porte.',
      viewOnMapBtn: 'Voir sur la Carte',
      directionsGpsBtn: 'Itinéraire GPS',
      requestGuideInProvinceBtn: 'Demander un guide dans cette province',
      filterToolbarTitle: 'Filtre Rapide Touriste',
      maxPriceFilter: 'Gamme de Prix',
      allPrices: 'Tous les prix',
      upTo50k: 'Jusqu’à 50 000 Kz',
      upTo100k: 'Jusqu’à 100 000 Kz',
      above100k: 'Plus de 100 000 Kz',
      allCategoriesFilter: 'Toutes les catégories',
      primaryEntitiesTitle: 'Établissements Principaux de cette Province',
      primaryEntitiesSubtitle: 'Opérateurs ayant leur siège physique et activité principale dans cette province.',
      secondaryEntitiesTitle: 'Opèrent Également Ici (Secondaires)',
      secondaryEntitiesSubtitle: 'Guides mobiles, circuits régionaux ou lignes de transport desservant cette province.',
      daySuggestionBadge: 'Itinéraire Conseillé',
      daySuggestionTitle: 'Suggestion de Journée à',
      daySuggestionSubtitle: 'Programme conçu autour des attraits les plus emblématiques de la province.',
      morningLabel: 'Matin',
      afternoonLabel: 'Après-midi',
      eveningLabel: 'Soir',
      reviewsTitle: 'Avis Touristes dans cette Province',
      reviewsSubtitle: 'Commentaires audités de voyageurs ayant séjourné dans cette province.',
      reviewsEmptyTitle: 'Aucun avis vérifié pour l’instant dans cette province',
      reviewsEmptyDesc: 'Dès que les premiers voyages avec justificatifs de paiement seront clôturés, les avis réels apparaîtront ici.',
      gpsMapTitle: 'Repères GPS des Établissements',
      gpsMapSubtitle: 'Coordonnées exactes de la porte d’entrée certifiées par l’équipe technique.',
      gpsMapEmptyNotice: 'Aucun établissement vérifié encore enregistré dans cette province. Les audits de terrain se poursuivent.',
      cardHotel: {
        calendar: 'Voir Calendrier',
        reserveBtn: 'Réserver Chambre',
        amenities: 'Équipements',
      },
      cardHouse: {
        capacity: 'Capacité',
        perDay: 'par jour',
        reserveBtn: 'Réserver Hébergement',
      },
      cardGuide: {
        age: 'ans',
        languages: 'Langues',
        zones: 'Zones Couvertes',
        specialty: 'Spécialité',
        requestGuideBtn: 'Choisir ce guide',
      },
      cardRestaurant: {
        dishOfDay: 'Plat du Jour',
        hours: 'Horaires',
        menuBtn: 'Voir Menu Complet',
      },
      cardTransport: {
        driver: 'Chauffeur / Guide',
        duration: 'Durée',
        capacity: 'Places',
      },
    },
    categories: {
      badge: 'Écosystème Touristique',
      title: 'Les 6 Catégories Officielles NHIMY',
      subtitle: 'Des modules conçus sur mesure pour chaque secteur touristique et de santé.',
      hoteis: 'Hôtels',
      hoteisDesc: 'Chambres exécutives, stations balnéaires, maisons d’hôtes et check-in sécurisé.',
      alojamentos: 'Maisons & Hébergements',
      alojamentosDesc: 'Villas de plage à Mussulo, appartements meublés et éco-lodges en pleine nature.',
      guias: 'Guides Touristiques',
      guiasDesc: 'Professionnels certifiés, polyglottes et passionnés de l’histoire de l’Angola.',
      restaurantes: 'Restaurants',
      restaurantesDesc: 'Gastronomie authentique : Muamba, Mufete, Calulu et grande cuisine internationale.',
      transportes: 'Transports & Expériences',
      transportesDesc: 'Véhicules 4x4, navettes d’aéroport, excursions en bateau et circuits guidés.',
      saude: 'Santé',
      saudeDesc: 'Hôpitaux, cliniques, pharmacies, dentistes, opticiens et transport médical avec GPS audité.',
    },
    verified: {
      badge: 'Assurance Qualité',
      title: 'Sélection avec Badge NHIMY Vérifié',
      subtitle: 'Chaque opérateur labellisé a été physiquement inspecté avec photo et GPS de porte.',
      ruleNotice: 'Règle stricte : seules les données réelles de la base sont affichées.',
      emptyTitle: 'Audits de terrain actuellement en cours',
      emptyDesc: 'Notre équipe technique vérifie actuellement les contrats, les coordonnées et les accès. Aucun chiffre n’est inventé sur cette plateforme.',
      previewBadgeToggle: 'Voir l’aperçu du badge vérifié',
      verifiedBadgeLabel: 'NHIMY VÉRIFIÉ',
      doorGpsVerified: 'GPS de Porte Certifié',
      referencePoint: 'Point de Repère',
      fromPrice: 'À partir de',
      viewGps: 'Voir GPS',
      contactBtn: 'Contact / Chat',
    },
    testimonials: {
      badge: 'Transparence Totale',
      title: 'Ce Que Disent Les Touristes',
      subtitle: 'Avis vérifiés de voyageurs ayant effectué leurs réservations sur la plateforme.',
      emptyNoticeTitle: 'Espace réservé aux avis authentiques après séjour',
      emptyNoticeDesc: 'Sur NHIMY, aucun faux témoignage n’est toléré. Les premiers avis apparaîtront dès la clôture des voyages avec preuves de paiement.',
    },
    sponsors: {
      badge: 'Coopération Institutionnelle',
      title: 'Partenaires Officiels du Tourisme Angolais',
      subtitle: 'Engagés pour la mise en valeur, la sécurité et le rayonnement de l’Angola.',
    },
    footer: {
      brandDesc: 'Plateforme numérique intégrée de tourisme, hébergement, gastronomie, expériences, transports et orientation en Angola.',
      aboutUs: 'À Propos de NHIMY',
      howVerificationWorks: 'Fonctionnement du Badge',
      forEntities: 'Pour les Professionnels',
      helpCenter: 'Centre d’Aide',
      contact: 'Nous Contacter',
      safetyTravel: 'Sécurité du Touriste',
      terms: 'Conditions d’Utilisation',
      privacy: 'Politique de Confidentialité',
      joinEntityBtn: 'Inscrire mon établissement sur NHIMY',
      joinEntityDesc: 'Vous gérez un hôtel, un restaurant ou un service de guide ? Rejoignez le réseau vérifié.',
      rights: 'Tous droits réservés. Créé avec fierté pour et par l’Angola.',
      angolaProud: 'L’Angola vous attend. Nous vous montrons le chemin.',
    },
    sos: {
      btnText: 'Assistance NHIMY',
      title: 'Besoin d’aide ? Parlez-nous maintenant',
      desc: 'Notre équipe d’assistance et d’orientation des voyageurs est à votre disposition dans toutes les provinces de l’Angola.',
      police: '',
      policeNum: '',
      medical: '',
      medicalNum: '',
      firefighters: '',
      firefightersNum: '',
      nhimyHelp: 'Ligne Directe d’Assistance NHIMY',
      nhimyHelpNum: '+244 923 000 000',
      close: 'Fermer',
    },
    modals: {
      loginTitle: 'Accès à la Plateforme NHIMY',
      loginNotice: 'Le système d’authentification sécurisée (avec comptes distincts pour Touristes, Professionnels et 3 Niveaux Administrateurs) sera actif dans la Phase d’Authentification.',
      joinTitle: 'Rejoindre le Réseau NHIMY VÉRIFIÉ',
      joinStep1: '1. Demande d’enregistrement et signature de la convention de service.',
      joinStep2: '2. Visite technique de terrain avec photo d’entrée et GPS de porte.',
      joinStep3: '3. Attribution officielle du badge par l’Administration Niveau 1 ou 2.',
      joinClose: 'Compris',
      guideModalTitle: 'Accompagnement par un Guide',
      guideModalDesc: 'La mise en relation directe avec les guides locaux certifiés sera disponible dans la phase d’interaction.',
    },
    entityPage: {
      backToProvince: 'Retour à la Province',
      testSwitcherLabel: 'Tester par Catégorie :',
      testSampleNotice: 'Exemple de Test Écran 3 (Structure réelle liée aux coordonnées et règles de la base — zéro avis fictif)',
      goldBadgeLabel: 'NHIMY VÉRIFIÉ',
      verifiedSince: 'Vérifié le',
      videoPlaceholderTitle: 'Vidéo Courte de Présentation (10s)',
      videoPlaceholderSub: 'Espace réservé pour l’aperçu vidéo automatique de l’établissement',
      backToPhotoLabel: 'Retour à la Photo Principale',
      photoLabel: 'Photo',
      primaryProvinceLabel: 'Province Principale',
      otherProvincesLabel: 'Opère également dans',
      reviewsCountZero: '0 avis pour l’instant',
      reviewsLabel: 'avis vérifiés',
      gpsDirectionsBtn: 'GPS - Itinéraire',
      directChatBtn: 'Chat Direct',
      bookNowBtn: 'Réserver',
      locationTitle: 'Localisation Exacte & Accès à l’Entrée',
      entrancePhotoLabel: 'Photo Réelle de l’Entrée / Façade',
      referencePointLabel: 'Point de Repère',
      distanceSlotTitle: 'Distance depuis votre position',
      distanceSlotPending: 'Le calcul réel de distance et d’itinéraire sera activé en Phase 8 (GPS Complet)',
      coordinatesLabel: 'Coordonnées de la Porte',
      servicesTitle: 'Services et Offres de l’Établissement',
      hotelRoomsTitle: 'Chambres Disponibles & Tarifs',
      hotelExtraServicesTitle: 'Services Additionnels de l’Hôtel',
      roomVideoBadge: 'Vidéo Chambre',
      roomAvailable: 'Disponible',
      roomOccupied: 'Occupé',
      guestsCapacity: 'personnes',
      includedLabel: 'Inclus',
      houseOptionsTitle: 'Options d’Hébergement (Maison Complète ou Chambres)',
      houseAmenitiesTitle: 'Équipements Inclus',
      bedroomsLabel: 'chambres',
      guideExcursionsTitle: 'Excursions & Circuits Proposés',
      guideLanguagesLabel: 'Langues du Guide',
      excursionGpsLabel: 'Point GPS de l’Excursion',
      restaurantDailyDishTitle: 'Plat du Jour (Aujourd’hui)',
      availableUntilLabel: 'Disponible jusqu’à',
      restaurantMenuTitle: 'Menu Complet avec Photo',
      photoRuleNote: 'Règle qualité NHIMY : les plats sans photo réelle ne s’affichent pas dans le menu public.',
      transportPackagesTitle: 'Flotte, Véhicules & Expériences',
      driverLeaderLabel: 'Chauffeur / Guide Responsable',
      vehicleLabel: 'Véhicule / Équipement',
      includesLabel: 'Ce qui est inclus',
      availabilityTitle: 'Calendrier de Disponibilité',
      availabilitySubtitle: 'Statut en temps réel tel qu’enregistré dans la base de données',
      statusAvailable: 'Libre',
      statusLimited: 'Presque complet',
      statusOccupied: 'Occupé',
      currencyTitle: 'Conversion Transparente des Prix',
      currencyNote: 'Tarif de base défini en Kwanzas par l’établissement (USD et EUR à titre indicatif).',
      smartSuggestionsTitle: 'Suggestion Intelligente à Proximité',
      smartSuggestionsSubtitle: 'Autres établissements vérifiés associés dans la région pour compléter votre séjour',
      viewEntityBtn: 'Voir la Page',
      whyTrustTitle: 'Pourquoi faire confiance à cet établissement ?',
      whyTrustSubtitle: 'Vérification rigoureuse sur place effectuée par l’équipe technique NHIMY TURISMO',
      trustBadgeTitle: 'Badge Doré Actif',
      trustBadgeDesc: 'Contrat validé et audit technique sur place mené avec succès.',
      trustPhotosTitle: 'Photos Réelles de l’Entrée',
      trustPhotosDesc: 'Façade physique et coordonnées relevées sur place par nos inspecteurs.',
      trustReviewsTitle: 'Avis Authentiques',
      trustReviewsDesc: 'Seuls les voyageurs ayant effectué une réservation prouvée peuvent noter.',
      viewDocsBtn: 'Voir les documents de vérification',
      docsModalTitle: 'Dossier de Vérification Documentaire',
      docsModalSubtitle: 'Contrôle de conformité et audit sur place NHIMY',
      docsModalPlaceholderNote: 'La consultation sécurisée des licences et contrats audités sera reliée au panneau d’administration.',
      reviewsTitle: 'Avis des Touristes',
      reviewsRuleBadge: 'Réservé aux réservations vérifiées',
      reviewsEmptyTitle: 'Aucun avis enregistré pour l’instant',
      reviewsEmptyDesc: 'Cet établissement n’a pas encore reçu d’avis vérifié. Aucun avis n’est inventé ou importé.',
      reviewEligibilityNotice: 'Règle de Transparence : Vous ne pouvez publier un avis qu’après avoir terminé une réservation réelle et confirmée.',
    },
    entityPanel: {
      panelBadge: 'Espace Privé Professionnel',
      panelTitle: 'Tableau de Bord Établissement',
      logoutBtn: 'Déconnexion',
      viewMyPublicPageBtn: 'Voir ma page comme un touriste',
      backToPanelBtn: 'Retour au Tableau de Bord',
      securityBanner: 'Accès strictement réservé au compte Établissement. Votre mot de passe reste privé — l’équipe NHIMY n’y a jamais accès.',
      loginTab: 'Connexion',
      registerTab: 'Créer un Compte',
      forgotTab: 'Mot de passe oublié',
      emailLabel: 'E-mail de l’Établissement',
      passwordLabel: 'Mot de Passe',
      displayNameLabel: 'Nom du Responsable',
      signInBtn: 'Accéder au Tableau de Bord',
      createAccountBtn: 'Créer un Compte Établissement',
      sendResetBtn: 'Envoyer le lien de récupération',
      forgotNotice: 'La réinitialisation s’effectue exclusivement par lien/code sécurisé envoyé à votre e-mail.',
      resetSentSuccess: 'Lien de récupération sécurisé envoyé par e-mail.',
      orDivider: 'ou continuer avec Google',
      googleSignInBtn: 'Continuer avec Google',
      emailNotVerifiedTitle: 'Vérifiez votre e-mail avant d’accéder aux données privées',
      emailNotVerifiedDesc: 'Nous avons envoyé un lien de vérification. Seuls les comptes vérifiés peuvent enregistrer dans NHIMY.',
      resendVerifyBtn: 'Renvoyer l’e-mail de vérification',
      refreshVerifyBtn: 'J’ai vérifié mon e-mail',
      verifyEmailSentMsg: 'E-mail de vérification renvoyé.',
      roleDeniedTitle: 'Accès réservé aux Établissements',
      roleDeniedDesc: 'Cette session ne dispose pas des droits Établissement.',
      emailProviderNoticeTitle: 'Activation E-mail/Mot de passe dans Firebase Console',
      emailProviderNoticeSteps: 'Activez « Email/Password » dans Authentication > Sign-in method de la console Firebase, ou utilisez « Continuer avec Google ».',
      onboardingTitle: 'Configuration Initiale de Votre Établissement',
      onboardingSubtitle: 'Configurez votre fiche de base. Tous les compteurs démarrent à zéro jusqu’aux premières données réelles.',
      entityNameLabel: 'Nom Officiel de l’Établissement',
      categoryLabel: 'Catégorie Principale',
      primaryProvinceLabel: 'Province Principale',
      municipalityLabel: 'Municipalité / Quartier',
      referencePointLabel: 'Point de Repère Exact',
      basePriceLabel: 'Tarif de Base (Kz)',
      createProfileBtn: 'Créer le Tableau de Bord',
      tabOverview: 'Vue Générale',
      tabMessages: 'Messages',
      tabBookings: 'Réservations',
      tabCalendar: 'Calendrier',
      tabReviews: 'Avis',
      tabGps: 'Localisation GPS',
      tabAccount: 'Mon Compte',
      tabPayments: 'Paiements',
      tabCategoryModule: 'Module Métier',
      bookingsTodayLabel: "Réservations d'Aujourd'hui",
      newMessagesLabel: 'Nouveaux Messages',
      badgeStatusLabel: 'Statut du Badge NHIMY',
      badgeActiveUntilPrefix: 'Actif jusqu’au',
      badgePendingLabel: 'Audit sur place en attente',
      badgeExpiredLabel: 'Badge expiré — À renouveler',
      zeroFictionPanelNote: 'Transparence totale : tous les chiffres proviennent uniquement de vos données réelles.',
      messagesTitle: 'Conversations Touristes',
      messagesPhaseNotice: 'Chat direct en temps réel avec traduction automatique (PT/EN/FR) et justificatifs. Vous voyez uniquement nom, photo, pays, langue et visites.',
      messagesEmpty: 'Aucun message de touriste pour le moment.',
      countryLabel: 'Pays',
      languageLabel: 'Langue',
      unreadLabel: 'non lus',
      bookingsTitle: 'Gestion des Réservations',
      bookingsPhaseNotice: 'Confirmez en 1 clic. Le flux complet de justificatifs sera activé en Phase 9.',
      bookingsEmpty: 'Aucune réservation enregistrée pour cet établissement.',
      statusPending: 'En attente',
      statusConfirmed: 'Confirmée',
      statusCancelled: 'Annulée',
      confirmOneClickBtn: 'Confirmer (1 clic)',
      cancelBookingBtn: 'Annuler',
      calendarTitle: 'Calendrier de Disponibilité & Tarifs',
      calendarSubtitle: 'Définissez la disponibilité et le tarif en Kwanzas par date et service.',
      selectDateLabel: 'Date',
      selectServiceLabel: 'Chambre ou Service',
      dayStatusLabel: 'Statut du Jour',
      dayPriceLabel: 'Tarif du Jour (Kz)',
      saveSlotBtn: 'Enregistrer dans le Calendrier',
      savedSuccess: 'Modifications enregistrées.',
      reviewsEmptyPanel: 'Aucun avis vérifié enregistré pour le moment.',
      replyPlaceholder: 'Rédigez votre réponse officielle...',
      sendReplyBtn: 'Publier la Réponse',
      repliedBadge: 'Répondu le',
      gpsTitle: 'Ma Localisation & Repère d’Entrée',
      gpsSubtitle: 'Cliquez ou déplacez le repère directement sur la porte d’entrée.',
      gpsPhaseNotice: 'Coordonnées enregistrées. Le calcul réel d’itinéraire arrive en Phase 8.',
      dragPinHint: 'Cliquez ou déplacez le repère ci-dessous pour ajuster la porte :',
      entrancePhotoUrlLabel: 'URL Photo Réelle de l’Entrée',
      otherProvincesLabel: 'Autres Provinces Desservies',
      saveLocationBtn: 'Enregistrer la Localisation',
      accountTitle: 'Sécurité du Compte',
      accountEmailReadonly: 'E-mail de Connexion',
      accountRoleReadonly: 'Niveau de Permission',
      changePasswordTitle: 'Changer Mon Mot de Passe',
      currentPasswordLabel: 'Mot de Passe Actuel',
      newPasswordLabel: 'Nouveau Mot de Passe (min. 6 car.)',
      updatePasswordBtn: 'Mettre à jour',
      passwordUpdatedMsg: 'Mot de passe modifié avec sécurité.',
      paymentsTitle: 'Mes Moyens de Paiement',
      paymentsSubtitle: 'Sélectionnez les moyens acceptés pour informer le touriste.',
      paymentsNoProcessNotice: 'Note NHIMY : La plateforme ne traite jamais d’argent. Cette liste est purement informative.',
      paymentInstructionsLabel: 'Instructions de Paiement pour le Touriste (optionnel)',
      savePaymentsBtn: 'Enregistrer les Moyens de Paiement',
      hotelRoomsHeading: 'Mes Chambres',
      hotelServicesHeading: 'Mes Services Additionnels',
      houseModuleHeading: 'Données de la Maison & Mode de Location',
      houseRulesHeading: 'Règles de la Maison',
      guideProfileHeading: 'Profil du Guide Touristique',
      guideExcursionsHeading: 'Mes Services / Excursions',
      restaurantDailyDishHeading: 'Plat du Jour (Aujourd’hui)',
      restaurantDailyDishReminder: 'Rappel Quotidien : Vous n’avez pas encore publié le Plat du Jour aujourd’hui !',
      restaurantMenuHeading: 'Menu du Restaurant (Photo Obligatoire)',
      restaurantPhotoRequiredWarn: 'Règle NHIMY : Tout plat sans photo n’apparaît pas sur le menu public.',
      transportModuleHeading: 'Véhicules, Chauffeur & Expériences',
      transportVideoRequiredWarn: 'Obligatoire : Ajoutez l’URL vidéo du véhicule ou de l’expérience.',
      addNewItemBtn: 'Ajouter un Élément',
      itemNameLabel: 'Nom / Titre',
      itemDescLabel: 'Description / Détails',
      itemPhotoLabel: 'URL de la Photo',
      itemVideoLabel: 'URL de la Vidéo',
      itemPriceLabel: 'Prix (Kz)',
      itemCapacityLabel: 'Capacité (pers.)',
      itemAvailableLabel: 'Disponible',
      itemDurationLabel: 'Durée',
      itemDriverLabel: 'Chauffeur / Guide',
      itemVehicleLabel: 'Véhicule / Équipement',
      gpsStartLabel: 'Point GPS de Départ',
      gpsEndLabel: 'Point GPS d’Arrivée',
      deleteItemBtn: 'Supprimer',
      saveChangesBtn: 'Enregistrer',
    },
    touristArea: {
      areaBadge: 'Espace Privé du Touriste',
      areaTitle: 'Profil du Touriste & Parcours Voyageur',
      securityBanner: 'Votre compte et mot de passe sont gérés uniquement par vous. L’équipe NHIMY n’y a jamais accès.',
      roleDeniedTitle: 'Accès Réservé aux Touristes',
      roleDeniedDesc: 'Cette session correspond à un compte Établissement. Connectez-vous avec un compte Touriste.',
      onboardingTitle: 'Complétez Votre Profil Voyageur',
      onboardingSubtitle: 'Indiquez vos données essentielles et choisissez si vous activez le partage GPS.',
      fullNameLabel: 'Nom Complet',
      photoUrlLabel: 'Photo de Profil (requise pour le chat)',
      countryLabel: 'Pays d’Origine',
      preferredLangLabel: 'Langue Préférée',
      gpsToggleInitialLabel: 'Partager ma position GPS (désactivable à tout moment)',
      createProfileBtn: 'Accéder à Mon Espace Touriste',
      tabProfile: 'Mon Profil & Confidentialité',
      tabJourney: 'Parcours Touriste (7 Étapes)',
      tabBookings: 'Mes Réservations',
      tabConversations: 'Mes Conversations',
      tabFavorites: 'Mes Favoris',
      tabReviews: 'Mes Avis',
      tabAccount: 'Sécurité du Compte',
      privacyTitle: 'Bouclier de Confidentialité',
      privacyRuleSummary: 'Lorsque vous contactez un établissement, il voit uniquement ces 5 données — rien de plus :',
      privacyVisibleToEntityLabel: 'Visible par l’Établissement',
      privacyHiddenFromEntityLabel: 'Toujours masqué (e-mail, réservations, favoris, reçus, itinéraire)',
      visitsCountLabel: 'Visites enregistrées en Angola',
      gpsCardTitle: 'Ma Localisation (Contrôle GPS)',
      gpsCardDesc: 'Vous décidez d’activer ou non le partage de votre position GPS.',
      gpsOnLabel: 'Partage GPS Activé',
      gpsOffLabel: 'Partage GPS Désactivé',
      gpsPhase8Notice: 'Préférence enregistrée. Calcul réel de distance et navigation GPS actifs.',
      saveProfileBtn: 'Enregistrer le Profil',
      profileSavedMsg: 'Profil touriste mis à jour.',
      bookingsTitle: 'Mes Réservations & Justificatifs',
      bookingsSubtitle: 'Historique réel de vos réservations et reçus enregistrés.',
      bookingsEmpty: 'Aucune réservation effectuée pour le moment (0 enregistrements).',
      receiptRefLabel: 'Référence du Reçu',
      receiptUrlLabel: 'URL du Justificatif Enregistré',
      attachReceiptBtn: 'Enregistrer le Reçu',
      statusPending: 'En attente',
      statusConfirmed: 'Confirmée',
      statusCompleted: 'Terminée (Utilisée)',
      statusCancelled: 'Annulée',
      conversationsTitle: 'Mes Conversations (par Établissement)',
      conversationsSubtitle: 'Discussions séparées par établissement et reliées à la base de données.',
      conversationsEmpty: 'Aucune conversation engagée avec un établissement.',
      conversationsPhase9Notice: 'Chat direct en temps réel actif avec traduction automatique (PT/EN/FR) et envoi de justificatifs.',
      favoritesTitle: 'Mes Favoris Enregistrés',
      favoritesSubtitle: 'Hôtels, maisons, guides, restaurants et transports sauvegardés.',
      favoritesEmpty: 'Aucun favori enregistré pour le moment.',
      addFavoriteBtn: 'Ajouter aux Favoris',
      removeFavoriteBtn: 'Retirer',
      savedInFavorites: 'Enregistré',
      quickAddFromVerifiedLabel: 'Enregistrer depuis les établissements de référence :',
      reviewsTitle: 'Mes Avis (Uniquement Services Utilisés)',
      reviewsRuleBanner: 'Règle NHIMY : Vous ne pouvez évaluer que les établissements liés à une réservation terminée et utilisée.',
      reviewsEmpty: 'Aucun avis vérifié publié pour le moment.',
      noCompletedBookingsNotice: 'Aucune réservation terminée à évaluer pour l’instant. Le formulaire se débloque après un séjour réel.',
      selectCompletedBookingLabel: 'Service Utilisé',
      ratingLabel: 'Note (1 à 5)',
      commentLabel: 'Votre avis authentique',
      submitReviewBtn: 'Publier l’Avis Vérifié',
      journeyHeaderTitle: 'Parcours Touriste — Votre Plan en 7 Étapes',
      journeyHeaderSubtitle: 'Planifiez de l’arrivée au retour et générez votre Billet Récapitulatif NHIMY.',
      saveJourneyBtn: 'Enregistrer le Parcours',
      journeySavedMsg: 'Parcours enregistré dans la base de données.',
      step1Title: '1. Arrivée',
      step2Title: '2. Hébergement',
      step3Title: '3. Activités',
      step4Title: '4. Retour',
      step5Title: '5. Mon Résumé',
      step6Title: '6. Pendant le Séjour',
      step7Title: '7. Après le Séjour',
      arrivalDateLabel: 'Date d’Arrivée',
      airportLabel: 'Aéroport d’Arrivée',
      arrivalTimeLabel: 'Heure Prévue',
      destinationProvLabel: 'Province de Destination',
      suggestedTransportLabel: 'Transports Suggérés dans cette Province',
      selectTransportBtn: 'Choisir ce Transport',
      selectedLabel: 'Sélectionné',
      noTransportInProvNotice: 'Aucun transport enregistré dans cette province pour le moment.',
      checkInLabel: 'Arrivée (Check-in)',
      checkOutLabel: 'Départ (Check-out)',
      availableStaysTitle: 'Hôtels & Maisons Disponibles à cette Date',
      noAvailableStayNotice: 'Aucun hébergement n’a de disponibilité enregistrée pour cette date exacte.',
      selectStayBtn: 'Choisir cet Hébergement',
      interestsLabel: 'Vos Centres d’Intérêt',
      interestBeach: 'Plage & Côte',
      interestCulture: 'Culture & Histoire',
      interestFood: 'Gastronomie Angolaise',
      interestNature: 'Nature & Paysages',
      suggestedItineraryTitle: 'Itinéraire Conseillé pour la Province',
      acceptItineraryBtn: 'Accepter l’Itinéraire',
      itineraryAcceptedBadge: 'Itinéraire Accepté',
      swapActivitiesLabel: 'Ou modifier / choisir des activités de la province :',
      returnDateLabel: 'Date de Retour',
      returnTransportLabel: 'Transport de Retour vers l’Aéroport',
      wantsAirportGuideLabel: 'Je souhaite un guide d’accompagnement vers l’aéroport',
      selectGuideLabel: 'Choisir un Guide Disponible',
      ticketTitle: 'Billet Récapitulatif — Mon Résumé NHIMY',
      ticketSubtitle: 'Toutes les étapes de votre voyage réunies sur un seul billet officiel.',
      ticketPassengerLabel: 'Voyageur',
      ticketArrivalLabel: 'Arrivée & Transport',
      ticketStayLabel: 'Hébergement',
      ticketActivitiesLabel: 'Intérêts & Programme',
      ticketReturnLabel: 'Retour & Guide Aéroport',
      ticketReceiptsLabel: 'Reçus Enregistrés',
      ticketGpsLabel: 'Statut GPS',
      ticketSosBtn: 'Assistance SOS NHIMY',
      printTicketBtn: 'Imprimer le Billet',
      duringTripTitle: 'Pendant le Séjour — Suivi Actif',
      duringTripGpsState: 'État actuel du partage GPS :',
      duringTripChatNote: 'Conversations actives pour ce séjour :',
      duringTripPhaseNotice: 'Itinéraires GPS réels et chat direct traduit (PT/EN/FR) opérationnels durant tout votre séjour.',
      afterTripTitle: 'Après le Séjour — Évaluer Uniquement l’Utilisé',
      afterTripDesc: 'Les avis sont strictement réservés aux réservations terminées et utilisées.',
    },
    adminPanel: {
      panelBadge: 'Administration Interne',
      panelTitle: 'Panneau Administratif NHIMY',
      panelSubtitle: 'Gouvernance officielle de l’écosystème, vérifications et labels.',
      securityBanner: 'Accès restreint à l’équipe NHIMY avec niveaux d’accès et journal d’audit immuable.',
      loginTab: 'Connexion',
      registerInvitedTab: 'Activer Invitation',
      forgotTab: 'Mot de passe oublié',
      emailLabel: 'E-mail Équipe / Personnel',
      passwordLabel: 'Mot de passe personnel',
      displayNameLabel: 'Nom Complet',
      signInBtn: 'Accéder au Panneau NHIMY',
      createInvitedAccountBtn: 'Créer Compte Invité',
      sendResetBtn: 'Envoyer Lien de Réinitialisation',
      forgotNotice: 'Vous gérez votre mot de passe seul. Un lien sécurisé sera envoyé à votre e-mail.',
      resetSentSuccess: 'E-mail de récupération envoyé. Vérifiez votre boîte de réception.',
      orDivider: 'ou',
      googleSignInBtn: 'Continuer avec Google',
      emailNotVerifiedTitle: 'Confirmez votre e-mail d’abord',
      emailNotVerifiedDesc: 'Pour la sécurité NHIMY, la validation de votre adresse e-mail est obligatoire.',
      resendVerifyBtn: 'Renvoyer l’E-mail de Vérification',
      refreshVerifyBtn: 'J’ai confirmé mon e-mail',
      verifyEmailSentMsg: 'E-mail de vérification renvoyé.',
      blockedTitle: 'Compte Bloqué par le Propriétaire',
      blockedDesc: 'Ce compte a été bloqué suite à un départ ou par sécurité. Tous les accès sont révoqués.',
      unauthorizedTitle: 'Accès Non Autorisé',
      unauthorizedDesc: 'Cet e-mail ne dispose pas d’un rôle actif ni d’une invitation émise par le Propriétaire (Niveau 1).',
      inviteHelperNote: 'Seuls les membres préalablement invités par le Niveau 1 peuvent activer un compte ici.',
      logoutBtn: 'Déconnexion',
      level1Label: 'Niveau 1 · Propriétaire',
      level2Label: 'Niveau 2 · Second Responsable',
      level3Label: 'Niveau 3 · Opérationnel',
      tabOverview: 'Vue Générale',
      tabEntities: 'Entités',
      tabVerifications: 'Vérifications',
      tabModeration: 'Réclamations / Avis',
      tabReports: 'Rapports',
      changePasswordBtn: 'Changer Mot de passe',
      changePasswordTitle: 'Modifier Mon Mot de passe',
      currentPasswordLabel: 'Mot de passe actuel',
      newPasswordLabel: 'Nouveau mot de passe (min. 6 car.)',
      updatePasswordBtn: 'Mettre à jour',
      passwordUpdatedMsg: 'Mot de passe modifié et enregistré dans l’audit.',
      googleNoPasswordNotice: 'Connecté via Google. Gérez votre mot de passe sur votre compte Google.',
      overviewTitle: 'Vue Générale en Temps Réel',
      liveDbBadge: 'Base de Données en Direct',
      kpiVerifiedEntities: 'Entités Vérifiées',
      kpiTotalEntities: 'Total des Entités',
      kpiPendingVerifications: 'Vérifications / Propositions',
      kpiRegisteredTourists: 'Touristes Inscrits',
      kpiOpenModeration: 'Dossiers Ouverts',
      categoryBreakdownTitle: 'Répartition Réelle par Catégorie',
      chartNoticeTitle: 'Graphique Historique Indisponible',
      chartNoticeDesc: 'Données temporelles insuffisantes pour tracer un graphique réel. Compteurs en direct affichés uniquement.',
      level1ConfidentialTitle: 'Zone Confidentielle Niveau 1 · Équipe & Audit',
      level1ConfidentialSubtitle: 'Réservé au Propriétaire : niveaux d’accès, blocage en 1 clic et journal d’activité.',
      level2And3RestrictedNotice: 'La gestion de l’équipe et les journaux d’audit sont strictement réservés au Niveau 1.',
      inviteMemberTitle: 'Inviter un Membre (Niveau 2 ou 3)',
      inviteEmailLabel: 'E-mail du Membre',
      inviteNameLabel: 'Nom du Membre',
      inviteLevelLabel: 'Niveau d’Accès',
      sendInviteBtn: 'Envoyer l’Invitation',
      inviteSentMsg: 'Invitation enregistrée. Le membre peut maintenant activer son compte.',
      teamListTitle: 'Membres Actifs et Bloqués',
      activeStatus: 'Actif',
      blockedStatus: 'Bloqué',
      blockOneClickBtn: 'Bloquer en 1 Clic',
      unblockBtn: 'Réactiver l’Accès',
      pendingInvitesTitle: 'Invitations Émises',
      revokeInviteBtn: 'Révoquer',
      auditLogTitle: 'Journal d’Audit (Qui, Quand, Action)',
      auditLogEmpty: 'Aucune action enregistrée pour le moment.',
      entitiesTitle: 'Gestion des Entités',
      addEntityTitle: 'Ajouter une Entité (Niveaux 1 et 2)',
      addEntityReadOnlyNote: 'Mode Niveau 3 : consultez les entités et proposez des modifications de label au Niveau 1 ou 2.',
      entityNameLabel: 'Nom de l’Entité',
      categoryLabel: 'Catégorie',
      provinceLabel: 'Province Principale',
      municipalityLabel: 'Municipalité',
      referencePointLabel: 'Point de Repère / Adresse',
      basePriceLabel: 'Tarif de Base (Kz)',
      entrancePhotoLabel: 'URL Photo de l’Entrée',
      gpsMethodLabel: 'Méthode de Marquage GPS (Phase 1)',
      gpsMethodPresencial: '1. Coordonnées sur Place',
      gpsMethodPainel: '2. Épingle sur Panneau',
      gpsMethodEndereco: '3. Adresse Écrite / Repère',
      gpsPainelHint: 'Cliquez ou touchez ci-dessous pour placer les coordonnées exactes.',
      gpsEnderecoNote: 'L’adresse écrite est enregistrée avec le centre de la province en attendant la visite.',
      badgeStatusLabel: 'État du Label',
      badgeActive: 'Label Actif',
      badgePending: 'En Attente',
      badgeExpired: 'Expiré / Retiré',
      badgeActiveUntilLabel: 'Label actif jusqu’au (date)',
      createEntityBtn: 'Enregistrer l’Entité',
      entityCreatedMsg: 'Entité ajoutée à la base de données.',
      filterAllProvinces: 'Toutes les Provinces',
      filterAllCategories: 'Toutes les Catégories',
      searchEntityPlaceholder: 'Rechercher par nom ou municipalité...',
      activeStateLabel: 'Active',
      inactiveStateLabel: 'Désactivée',
      grantBadgeBtn: 'Attribuer Label',
      removeBadgeBtn: 'Retirer Label',
      deactivateBtn: 'Désactiver',
      reactivateBtn: 'Réactiver',
      proposeBadgeTitle: 'Proposer Action Label (Opérationnel)',
      proposeGrantOption: 'Proposer Attribution du Label',
      proposeRemoveOption: 'Proposer Retrait du Label',
      proposalReasonPlaceholder: 'Motif technique de la proposition...',
      submitProposalBtn: 'Envoyer la Proposition',
      proposalSubmittedMsg: 'Proposition transmise au Niveau 1 ou 2.',
      noContractsNote: 'Aucun contrat financier ici — uniquement statut opérationnel et « Label actif jusqu’au [date] ».',
      verificationsTitle: 'Vérifications & Propositions de Label',
      verificationsSubtitle: 'Suivi des visites en attente et décisions sur les propositions Niveau 3.',
      verificationsEmpty: 'Aucune vérification ni proposition en attente.',
      stageLabel: 'Étape du Processus',
      stagePendingVisit: 'Visite en Attente',
      stageDocsChecked: 'Documents Vérifiés',
      stageGpsVerified: 'GPS Vérifié',
      stageApproved: 'Approuvé',
      stageRejected: 'Rejeté',
      verificationNotePlaceholder: 'Note d’inspection...',
      saveProgressBtn: 'Enregistrer Étape',
      pendingProposalLabel: 'Proposition Niveau 3 en Attente',
      approveProposalBtn: 'Approuver Décision',
      rejectProposalBtn: 'Rejeter Proposition',
      moderationTitle: 'Réclamations & Modération des Avis',
      moderationSubtitle: 'Suivi et résolution des réclamations ou avis signalés.',
      logReportTitle: 'Enregistrer un Signalement',
      targetEntityLabel: 'Entité Concernée',
      sourceTypeLabel: 'Type de Signalement',
      sourceComplaint: 'Réclamation Touriste',
      sourceReview: 'Avis Signalé',
      reporterLabel: 'Identifiant du Déclarant',
      reasonLabel: 'Motif / Description',
      submitReportBtn: 'Enregistrer Signalement',
      reportsEmpty: 'Aucune réclamation ou avis signalé pour le moment.',
      statusOpen: 'Ouvert',
      statusUnderReview: 'En Analyse',
      statusResolved: 'Résolu',
      statusDismissed: 'Classé',
      operationalNoteLabel: 'Note Opérationnelle',
      saveOperationalNoteBtn: 'Enregistrer Note',
      resolutionNoteLabel: 'Note de Décision Finale',
      resolveBtn: 'Résoudre (Niveau 1/2)',
      dismissBtn: 'Classer (Niveau 1/2)',
      level3ModerationNote: 'Le Niveau 3 peut ajouter des notes ; seul le Niveau 1 ou 2 clôture la décision.',
      reportsTitle: 'Rapports & Export de Données Réelles',
      reportsSubtitle: 'Export direct des données Firestore sans aucune projection artificielle.',
      reportsZeroFictionNotice: 'Chaque fichier exporte exclusivement les enregistrements réels présents dans Firestore.',
      exportEntitiesCsv: 'Exporter Entités (CSV)',
      exportEntitiesJson: 'Exporter Entités (JSON)',
      exportVerificationsCsv: 'Exporter Vérifications (CSV)',
      exportModerationCsv: 'Exporter Modération (CSV)',
      exportAuditCsv: 'Exporter Audit Confidentiel (CSV)',
      auditExportLevel1Only: 'L’export d’audit est strictement réservé au Niveau 1 (Propriétaire).',
      recordsAvailableLabel: 'enregistrements réels disponibles',
    },
    chat: {
      modalTitle: 'Chat Direct avec l’Établissement',
      completeProfileGateTitle: 'Complétez Votre Profil pour Ouvrir le Chat',
      completeProfileGateDesc: 'Pour la confiance mutuelle, le chat s’ouvre après avoir renseigné nom, photo, pays et langue préférée.',
      missingFieldsPrefix: 'Champs requis manquants :',
      missingFieldName: 'Nom',
      missingFieldPhoto: 'Photo',
      missingFieldCountry: 'Pays',
      missingFieldLang: 'Langue',
      completeNowBtn: 'Enregistrer & Ouvrir le Chat',
      uploadAvatarBtn: 'Charger une Photo',
      uploadingPhoto: 'Optimisation de la photo...',
      photoReadyBadge: 'Photo prête',
      loginRequiredTitle: 'Connectez-vous en tant que Touriste',
      loginRequiredDesc: 'Connectez-vous avec votre compte touriste vérifié pour envoyer des messages traduits et des reçus.',
      openTouristAreaBtn: 'Ouvrir Espace Touriste / Connexion',
      privacyBadgeEntity: 'Données partagées avec l’établissement : uniquement nom, photo, pays, langue et visites',
      visitsBadgeLabel: 'visites',
      autoTranslateActive: 'Traduction automatique PT / EN / FR active',
      originalToggle: 'Voir l’original',
      translatedToggle: 'Voir la traduction',
      translationErrorBadge: 'Traduction indisponible pour le moment',
      retryTranslateBtn: 'Réessayer la traduction',
      attachReceiptLabel: 'Joindre un Reçu',
      attachLimitHint: 'JPG/PNG/WebP ou PDF (max 260 Ko)',
      attachedLabel: 'Reçu joint',
      downloadReceiptBtn: 'Ouvrir / Télécharger',
      seenLabel: 'Vu',
      awaitingReplyLabel: 'En attente de réponse depuis',
      slowReplyBannerTitle: 'Rappel de Réponse en Attente',
      slowReplyBannerDesc: 'Des discussions avec des touristes attendent une réponse depuis plus de 15 minutes :',
      openThreadBtn: 'Répondre Maintenant',
      responseSpeedLabel: 'Temps moyen de réponse',
      responseSpeedNone: 'Pas encore d’historique',
      realResponsesSuffix: 'réponses réelles',
      messagePlaceholder: 'Écrivez votre message dans votre langue...',
      sendBtn: 'Envoyer',
      sendingBtn: 'Traduction et envoi...',
      emptyMessagesHint: 'Démarrez la discussion ci-dessous. Chacun lit dans sa propre langue.',
      backToListBtn: 'Discussions',
      selectThreadHint: 'Sélectionnez une discussion pour afficher les messages.',
      yourWritingLangLabel: 'Écriture en',
      touristRoleNote: 'Sans séquestre bancaire : les justificatifs restent uniquement dans cette discussion privée.',
    },
  },
};

export type FullTranslations = Translations & ExtendedTranslationBundle;

const mergedTranslations: Record<Language, FullTranslations> = {
  pt: { ...translations.pt, ...extendedTranslations.pt },
  en: { ...translations.en, ...extendedTranslations.en },
  fr: { ...translations.fr, ...extendedTranslations.fr },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: FullTranslations;
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'pt',
  setLanguage: () => {},
  t: mergedTranslations.pt,
});

export const LanguageProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('nhimy_lang') as Language;
    return saved && ['pt', 'en', 'fr'].includes(saved) ? saved : 'pt';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('nhimy_lang', lang);
  };

  useEffect(() => {
    document.documentElement.lang = language;
    auth.languageCode = language;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: mergedTranslations[language] }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => useContext(LanguageContext);

export function useTranslateError() {
  const { t } = useTranslation();
  return (err: unknown) => translateAppError(err, t);
}

export { translateAppError };
