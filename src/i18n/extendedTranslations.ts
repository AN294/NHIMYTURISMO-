import { Language } from '../types';

export interface ExtendedTranslationBundle {
  common: {
    close: string;
    refresh: string;
    loading: string;
    online: string;
    offline: string;
    weakNetwork: string;
    angolaOfficial: string;
    verifiedBadge: string;
    translatingShort: string;
    yes: string;
    no: string;
    save: string;
    cancel: string;
    remove: string;
    edit: string;
    add: string;
    back: string;
    error: string;
    or: string;
    defaultEntityName: string;
    defaultTouristName: string;
    defaultOwnerName: string;
    noneYet: string;
    noPhotoShort: string;
    photoShort: string;
  };
  bookingModal: {
    titleRestaurant: string;
    titleBooking: string;
    certifiedOperator: string;
    directNegotiationTitle: string;
    directNegotiationDesc: string;
    phaseNote: string;
    understoodBtn: string;
  };
  gps: {
    mapsQuotaBanner: string;
    mapsQuotaHowToFix: string;
    permissionPromptTitle: string;
    onlineBadge: string;
    weakModeBadge: string;
    offlineBadge: string;
    activeCoordsPrefix: string;
    permissionHint: string;
    locatingBtn: string;
    yesUseGpsBtn: string;
    turnOffGpsBtn: string;
    noChooseZoneBtn: string;
    weakModeBtnTitle: string;
    weakModeActiveLabel: string;
    lightModeLabel: string;
    provinceFieldLabel: string;
    zoneFieldLabel: string;
    zonePlaceholder: string;
    confirmManualZoneBtn: string;
    youAreHere: string;
    youAreHereGpsPrefix: string;
    bearingLabel: string;
    linearDistanceLabel: string;
    estimateLabel: string;
    clickVectorMapHint: string;
    centerLabel: string;
    cachedPinsLabel: string;
    offlineVectorTitle: string;
    quotaVectorTitle: string;
    lowBandwidthVectorTitle: string;
    defaultVectorTitle: string;
    dragPinToDoor: string;
    gpsRouteDirectionsPrefix: string;
    mapsRoutesTitle: string;
    verifiedCoordsBadge: string;
    liveLocationActive: string;
    pendingLocationBadge: string;
    pendingLocationEntityNotice: string;
    byCar: string;
    onFoot: string;
    googleMapsRouteLabel: string;
    offlineHaversineLabel: string;
    enableGpsHint: string;
    stepByStepTitle: string;
    exactCoordsTitle: string;
    saveOfflinePackBtn: string;
    openInGoogleMapsBtn: string;
    manualZoneLabel: string;
    fromLabel: string;
    enableGpsOrZoneBelow: string;
    optionalWorksOfflineHint: string;
    pinVerifiedLabel: string;
  };
  offlinePacks: {
    title: string;
    savedCountSuffix: string;
    desc: string;
    localsSuffix: string;
    capitalLabel: string;
    updateBtn: string;
    removeBtn: string;
    savingBtn: string;
    downloadBtn: string;
    downloadedBadge: string;
    savedPackFeedback: string;
    searchPlaceholder: string;
    clearSearchBtn: string;
    showingProvincesSuffix: string;
    noProvincesFound: string;
    networkErrorOffline: string;
    networkErrorTimeout: string;
    storageQuotaError: string;
    genericPackError: string;
    retryBtn: string;
  };
  pwa: {
    installedBadge: string;
    installTitle: string;
    installBtn: string;
    installMobileTitle: string;
    iosTitle: string;
    iosDesc: string;
    iosStep1: string;
    iosStep2: string;
    understoodBtn: string;
  };
  categoryModule: {
    defaultDuration: string;
    hotelOptBreakfast: string;
    hotelOptPool: string;
    hotelOptTransfer: string;
    hotelOptGuide: string;
    houseModeLabel: string;
    houseModeFull: string;
    houseModeRooms: string;
    houseModeBoth: string;
    houseAmenitiesLabel: string;
    houseAmenitiesPlaceholder: string;
    houseSmokingLabel: string;
    housePetsLabel: string;
    guideAgeLabel: string;
    guideLanguagesLabel: string;
    guideLanguagesPlaceholder: string;
    guideZonesLabel: string;
    guideZonesPlaceholder: string;
    restaurantDishNameLabel: string;
    restaurantDishNamePlaceholder: string;
    restaurantHoursLabel: string;
    restaurantPublishDishBtn: string;
    gpsCurrentBtn: string;
    geocodeBtn: string;
    gpsStartInputPlaceholder: string;
    gpsEndInputPlaceholder: string;
    excursionGpsBadge: string;
    entityPinShortLabel: string;
    excursionPinShortLabel: string;
    emptyCatalogNotice: string;
    videoBadge: string;
    editItemBtn: string;
    editingBannerTitle: string;
    saveItemEditBtn: string;
    cancelEditBtn: string;
  };
  errors: {
    generic: string;
    authInvalidCredential: string;
    authTooManyRequests: string;
    authEmailInUse: string;
    authWeakPassword: string;
    authInvalidEmail: string;
    authNetworkFailed: string;
    authPopupClosed: string;
    authWrongCurrentPassword: string;
    authNoEmailUser: string;
    emailNotVerifiedYet: string;
    invalidImageFile: string;
    invalidAttachmentFile: string;
    pdfTooLarge: string;
    imageTooLarge: string;
    fileReadFailed: string;
    gpsUnsupported: string;
    gpsDenied: string;
    gpsUnavailable: string;
    gpsEntityFetchFail: string;
    geocodeEmptyAddress: string;
    geocodeQuotaExceeded: string;
    geocodeFailed: string;
    coordsOutsideAngola: string;
    missingDoorPhoto: string;
    gpsAdminConfirmationRequired: string;
    rejectionReasonRequired: string;
    invalidAngolaNif: string;
    alvaraExpiredBadgeBlocked: string;
    alvaraExemptionReasonRequired: string;
    complianceDocInvalidType: string;
    complianceDocTooLarge: string;
    complianceDocUnauthorized: string;
    complianceDocReadFailed: string;
    nationalityRequired: string;
    nationalityOtherRequired: string;
    reviewExistenceRequired: string;
    reviewNightsRequired: string;
    offlineIndexedDbUnavailable: string;
    offlineOpenError: string;
    offlineReadError: string;
    offlineInvalidProvince: string;
    offlineSaveError: string;
    offlineDeleteError: string;
    adminLevel1Or2Required: string;
    adminLevel1Only: string;
    adminPasswordChangeFail: string;
    adminInviteMissingFields: string;
    chatEmptyMessage: string;
    chatIncompleteProfile: string;
    sosEmptyNoteAndPositionFail: string;
    bookingPaymentRequired: string;
    bookingCardNumbersBlocked: string;
    reviewIncompleteComment: string;
    reviewAlreadySubmitted: string;
    adminCreateEntityEmailRequired: string;
    adminCreateEntityPasswordWeak: string;
    adminEntityAuthEmailInUse: string;
    partnerGroupNameRequired: string;
    partnerNameRequired: string;
    partnerLogoRequired: string;
    partnerDescRequired: string;
    partnerWebsiteInvalid: string;
    partnerGroupHasPartners: string;
    targetPartnerGroupRequired: string;
    receiptUrlInvalid: string;
    entityPaymentMethodMinOne: string;
    entityNameRequired: string;
    bulkEmptySelection: string;
    bulkBadgeConfirmRequired: string;
    twoFactorInvalidCode: string;
    twoFactorCodeAlreadyUsed: string;
    twoFactorSetupRequired: string;
    smtpNotConfigured: string;
    inviteEmailSendFailed: string;
    mediaUploadEmptyFile: string;
    mediaUploadInvalidImageType: string;
    mediaUploadInvalidVideoType: string;
    mediaUploadImageTooLarge: string;
    mediaUploadVideoTooLarge: string;
    mediaUploadOffline: string;
    mediaUploadCancelled: string;
    mediaUploadTimeout: string;
    mediaUploadQuotaExceeded: string;
    mediaUploadUnauthorized: string;
    mediaUploadBucketUnavailable: string;
    mediaUploadFailed: string;
  };
  unifiedLogin: {
    badge: string;
    title: string;
    subtitle: string;
    emailLabel: string;
    passwordLabel: string;
    signInBtn: string;
    signingInBtn: string;
    forgotLink: string;
    forgotTitle: string;
    forgotDesc: string;
    sendResetBtn: string;
    backToLoginBtn: string;
    registerTouristLink: string;
    registerTouristTitle: string;
    registerTouristNote: string;
    fullNameLabel: string;
    createTouristAccountBtn: string;
    googleBtn: string;
    orDivider: string;
    verifyEmailTitle: string;
    verifyEmailDesc: string;
    resendVerifyBtn: string;
    refreshVerifyBtn: string;
    verifySentMsg: string;
    resetSentMsg: string;
    detectingRoleMsg: string;
  };
  ext: {
    hero: {
      tagBeachCoast: string;
      tagNatureWaterfalls: string;
      tagMountainsViewpoints: string;
      tagDesertCoast: string;
      tagWorldHeritage: string;
      pillMussulo: string;
      pillKalandula: string;
      pillSerraLeba: string;
      pillTundavala: string;
      pillDesertoNamibe: string;
      pillBaiaAzul: string;
      pillMbanzaKongo: string;
    };
    search: {
      verifiedSuffix: string;
      activeSuffix: string;
      statProvinces: string;
      statCategories: string;
      statVerifiedSeal: string;
    };
    categories: {
      exploreCta: string;
    };
    provinces: {
      allRegionsFilter: string;
      regionNorth: string;
      regionCenter: string;
      regionSouth: string;
      regionEast: string;
      legalDivisionNote: string;
      aboutProvinceTitle: string;
      highlightsTitle: string;
      verifiedOperatorsLabel: string;
      verifiedCountSuffix: string;
      exploreInSearchBtn: string;
      exploreProvinceBtn: string;
      changeProvinceLabel: string;
      provinceOfPrefix: string;
      regionPrefix: string;
      hideDemoCards: string;
      viewDemoCardsFormat: string;
      operatorsInPrefix: string;
      noneYetTitle: string;
      noneYetDesc: string;
      previewCardsCta: string;
      regionalCoverageBadge: string;
      strictGpsBadge: string;
      inPrefix: string;
      gpsStrictNote: string;
      calcRouteToPrefix: string;
      transparencyReviewsBadge: string;
      gpsDoorAudited: string;
      gpsLocationPending: string;
      rateNightLabel: string;
      priceDayLabel: string;
      peopleSuffix: string;
      guideDailyRateLabel: string;
      actionAsk: string;
      actionMenu: string;
      actionBook: string;
      experienceValueLabel: string;
      openingHoursLabel: string;
    };
    verified: {
      hidePreview: string;
      nonNegotiableRuleTitle: string;
      clickToPreviewCards: string;
      demoWarningText: string;
      backToRealEmptyState: string;
      unitPerNight: string;
      unitPerPerson: string;
    };
    testimonials: {
      pillConfirmedBookings: string;
      pillBankReceiptVerified: string;
      pillZeroManipulated: string;
    };
    sponsors: {
      partner1Name: string;
      partner1Note: string;
      partner2Name: string;
      partner2Note: string;
      partner3Name: string;
      partner3Note: string;
      partner4Name: string;
      partner4Note: string;
      emptyTitle: string;
      emptyDesc: string;
      visitSiteBtn: string;
      partnersCountSuffix: string;
      groupBadgePrefix: string;
    };
    footer: {
      platformCol: string;
      operatorsCol: string;
      supportSafetyCol: string;
      badgeCriteriaLink: string;
      doorGpsAuditLink: string;
      institutionalPartnersLink: string;
      travelerSupportLink: string;
      madeWithPrideAngola: string;
      sosFabAriaLabel: string;
      sosFabLabel: string;
      portalUnifiedSubtitle: string;
    };
    modals: {
      guideFluentDesc: string;
      guideAll21ProvincesNote: string;
      joinHeadline: string;
      joinCommercialContactLabel: string;
    };
    sos: {
      centralTeamLabel: string;
      activeBookingTag: string;
      centerTag: string;
      gpsActiveTag: string;
      manualZoneTag: string;
      msgSentWithAccuracy: string;
      msgSentManual: string;
      msgQueuedOfflinePrefix: string;
      msgQueuedOfflineSuffix: string;
      gpsUpdatedSuccess: string;
      copiedSuccess: string;
      copyFallbackMsg: string;
      modalTitle: string;
      modalSubtitle: string;
      securityTransparencyBanner: string;
      currentPositionLabel: string;
      gettingGpsBtn: string;
      updateMyGpsBtn: string;
      offlineQueueNotice: string;
      targetLabel: string;
      noteLabel: string;
      notePlaceholder: string;
      sendingBtn: string;
      sendSosBtn: string;
      copySosBtn: string;
      coordEmailLabel: string;
      supportChatLabel: string;
      supportChatChannel: string;
      footerSecurityNote: string;
      offlineQueuedCountBadge: string;
      syncOfflineQueuedToast: string;
      lifeRiskBannerTitle: string;
      lifeRiskBannerBody: string;
      nearbyHealthTitle: string;
      nearbyHealthSubtitle: string;
      noHealthPartnersYet: string;
      previewPartnerBadge: string;
      verifiedPartnerBadge: string;
      callClinicBtn: string;
      noPhoneConfigured: string;
      viewClinicProfileBtn: string;
      chatClinicBtn: string;
      directionsGpsBtn: string;
      requestCareBtn: string;
      careRequestPanelTitle: string;
      careDirectPayDisclaimer: string;
      careShareGpsNote: string;
      careTwoWayHint: string;
      careAlsoAlertGuideLabel: string;
      careNoteLabel: string;
      careNotePlaceholder: string;
      careSubmitBtn: string;
      careSendingBtn: string;
      careSentSuccessPrefix: string;
      careQueuedOfflineMsg: string;
      cancelCareSelectionBtn: string;
      careConsentCheckboxLabel: string;
      careConsentRequiredError: string;
    };
    entityPage: {
      dynamicFallbackDescription: string;
      dynamicBasePriceUnit: string;
      dynamicMonthLabel: string;
      gpsPendingLocationNotice: string;
      autoTranslatedBanner: string;
    };
    health: {
      subcatHospital: string;
      subcatPharmacy: string;
      subcatDentist: string;
      subcatOptician: string;
      subcatAmbulance: string;
      subcategoryLabel: string;
      specialtiesLabel: string;
      emergency24hLabel: string;
      nightDuty24hLabel: string;
      deliveryAvailableLabel: string;
      opticalServicesLabel: string;
      ambulanceVehicleLabel: string;
      ambulanceEquipmentLabel: string;
      coverageZonesLabel: string;
      pricePerCallLabel: string;
      pricePerKmLabel: string;
      openingHoursLabel: string;
      available24hBadge: string;
      noEmergencyBadge: string;
      nightDutyBadge: string;
      standardHoursBadge: string;
      deliveryYesBadge: string;
      deliveryNoBadge: string;
      dentistCalendarHint: string;
      scheduleAppointmentBtn: string;
      featuredServicesTitle: string;
      goldenRuleHealthNote: string;
      noFeaturedServicesYet: string;
      unitPerCall: string;
      unitPerService: string;
      allSubcategoriesFilter: string;
      panelHeading: string;
      panelSubtitle: string;
      saveHealthProfileBtn: string;
      servicesCatalogHeading: string;
      commaSeparatedHint: string;
      specialtiesPlaceholder: string;
      opticalServicesPlaceholder: string;
      ambulanceVehiclePlaceholder: string;
      ambulanceEquipmentPlaceholder: string;
      coverageZonesPlaceholder: string;
      dentistPanelCalendarNote: string;
      hiddenNoPhotoBadge: string;
      serviceEquipmentLabel: string;
      serviceDurationHint: string;
    };
    transportFuel: {
      serviceTypeLabel: string;
      typeTransportExp: string;
      typeFuelStation: string;
      allSubtypesFilter: string;
      fuelTypesLabel: string;
      fuelGasolina: string;
      fuelGasoleo: string;
      fuelGpl: string;
      fuelEletrico: string;
      customFuelLabel: string;
      customFuelPlaceholder: string;
      open24hLabel: string;
      open24hBadge: string;
      regularHoursBadge: string;
      openingHoursLabel: string;
      stationPhotoNote: string;
      panelHeading: string;
      panelSubtitle: string;
      saveFuelProfileBtn: string;
      fuelCatalogHeading: string;
      fuelItemPlaceholder: string;
      fuelPriceHint: string;
      servicesTitleFuel: string;
      verifiedFuelBadge: string;
      unitPerLiter: string;
      noFuelTypesHint: string;
    };
    entityPanel: {
      namePlaceholder: string;
      emailPlaceholder: string;
      emailLabelSimple: string;
      sosAlertsHeading: string;
      sosAckBtn: string;
      sosAckDefaultNote: string;
      sosFromLabel: string;
      gpsStatusPending: string;
      gpsStatusConfirmed: string;
      gpsStatusAwaitingAdmin: string;
      useCurrentGpsBtn: string;
      geocodeAddressBtn: string;
      methodBHint: string;
      paymentBankTransfer: string;
      paymentCashOnSite: string;
      previewCalendarLabel: string;
      previewDoubleBed: string;
      previewDailyDish: string;
      previewOneDay: string;
      pinHintDynamicNotice: string;
      mustChangePwdBannerTitle: string;
      mustChangePwdBannerDesc: string;
      mustChangePwdActionBtn: string;
      tabPublicContent: string;
      publicContentTitle: string;
      publicContentSubtitle: string;
      coverPhotoLabel: string;
      galleryPhotosLabel: string;
      addGalleryPhotoPlaceholder: string;
      addGalleryPhotoBtn: string;
      promoVideoUrlLabel: string;
      descriptionPtLabel: string;
      descriptionEnLabel: string;
      descriptionFrLabel: string;
      openingHoursLabel: string;
      weeklyMenuTitle: string;
      weeklyMenuSubtitle: string;
      saveWeeklyMenuBtn: string;
      dayMon: string;
      dayTue: string;
      dayWed: string;
      dayThu: string;
      dayFri: string;
      daySat: string;
      daySun: string;
      dishNamePlaceholder: string;
      criteriaScorePrefix: string;
      paymentMethodsCountLabel: string;
      contactPhoneLabel: string;
      contactPhonePlaceholder: string;
      careRequestBadge: string;
      openInMapsBtn: string;
      uploadImageBtn: string;
      uploadVideoBtn: string;
      uploadingLabel: string;
      cancelUploadBtn: string;
      uploadImageHint: string;
      uploadVideoHint: string;
      removeMediaBtn: string;
      sourceStorageBadge: string;
      sourceExternalBadge: string;
      uploadOrExternalHint: string;
      mediaUploadedSavedNotice: string;
      mediaRemovedNotice: string;
      mediaStorageDeleteWarn: string;
      mediaGalleryFullHint: string;
    };
    touristArea: {
      namePlaceholder: string;
      photoPresentShort: string;
      photoMissingShort: string;
      sosSentTitle: string;
      sosSentToPrefix: string;
      sosTeamSuffix: string;
      sosResponsePrefix: string;
      sosStatusOpen: string;
      sosStatusAcknowledged: string;
      sosStatusResolved: string;
      careRequestTag: string;
      emailLabel: string;
      airportSuffix: string;
      langPt: string;
      langEn: string;
      langFr: string;
    };
    adminPanel: {
      refreshBtn: string;
      totalTouristVisitsSuffix: string;
      ownerNamePlaceholder: string;
      emailPlaceholder: string;
      sosFeedTitle: string;
      sosOpenSuffix: string;
      sosEmpty: string;
      sosTargetPrefix: string;
      sosNotePrefix: string;
      sosNotePlaceholder: string;
      sosAcknowledgedNoteDefault: string;
      sosAcknowledgedToast: string;
      sosAckBtn: string;
      sosResolvedNoteDefault: string;
      sosResolvedToast: string;
      sosResolveBtn: string;
      careRequestBadge: string;
      contactPhoneLabel: string;
      teamNamePlaceholder: string;
      inviteEmailPlaceholder: string;
      levelWord: string;
      lastLoginPrefix: string;
      levelUpdatedToast: string;
      inviteRevokedToast: string;
      blockedToast: string;
      unblockedToast: string;
      entityNamePlaceholder: string;
      addressPlaceholder: string;
      noGpsCheckboxLabel: string;
      capturingGpsBtn: string;
      markDoorHereBtn: string;
      newEntityLabel: string;
      selectedPinPrefix: string;
      geocodingBtn: string;
      convertAddressBtn: string;
      resultPrefix: string;
      gpsPendingMapNotice: string;
      gpsConfirmedBadge: string;
      gpsAwaitingConfirmBadge: string;
      badgeAssignedToast: string;
      badgeRemovedToast: string;
      entityReactivatedToast: string;
      entityDeactivatedToast: string;
      proposalDecidedApprovedToast: string;
      proposalDecidedRejectedToast: string;
      stageSavedToast: string;
      gpsConfirmedToast: string;
      moderationLoggedToast: string;
      noteSavedToast: string;
      moderationClosedToast: string;
      confirmGpsBtn: string;
      methodPresencialShort: string;
      methodPainelShort: string;
      methodEnderecoShort: string;
      gpsCapturedToastPrefix: string;
      addressConvertedToastPrefix: string;
      sosEmptyDetail: string;
      gpsConfirmedShort: string;
      gpsToConfirmShort: string;
      confirmEntityPinMethodBBtn: string;
      markHereMethodABtn: string;
      onsiteGpsSavedToast: string;
      selectEntityPlaceholder: string;
      reporterPlaceholder: string;
      moderationResolvedToast: string;
      moderationDismissedToast: string;
      entityLoginSectionTitle: string;
      entityLoginEmailLabel: string;
      entityEmailPlaceholder: string;
      initialPasswordLabel: string;
      generatePasswordBtn: string;
      otherProvincesLabel: string;
      handoffTitle: string;
      handoffDesc: string;
      handoffLoginUrlLabel: string;
      handoffEmailLabel: string;
      handoffPasswordLabel: string;
      handoffCopyAllBtn: string;
      handoffCopiedBadge: string;
      entityAccountLinkedLabel: string;
      mustChangePwdNote: string;
      creatingEntityBtn: string;
      editEntityBtn: string;
      deleteEntityBtn: string;
      editEntityModalTitle: string;
      editEntityModalSubtitle: string;
      editEntityPreserveNote: string;
      saveEntityChangesBtn: string;
      savingEntityChangesBtn: string;
      entityUpdatedToast: string;
      deleteEntityModalTitle: string;
      deleteEntityWarningBody: string;
      deleteEntityPermanentBadge: string;
      confirmDeleteEntityBtn: string;
      deletingEntityBtn: string;
      entityDeletedToast: string;
      descriptionsSectionLabel: string;
      descPtLabel: string;
      descEnLabel: string;
      descFrLabel: string;
      openingHoursLabel: string;
      gpsConfigLabel: string;
      verificationStageLabel: string;
      verificationNoteLabel: string;
      selectAllVisibleLabel: string;
      selectedCountSuffix: string;
      clearSelectionBtn: string;
      bulkApproveBtn: string;
      bulkSuspendBtn: string;
      bulkGrantBadgeBtn: string;
      bulkModalApproveTitle: string;
      bulkModalSuspendTitle: string;
      bulkModalBadgeTitle: string;
      bulkModalConfirmDesc: string;
      bulkBadgeAttestationLabel: string;
      bulkBadgeIneligibleWarning: string;
      bulkExecuteBtn: string;
      bulkExecutingBtn: string;
      bulkResultSuccessPrefix: string;
      bulkResultFailedPrefix: string;
      emailStatusPending: string;
      emailStatusSent: string;
      emailStatusFailed: string;
      resendInviteEmailBtn: string;
      resendingEmailBtn: string;
      inviteSavedEmailSentToast: string;
      inviteSavedEmailFailedWarning: string;
      emailResentToast: string;
      smtpNotConfiguredWarning: string;
      twoFactorActiveBadge: string;
      twoFactorPendingBadge: string;
      lockTwoFactorBtn: string;
      resetTwoFactorBtn: string;
      twoFactorResetToast: string;
      twoFactorLockedToast: string;
      twoFactorSetupBadge: string;
      twoFactorSetupTitle: string;
      twoFactorSetupDesc: string;
      twoFactorStep1Title: string;
      twoFactorStep1Desc: string;
      twoFactorStep2Title: string;
      twoFactorStep2Desc: string;
      twoFactorManualKeyLabel: string;
      twoFactorCopyKeyBtn: string;
      twoFactorVerifyBadge: string;
      twoFactorVerifyTitle: string;
      twoFactorVerifyDesc: string;
      twoFactorCodeLabel: string;
      twoFactorCodePlaceholder: string;
      twoFactorActivateBtn: string;
      twoFactorVerifyBtn: string;
      twoFactorVerifyingBtn: string;
      twoFactorLoadingMsg: string;
      twoFactorRetryQrBtn: string;
      cmdTriggerBtn: string;
      cmdTitle: string;
      cmdPlaceholder: string;
      cmdNoResults: string;
      cmdGroupTabs: string;
      cmdGroupEntities: string;
      cmdGroupTourists: string;
      cmdGroupReports: string;
      cmdKeyboardHint: string;
      cmdTouristPrivacyNote: string;
      cmdTeamShortcut: string;
      cmdPartnersShortcut: string;
      touristQuickViewTitle: string;
      touristVisitsLabel: string;
      touristCountryLabel: string;
      touristLanguageLabel: string;
      touristCreatedLabel: string;
      touristGpsSharingLabel: string;
      trustScoreLabel: string;
      trustScoreSortDefault: string;
      trustScoreSortAsc: string;
      trustScoreSortDesc: string;
      trustBandExcellent: string;
      trustBandGood: string;
      trustBandAttention: string;
      trustBandPriority: string;
      trustNoDataBadge: string;
      trustRedistributedNote: string;
      trustModalTitle: string;
      trustFormulaSummary: string;
      trustPillarCompleteness: string;
      trustPillarResponse: string;
      trustPillarReviews: string;
      trustCheckCover: string;
      trustCheckVideo: string;
      trustCheckDesc: string;
      trustCheckPrice: string;
      trustCheckCatalog: string;
      trustCheckGps: string;
      trustPenaltyHeading: string;
      trustOpenReportsLabel: string;
      trustConfirmedReportsLabel: string;
      trustDismissedReportsLabel: string;
      trustConfidenceLabel: string;
      trustResponseAvgPrefix: string;
      trustBaseScoreLabel: string;
      trustPenaltyAppliedLabel: string;
      trustFinalScoreLabel: string;
      trustPillarsRatioPrefix: string;
      chartTitle: string;
      chartSubtitle: string;
      chartPeriodWeek: string;
      chartPeriodMonth: string;
      chartSeriesEntities: string;
      chartSeriesTourists: string;
      chartSeriesVerifications: string;
      chartEmptyPeriod: string;
      chartSourceAuditNote: string;
      chartSourceEntityNote: string;
      twoFactorLevelNote: string;
    };
    partnersAdmin: {
      sectionTitle: string;
      sectionSubtitle: string;
      nhimyOnlyNotice: string;
      groupsManagerTitle: string;
      restoreSuggestedGroupsBtn: string;
      addGroupTitle: string;
      groupNamePtLabel: string;
      groupNameEnLabel: string;
      groupNameFrLabel: string;
      groupNamePtPlaceholder: string;
      createGroupBtn: string;
      renameGroupBtn: string;
      saveGroupBtn: string;
      deleteGroupBtn: string;
      groupCreatedToast: string;
      groupRenamedToast: string;
      groupDeletedToast: string;
      defaultsRestoredToast: string;
      deleteGroupWarnTitle: string;
      deleteGroupWarnBodyPrefix: string;
      deleteGroupWarnBodySuffix: string;
      deleteGroupEmptyConfirm: string;
      movePartnersToLabel: string;
      moveAndDeleteBtn: string;
      deleteAllInGroupBtn: string;
      addPartnerTitle: string;
      editPartnerTitle: string;
      partnerNameLabel: string;
      partnerNamePlaceholder: string;
      partnerGroupLabel: string;
      partnerLogoLabel: string;
      partnerLogoUploadBtn: string;
      partnerLogoUploading: string;
      partnerLogoUrlPlaceholder: string;
      partnerLogoRuleHint: string;
      partnerWebsiteLabel: string;
      partnerWebsitePlaceholder: string;
      partnerDescPtLabel: string;
      partnerDescEnLabel: string;
      partnerDescFrLabel: string;
      partnerDescPlaceholder: string;
      partnerActiveCheckbox: string;
      createPartnerBtn: string;
      savePartnerBtn: string;
      cancelEditPartnerBtn: string;
      partnerCreatedToast: string;
      partnerUpdatedToast: string;
      partnerDeletedToast: string;
      partnerActivatedToast: string;
      partnerPausedToast: string;
      partnerReorderedToast: string;
      activeStatusBadge: string;
      pausedStatusBadge: string;
      pauseBtn: string;
      activateBtn: string;
      moveUpTitle: string;
      moveDownTitle: string;
      dragHint: string;
      noPartnersInGroup: string;
      confirmDeletePartnerPrompt: string;
      publicVisibleTag: string;
      publicHiddenTag: string;
    };
    chat: {
      removeAttachmentAria: string;
    };
    payments: {
      sectionTitle: string;
      sectionSubtitle: string;
      directSettlementRule: string;
      zeroBankCollectionBadge: string;
      methodLabel: string;
      chooseMethodPrompt: string;
      entityConfiguredOnlyHint: string;
      noMethodsConfigured: string;
      instructionsLabel: string;
      instructionsSecurityHint: string;
      cardWarningBlocked: string;
      sendProofViaChatBtn: string;
      paymentChosenLabel: string;
      selectedMethodConfirmNote: string;
      activeMethodsCountSuffix: string;
      labelMulticaixa: string;
      labelTpa: string;
      labelVisa: string;
      labelMastercard: string;
      labelTransfer: string;
      labelLocal: string;
    };
    booking: {
      serviceLabel: string;
      checkInLabel: string;
      checkOutLabel: string;
      estimatedTotalLabel: string;
      submitRequestBtn: string;
      submittingBtn: string;
      demoNoticeTitle: string;
      demoNoticeDesc: string;
      loginTouristRequired: string;
      openTouristAreaBtn: string;
      successTitle: string;
      successDesc: string;
      sendProofChatBtn: string;
      viewBookingsBtn: string;
      cancelBookingBtn: string;
      markCompletedBtn: string;
      statusCompleted: string;
      completedUnlockedReviewNote: string;
      completedVisitCountedNotice: string;
      completedWithoutTouristSyncNotice: string;
      bookingOfflineError: string;
      bookingTimeoutError: string;
      bookingGenericError: string;
    };
    reviews: {
      sectionTitle: string;
      realDataOnlyNote: string;
      criteriaCleanliness: string;
      criteriaService: string;
      criteriaLocation: string;
      criteriaValue: string;
      overallScoreLabel: string;
      reviewsCountLabel: string;
      verifiedCompletedBookingPill: string;
      noReviewsYetTitle: string;
      noReviewsYetDesc: string;
      onlyCompletedCanReviewNote: string;
      writeReviewTitle: string;
      alreadyReviewedBadge: string;
      entityReplyBadge: string;
      submitCriteriaBtn: string;
      commentPlaceholder: string;
      eligibleBookingSelectLabel: string;
    };
  };
}

export const extendedTranslations: Record<Language, ExtendedTranslationBundle> = {
  pt: {
    common: {
      close: 'Fechar',
      refresh: 'Atualizar',
      loading: 'A carregar...',
      online: 'Online',
      offline: 'Offline',
      weakNetwork: 'Rede Fraca',
      angolaOfficial: 'Angola Oficial',
      verifiedBadge: 'Selo Verificado',
      translatingShort: 'A traduzir...',
      yes: 'Sim',
      no: 'Não',
      save: 'Guardar',
      cancel: 'Cancelar',
      remove: 'Remover',
      edit: 'Editar',
      add: 'Adicionar',
      back: 'Voltar',
      error: 'Erro',
      or: 'ou',
      defaultEntityName: 'Entidade NHIMY',
      defaultTouristName: 'Turista NHIMY',
      defaultOwnerName: 'Proprietário NHIMY',
      noneYet: 'Nenhum',
      noPhotoShort: 'Sem foto',
      photoShort: 'Foto',
    },
    bookingModal: {
      titleRestaurant: 'Consulta de Menu & Mesa',
      titleBooking: 'Solicitação de Reserva',
      certifiedOperator: 'Operador Turístico Certificado',
      directNegotiationTitle: 'Negociação Direta:',
      directNegotiationDesc:
        'A solicitação é enviada diretamente ao operador sem taxas ocultas ou intermediação bancária.',
      phaseNote:
        'O motor transacional de reservas, seleção de datas e emissão de comprovativos estará operacional na fase dedicada de Reservas.',
      understoodBtn: 'Entendido',
    },
    gps: {
      mapsQuotaBanner:
        'Aviso de Quota Google Maps (Demo): Limite diário atingido. O mapa vetorial offline NHIMY entrou em ação automaticamente com todas as rotas e coordenadas.',
      mapsQuotaHowToFix: 'Como resolver quota →',
      permissionPromptTitle: 'Ativar a tua localização (opcional)',
      onlineBadge: 'Online',
      weakModeBadge: 'Modo Rede Fraca',
      offlineBadge: 'Offline',
      activeCoordsPrefix: 'Coordenadas ativas:',
      permissionHint:
        'Se responderes "Sim", mostramos a tua bolinha azul ("Tu estás aqui") para distâncias e rotas. Se preferires "Não", escolhe a província ou escreve a zona manualmente — tudo funciona igual.',
      locatingBtn: 'A localizar...',
      yesUseGpsBtn: 'Sim, usar meu GPS',
      turnOffGpsBtn: 'Desligar GPS',
      noChooseZoneBtn: 'Não, escolher zona',
      weakModeBtnTitle: 'Ativar modo leve para zonas de rede fraca',
      weakModeActiveLabel: 'Rede Fraca: ON',
      lightModeLabel: 'Modo Leve',
      provinceFieldLabel: 'Província',
      zoneFieldLabel: 'Zona / Bairro / Ponto de referência',
      zonePlaceholder: 'Ex: Praia Morena, Baía Azul, Marginal...',
      confirmManualZoneBtn: 'Confirmar Zona Manual',
      youAreHere: 'Tu estás aqui',
      youAreHereGpsPrefix: 'Tu estás aqui (GPS ±',
      bearingLabel: 'Rumo',
      linearDistanceLabel: 'Distância linear:',
      estimateLabel: 'Estimativa:',
      clickVectorMapHint: 'Clique no mapa vetorial offline para reposicionar o pino',
      centerLabel: 'Centro:',
      cachedPinsLabel: 'pino(s) em cache',
      offlineVectorTitle: 'Modo Sem Internet — Mapa Vetorial Offline',
      quotaVectorTitle: 'Quota Maps Atingida — Mapa Vetorial Offline',
      lowBandwidthVectorTitle: 'Modo Poupança de Dados (Rede Fraca)',
      defaultVectorTitle: 'Mapa Vetorial Offline NHIMY',
      dragPinToDoor: 'Arrastar pino para a porta',
      gpsRouteDirectionsPrefix: 'GPS - Como Chegar:',
      mapsRoutesTitle: 'Mapa GPS & Rotas em Angola',
      verifiedCoordsBadge: 'Coordenadas verificadas',
      liveLocationActive: 'Localização em tempo real ativa',
      pendingLocationBadge: 'Pendente de localização',
      pendingLocationEntityNotice:
        'Esta entidade ainda não tem coordenadas GPS válidas na porta. Não pode gerar rota exata nem aparecer no mapa público até ser marcada.',
      byCar: 'De Carro',
      onFoot: 'A Pé',
      googleMapsRouteLabel: 'Rota Google Maps',
      offlineHaversineLabel: 'Cálculo Offline / Haversine',
      enableGpsHint: 'Ativa o teu GPS ou escolhe uma zona abaixo para calcular distância e rota real.',
      stepByStepTitle: 'Direções principais passo a passo',
      exactCoordsTitle: 'Coordenadas Exatas',
      saveOfflinePackBtn: 'Guardar mapa offline desta província',
      openInGoogleMapsBtn: 'Abrir Rota no Google Maps',
      manualZoneLabel: 'Zona Manual',
      fromLabel: 'A partir de:',
      enableGpsOrZoneBelow: 'ativa o GPS ou escolhe a zona abaixo',
      optionalWorksOfflineHint:
        'Sem obrigatoriedade — funciona também com escolha manual ou sem rede.',
      pinVerifiedLabel: 'NHIMY Verificado',
    },
    offlinePacks: {
      title: 'Mapas Offline por Província',
      savedCountSuffix: 'pacote(s) guardado(s) no dispositivo',
      desc: 'Descarrega o mapa vetorial e os pinos verificados de cada província enquanto tens internet. O GPS do telemóvel continua a mostrar a tua posição mesmo sem ligação.',
      localsSuffix: 'locais',
      capitalLabel: 'Capital:',
      updateBtn: 'Atualizar pacote offline',
      removeBtn: 'Remover pacote',
      savingBtn: 'A guardar...',
      downloadBtn: 'Descarregar',
      downloadedBadge: 'Guardado offline',
      savedPackFeedback: 'Pacote offline guardado:',
      searchPlaceholder: 'Pesquisar província ou capital (ex: Huíla, Cazombo)...',
      clearSearchBtn: 'Limpar filtro',
      showingProvincesSuffix: 'províncias',
      noProvincesFound: 'Nenhuma província encontrada para essa pesquisa.',
      networkErrorOffline:
        'Sem ligação à internet. Liga os dados ou Wi-Fi para descarregar ou atualizar este pacote.',
      networkErrorTimeout:
        'A ligação está fraca ou instável e o descarregamento expirou. Tenta novamente.',
      storageQuotaError:
        'Armazenamento offline cheio no dispositivo. Remove um pacote antigo e tenta de novo.',
      genericPackError:
        'Não foi possível guardar ou remover este pacote offline. Verifica a ligação.',
      retryBtn: 'Tentar novamente',
    },
    pwa: {
      installedBadge: 'App NHIMY instalada para uso offline',
      installTitle: 'Instalar NHIMY Turismo no telemóvel',
      installBtn: 'Instalar App',
      installMobileTitle: 'Instalar NHIMY no Telemóvel (Acesso Offline)',
      iosTitle: 'Instalar no iPhone / iPad',
      iosDesc: 'Para usar mapas e pacotes de províncias sem internet no Safari:',
      iosStep1: '1. Toque no botão Partilhar na barra inferior.',
      iosStep2: '2. Escolha Adicionar ao Ecrã Principal.',
      understoodBtn: 'Entendido',
    },
    categoryModule: {
      defaultDuration: '4 horas',
      hotelOptBreakfast: 'Pequeno-almoço incluído',
      hotelOptPool: 'Piscina',
      hotelOptTransfer: 'Transporte / Transfer',
      hotelOptGuide: 'Guia próprio do hotel',
      houseModeLabel: 'Modo de Aluguer',
      houseModeFull: 'Casa Completa',
      houseModeRooms: 'Quartos Individuais',
      houseModeBoth: 'Casa Completa ou Quartos',
      houseAmenitiesLabel: 'Comodidades (separadas por vírgula)',
      houseAmenitiesPlaceholder: 'Wi-Fi, Ar Condicionado, Piscina, Gerador',
      houseSmokingLabel: 'Permitido Fumar',
      housePetsLabel: 'Aceita Animais',
      guideAgeLabel: 'Idade',
      guideLanguagesLabel: 'Idiomas (separados por vírgula)',
      guideLanguagesPlaceholder: 'Português, Inglês, Francês',
      guideZonesLabel: 'Zonas de Cobertura (separadas por vírgula)',
      guideZonesPlaceholder: 'Ilha do Mussulo, Kissama, Miradouro da Lua',
      restaurantDishNameLabel: 'Nome do Prato do Dia',
      restaurantDishNamePlaceholder: 'Ex: Mufete de Peixe Galo com Banana Pão',
      restaurantHoursLabel: 'Disponível até às / Horário de Funcionamento',
      restaurantPublishDishBtn: 'Publicar Prato do Dia',
      gpsCurrentBtn: 'GPS atual',
      geocodeBtn: 'Geocodificar',
      gpsStartInputPlaceholder: 'Local partida',
      gpsEndInputPlaceholder: 'Destino',
      excursionGpsBadge: 'Ponto GPS da Excursão',
      entityPinShortLabel: 'Ponto da Entidade',
      excursionPinShortLabel: 'Ponto da excursão',
      emptyCatalogNotice: 'Nenhum item registado ainda neste módulo. Clica em "Adicionar Novo Registo".',
      videoBadge: 'Vídeo',
      editItemBtn: 'Editar',
      editingBannerTitle: 'A editar registo existente:',
      saveItemEditBtn: 'Guardar Alterações do Registo',
      cancelEditBtn: 'Cancelar Edição',
    },
    errors: {
      generic: 'Não foi possível concluir a operação. Tenta novamente.',
      authInvalidCredential: 'E-mail ou password incorretos.',
      authTooManyRequests: 'Demasiadas tentativas. Aguarda alguns minutos antes de tentar novamente.',
      authEmailInUse: 'Este e-mail já está registado noutra conta.',
      authWeakPassword: 'A password deve ter pelo menos 6 caracteres.',
      authInvalidEmail: 'Formato de e-mail inválido.',
      authNetworkFailed: 'Erro de ligação à internet. Verifica a tua rede.',
      authPopupClosed: 'Janela de autenticação Google fechada antes de concluir.',
      authWrongCurrentPassword: 'A password atual está incorreta.',
      authNoEmailUser: 'Esta conta não utiliza login com password local.',
      emailNotVerifiedYet: 'O e-mail ainda consta como não verificado.',
      invalidImageFile: 'JPG, PNG ou WebP inválido ou demasiado pesado.',
      invalidAttachmentFile: 'Apenas JPG, PNG, WebP ou PDF são permitidos.',
      pdfTooLarge: 'O PDF excede o limite de 260 KB para envio direto.',
      imageTooLarge: 'A imagem é demasiado grande mesmo após compressão.',
      fileReadFailed: 'Falha ao ler o ficheiro selecionado.',
      gpsUnsupported: 'Este dispositivo não suporta geolocalização GPS.',
      gpsDenied: 'Permissão de localização recusada. Pode escolher a província ou zona manualmente.',
      gpsUnavailable: 'Sinal GPS indisponível no momento. Use a seleção manual de zona.',
      gpsEntityFetchFail: 'Não foi possível obter o GPS atual do dispositivo.',
      geocodeEmptyAddress: 'Introduza uma morada, município ou ponto de referência.',
      geocodeQuotaExceeded: 'Quota de geocodificação atingida. Pode usar o pino manual no mapa.',
      geocodeFailed: 'Não foi possível converter este endereço em coordenadas.',
      coordsOutsideAngola: 'Coordenadas fora da cobertura válida de Angola.',
      missingDoorPhoto:
        'Fotografia real da porta obrigatória antes da publicação pública. Adicione a foto (URL ou upload) para concluir a publicação.',
      gpsAdminConfirmationRequired:
        'As coordenadas GPS foram guardadas como aguardando confirmação do Admin. A publicação pública só ocorre após confirmação do Admin.',
      rejectionReasonRequired:
        'Indica um motivo claro para a rejeição (mínimo 3 caracteres). Esse motivo será registado em auditoria e apresentado à entidade.',
      invalidAngolaNif:
        'NIF angolano inválido. Usa 10 dígitos para empresa (ex: 5417123456) ou 14 caracteres do BI para pessoa singular (ex: 001234567LA042).',
      alvaraExpiredBadgeBlocked:
        'Não é possível manter ou ativar o selo com o Alvará/SIGTUR expirado. Atualiza a validade ou marca dispensa justificada.',
      alvaraExemptionReasonRequired:
        'Para marcar o alvará como "Não aplicável", indica uma justificação clara (mínimo 3 caracteres) para registo em auditoria.',
      complianceDocInvalidType: 'Formato de documento inválido. Usa PDF, JPG, PNG ou WebP.',
      complianceDocTooLarge: 'O documento do alvará excede o limite de 10 MB.',
      complianceDocUnauthorized:
        'Sem permissão para aceder a este documento restrito. Apenas o proprietário da entidade ou Admin autorizado (Nível 1/2 com claims) pode abrir.',
      complianceDocReadFailed: 'Não foi possível carregar o documento restrito do alvará.',
      nationalityRequired: 'Seleciona a tua nacionalidade na lista controlada.',
      nationalityOtherRequired: 'Indica o país da tua nacionalidade (mínimo 2 caracteres).',
      reviewExistenceRequired: 'Indica se o local existia efetivamente (Sim ou Não).',
      reviewNightsRequired: 'Indica quantas noites permaneceste.',
      offlineIndexedDbUnavailable: 'IndexedDB indisponível neste navegador.',
      offlineOpenError: 'Erro ao abrir armazenamento offline.',
      offlineReadError: 'Erro ao ler pacotes offline.',
      offlineInvalidProvince: 'Província inválida para pacote offline.',
      offlineSaveError: 'Falha ao guardar mapa offline no dispositivo.',
      offlineDeleteError: 'Falha ao remover pacote offline.',
      adminLevel1Or2Required: 'Ação exclusiva de Nível 1 ou Nível 2.',
      adminLevel1Only: 'Ação exclusiva do Proprietário (Nível 1).',
      adminPasswordChangeFail: 'Não foi possível alterar a password. Verifica a password atual.',
      adminInviteMissingFields: 'Preenche o e-mail e o nome do membro.',
      chatEmptyMessage: 'Escreve uma mensagem ou anexa um ficheiro antes de enviar.',
      chatIncompleteProfile: 'Completa nome, foto, país e idioma antes de abrir o chat.',
      sosEmptyNoteAndPositionFail: 'Sem posição nem nota para copiar.',
      bookingPaymentRequired: 'Seleciona um dos métodos aceites por esta entidade.',
      bookingCardNumbersBlocked:
        'Segurança NHIMY: Nunca introduza números de cartão, CVV ou dados bancários nas instruções.',
      reviewIncompleteComment: 'Escreve um comentário com pelo menos 3 caracteres.',
      reviewAlreadySubmitted: 'Já enviaste uma avaliação para esta reserva concluída.',
      adminCreateEntityEmailRequired: 'Define um e-mail válido para a conta de login da entidade.',
      adminCreateEntityPasswordWeak: 'A password inicial da entidade deve ter pelo menos 6 caracteres.',
      adminEntityAuthEmailInUse: 'Este e-mail já existe no Firebase Auth. Usa outro e-mail para vincular esta entidade.',
      partnerGroupNameRequired: 'Indica o nome do grupo em Português.',
      partnerNameRequired: 'Indica o nome do parceiro.',
      partnerLogoRequired: 'O logótipo/foto do parceiro é obrigatório.',
      partnerDescRequired: 'Indica a descrição ou tipo de cooperação.',
      partnerWebsiteInvalid: 'Link do site inválido. Usa o formato https://...',
      partnerGroupHasPartners: 'Este grupo tem parceiros associados. Escolhe como proceder antes de remover.',
      targetPartnerGroupRequired: 'Seleciona um grupo de destino válido.',
      receiptUrlInvalid: 'URL do comprovativo inválido. Usa o formato https://... ou deixa em branco.',
      entityPaymentMethodMinOne: 'Seleciona pelo menos 1 método de pagamento aceite antes de guardar.',
      entityNameRequired: 'O nome da entidade é obrigatório.',
      bulkEmptySelection: 'Seleciona pelo menos uma entidade antes de executar a ação em massa.',
      bulkBadgeConfirmRequired: 'Confirma a verificação real / contrato válido antes de atribuir selo em massa.',
      twoFactorInvalidCode: 'Código 2FA inválido ou expirado. Introduz os 6 dígitos atuais da tua app autenticadora.',
      twoFactorCodeAlreadyUsed: 'Este código de 6 dígitos já foi utilizado. Aguarda o próximo ciclo de 30 segundos.',
      twoFactorSetupRequired: 'Configuração 2FA obrigatória incompleta para esta conta administrativa.',
      smtpNotConfigured: 'Credenciais de e-mail (SMTP_HOST, SMTP_USER, SMTP_PASS) não configuradas no ambiente do servidor.',
      inviteEmailSendFailed: 'Não foi possível enviar o e-mail de convite através do servidor SMTP.',
      mediaUploadEmptyFile: 'O ficheiro selecionado está vazio.',
      mediaUploadInvalidImageType: 'Formato de imagem inválido. Usa JPG, PNG ou WebP.',
      mediaUploadInvalidVideoType: 'Formato de vídeo inválido. Usa MP4, WebM ou MOV.',
      mediaUploadImageTooLarge: 'A imagem excede o limite máximo de 8 MB.',
      mediaUploadVideoTooLarge: 'O vídeo excede o limite máximo de 50 MB.',
      mediaUploadOffline: 'Sem ligação à internet. Liga-te para carregar fotos ou vídeos.',
      mediaUploadCancelled: 'Envio cancelado.',
      mediaUploadTimeout: 'O envio expirou devido a ligação lenta ou instável. Tenta novamente.',
      mediaUploadQuotaExceeded: 'Quota de armazenamento excedida. Contacta o suporte NHIMY.',
      mediaUploadUnauthorized: 'Sem permissão para carregar ficheiros nesta entidade. Confirma o teu login e e-mail verificado.',
      mediaUploadBucketUnavailable: 'O Firebase Storage ainda não está ativo neste projeto. Verifica a configuração do bucket.',
      mediaUploadFailed: 'Não foi possível concluir o envio do ficheiro. Tenta novamente.',
    },
    unifiedLogin: {
      badge: 'NHIMY TURISMO · PORTA ÚNICA',
      title: 'Entrar na Plataforma NHIMY',
      subtitle: 'Usa o teu e-mail e password. O sistema reconhece automaticamente a tua área.',
      emailLabel: 'E-mail',
      passwordLabel: 'Password',
      signInBtn: 'Entrar',
      signingInBtn: 'A verificar acesso...',
      forgotLink: 'Esqueci a password',
      forgotTitle: 'Recuperar Password por E-mail',
      forgotDesc: 'Introduz o teu e-mail registado. Enviamos um link seguro para redefinires a tua password.',
      sendResetBtn: 'Enviar Link de Recuperação',
      backToLoginBtn: 'Voltar ao Login',
      registerTouristLink: 'Novo por aqui? Criar conta de viajante',
      registerTouristTitle: 'Criar Conta de Viajante',
      registerTouristNote: 'Conta para gerir reservas, favoritos, mapa offline e avaliações. Operadores turísticos recebem acesso através da equipa NHIMY.',
      fullNameLabel: 'Nome Completo',
      createTouristAccountBtn: 'Criar Conta e Verificar E-mail',
      googleBtn: 'Continuar com Google',
      orDivider: 'ou',
      verifyEmailTitle: 'Confirma o teu e-mail para continuar',
      verifyEmailDesc: 'Enviámos uma mensagem de confirmação para o teu endereço de e-mail. Abre o link recebido e confirma abaixo.',
      resendVerifyBtn: 'Reenviar E-mail de Verificação',
      refreshVerifyBtn: 'Já confirmei o meu e-mail',
      verifySentMsg: 'E-mail de verificação enviado com sucesso.',
      resetSentMsg: 'Link seguro de recuperação enviado. Verifica a tua caixa de entrada e spam.',
      detectingRoleMsg: 'A encaminhar para a tua área...',
    },
    ext: {
      hero: {
        tagBeachCoast: 'Praia & Costa Atlântica',
        tagNatureWaterfalls: 'Natureza & Quedas d’Água',
        tagMountainsViewpoints: 'Montanhas & Miradouros',
        tagDesertCoast: 'Deserto Milenar & Costa',
        tagWorldHeritage: 'Património Mundial UNESCO',
        pillMussulo: 'Mussulo',
        pillKalandula: 'Kalandula',
        pillSerraLeba: 'Serra da Leba',
        pillTundavala: 'Fenda da Tundavala',
        pillDesertoNamibe: 'Deserto do Namibe',
        pillBaiaAzul: 'Baía Azul',
        pillMbanzaKongo: 'Mbanza Kongo',
      },
      search: {
        verifiedSuffix: 'verificados',
        activeSuffix: 'ativas',
        statProvinces: '21 Províncias',
        statCategories: '6 Categorias',
        statVerifiedSeal: 'Selo Auditado',
      },
      categories: {
        exploreCta: 'Explorar',
      },
      provinces: {
        allRegionsFilter: 'Todas',
        regionNorth: 'Norte',
        regionCenter: 'Centro',
        regionSouth: 'Sul',
        regionEast: 'Leste',
        legalDivisionNote:
          '* Divisão político-administrativa atualizada com as 21 províncias oficiais de Angola.',
        aboutProvinceTitle: 'Sobre a Província',
        highlightsTitle: 'Pontos de Destaque',
        verifiedOperatorsLabel: 'Operadores com Selo:',
        verifiedCountSuffix: 'verificados',
        exploreInSearchBtn: 'Explorar na Pesquisa',
        exploreProvinceBtn: 'Explorar',
        changeProvinceLabel: 'Mudar Província:',
        provinceOfPrefix: 'Província de',
        regionPrefix: 'Região',
        hideDemoCards: 'Ocultar Cartões de Demonstração',
        viewDemoCardsFormat: 'Ver Formato dos 6 Cartões',
        operatorsInPrefix: 'Operadores em',
        noneYetTitle: 'Nenhum operador com selo registado ainda em',
        noneYetDesc:
          'A equipa do NHIMY TURISMO está a realizar auditorias presenciais de portas e licenças nesta província. Nunca inventamos entidades nem avaliações fictícias.',
        previewCardsCta: 'Pré-visualizar como os cartões aparecem quando auditados',
        regionalCoverageBadge: 'Cobertura Regional',
        strictGpsBadge: 'Geolocalização Estrita',
        inPrefix: 'em',
        gpsStrictNote:
          'Apenas entidades com coordenadas verificadas em Angola aparecem neste mapa. Sem localização exata na porta, o estabelecimento fica pendente e oculto.',
        calcRouteToPrefix: 'Calcular Rota até',
        transparencyReviewsBadge: 'Transparência Inegociável: Sem avaliações falsas ou inventadas',
        gpsDoorAudited: 'GPS de Porta Auditado',
        gpsLocationPending: 'Pendente de localização',
        rateNightLabel: 'Tarifa / Noite:',
        priceDayLabel: 'Preço por Dia:',
        peopleSuffix: 'pessoas',
        guideDailyRateLabel: 'Diária do Guia:',
        actionAsk: 'Pedir',
        actionMenu: 'Menu',
        actionBook: 'Reservar',
        experienceValueLabel: 'Valor da Experiência:',
        openingHoursLabel: 'Horário:',
      },
      verified: {
        hidePreview: 'Ocultar prévia',
        nonNegotiableRuleTitle: 'Regra Inegociável: Sem dados fictícios',
        clickToPreviewCards: 'Clique para ver modelo de cartão verificado',
        demoWarningText:
          'Aviso de Demonstração: Os cartões abaixo ilustram o padrão visual oficial do Selo NHIMY VERIFICADO (coordenadas, foto real da porta e referências). Não representam registos ativos na base de dados.',
        backToRealEmptyState: 'Voltar ao estado real (vazio)',
        unitPerNight: 'por noite',
        unitPerPerson: 'por pessoa',
      },
      testimonials: {
        pillConfirmedBookings: 'Apenas reservas concluídas',
        pillBankReceiptVerified: 'Comprovativo enviado pelo chat',
        pillZeroManipulated: 'Zero avaliações fictícias',
      },
      sponsors: {
        partner1Name: 'Ministério da Cultura e Turismo',
        partner1Note: 'Apoio Institucional',
        partner2Name: 'TAAG Linhas Aéreas de Angola',
        partner2Note: 'Conectividade Aérea',
        partner3Name: 'Associação de Hotéis de Angola',
        partner3Note: 'Setor Hoteleiro',
        partner4Name: 'Guias e Operadores Nacionais',
        partner4Note: 'Capacitação Local',
        emptyTitle: 'Rede de Parceiros Oficiais em Atualização',
        emptyDesc:
          'Os parceiros oficiais ativos e com logótipo aprovado pela equipa NHIMY são apresentados aqui organizados por grupo.',
        visitSiteBtn: 'Visitar site',
        partnersCountSuffix: 'parceiros',
        groupBadgePrefix: 'Parceiros',
      },
      footer: {
        platformCol: 'Plataforma',
        operatorsCol: 'Operadores',
        supportSafetyCol: 'Apoio & Segurança',
        badgeCriteriaLink: 'Critérios do Selo Verificado',
        doorGpsAuditLink: 'Auditoria de Coordenadas de Porta',
        institutionalPartnersLink: 'Parcerias Institucionais',
        travelerSupportLink: 'Apoio ao Viajante NHIMY',
        madeWithPrideAngola: 'Feito com orgulho em Angola',
        sosFabAriaLabel: 'Precisas de ajuda? Apoio ao Viajante NHIMY',
        sosFabLabel: 'PRECISAS DE AJUDA? · APOIO NHIMY',
        portalUnifiedSubtitle: 'Portal Unificado do Turismo em Angola',
      },
      modals: {
        guideFluentDesc:
          'Guias fluentes em Português, Inglês, Francês e línguas nacionais para acompanhamento completo do aeroporto ao regresso.',
        guideAll21ProvincesNote: 'Disponíveis para circuitos em todas as 21 províncias de Angola.',
        joinHeadline:
          'No NHIMY TURISMO, nenhuma entidade entra sem verificação física. Segue as 3 etapas institucionais:',
        joinCommercialContactLabel: 'Contacto Comercial:',
      },
      sos: {
        centralTeamLabel: 'Equipa Central NHIMY Admin (Apoio e Coordenação)',
        activeBookingTag: '(Reserva Ativa)',
        centerTag: '(Centro)',
        gpsActiveTag: 'GPS ativo',
        manualZoneTag: 'Zona Manual',
        msgSentWithAccuracy: 'Localização enviada com sucesso ao contacto selecionado e à equipa NHIMY (precisão GPS ±',
        msgSentManual: 'Localização manual enviada ao contacto selecionado e à equipa NHIMY.',
        msgQueuedOfflinePrefix: 'Sem internet neste momento: o pedido SOS com as coordenadas (',
        msgQueuedOfflineSuffix: ') ficou guardado em fila e será enviado assim que a ligação voltar.',
        gpsUpdatedSuccess: 'Posição GPS atualizada.',
        copiedSuccess: 'Resumo SOS com coordenadas copiado para colar por WhatsApp/SMS.',
        copyFallbackMsg: 'Não foi possível copiar automaticamente. Usa o texto mostrado.',
        modalTitle: 'Enviar Localização de Emergência / Apoio',
        modalSubtitle: 'NHIMY Turismo · Partilha direta com Guia/Entidade e Equipa Admin',
        securityTransparencyBanner:
          'Segurança e transparência: A tua posição é enviada diretamente à equipa NHIMY e à entidade/guia selecionado. Números nacionais de emergência só serão publicados após validação oficial contigo.',
        currentPositionLabel: 'Posição Atual a Enviar',
        gettingGpsBtn: 'A obter GPS...',
        updateMyGpsBtn: 'Atualizar meu GPS',
        offlineQueueNotice:
          'Sem rede: o pedido fica guardado neste dispositivo e é enviado mal recupere ligação.',
        targetLabel: 'Guia / Entidade em contacto (além da equipa NHIMY)',
        noteLabel: 'Nota curta da situação (opcional)',
        notePlaceholder: 'Ex: Pneu furado na estrada da Serra da Leba, preciso de contacto rápido...',
        sendingBtn: 'A enviar localização...',
        sendSosBtn: 'Enviar Localização ao Guia e NHIMY',
        copySosBtn: 'Copiar SOS',
        coordEmailLabel: 'E-mail de Coordenação NHIMY',
        supportChatLabel: 'Chat de Apoio NHIMY',
        supportChatChannel: 'Canal direto na plataforma',
        footerSecurityNote: 'Partilha segura com registo no Painel Admin NHIMY.',
        offlineQueuedCountBadge: 'pedido(s) SOS pendente(s) na fila offline',
        syncOfflineQueuedToast: 'pedido(s) SOS pendente(s) reenviados para a equipa NHIMY.',
        lifeRiskBannerTitle: 'AVISO OBRIGATÓRIO — EM CASO DE RISCO DE VIDA',
        lifeRiskBannerBody:
          'Em caso de risco de vida, contacta também imediatamente os serviços de emergência públicos oficiais de Angola. Nota: os números de emergência nacionais só serão apresentados aqui após confirmação das fontes oficiais atuais.',
        nearbyHealthTitle: 'Entidades de Saúde Verificadas Mais Próximas',
        nearbyHealthSubtitle:
          'Clínicas, hospitais e ambulâncias parceiras com localização GPS ativa para apoio direto.',
        noHealthPartnersYet:
          'Ainda não há entidade de Saúde parceira verificada com GPS próximo registada. Usa o envio direto para o guia ou equipa NHIMY abaixo.',
        previewPartnerBadge: 'Prévia',
        verifiedPartnerBadge: 'Parceiro Verificado',
        callClinicBtn: 'Ligar',
        noPhoneConfigured: 'Telefone direto não configurado',
        viewClinicProfileBtn: 'Ver Perfil',
        chatClinicBtn: 'Chat',
        directionsGpsBtn: 'Como Chegar (GPS)',
        requestCareBtn: 'Pedir Cuidados',
        careRequestPanelTitle: 'Pedir Cuidados Médicos ao Local',
        careDirectPayDisclaimer:
          'Serviço pago acordado diretamente entre ti e a entidade de Saúde — a NHIMY nunca processa nem toca em dinheiro.',
        careShareGpsNote:
          'A tua localização em tempo real (GPS ou zona manual) será partilhada diretamente com esta clínica.',
        careTwoWayHint:
          'Após o pedido: a clínica pode deslocar-se até ti pelo teu GPS, ou podes deslocar-te até à clínica com «Como Chegar (GPS)».',
        careAlsoAlertGuideLabel:
          'Continuar a enviar também o alerta ao guia/entidade selecionado e à equipa NHIMY',
        careNoteLabel: 'Descrição breve do que precisas / referência no local (opcional)',
        careNotePlaceholder: 'Ex: Preciso de avaliação médica no alojamento, bloco B...',
        careSubmitBtn: 'Pedir Cuidados & Partilhar GPS',
        careSendingBtn: 'A enviar pedido de cuidados...',
        careSentSuccessPrefix: 'Pedido de cuidados + localização enviados para ',
        careQueuedOfflineMsg:
          'Sem rede neste momento: o pedido de cuidados foi guardado na fila offline e será enviado assim que a ligação voltar.',
        cancelCareSelectionBtn: 'Cancelar',
        careConsentCheckboxLabel:
          'Consinto expressamente partilhar a minha localização em tempo real (GPS ou zona selecionada) com esta entidade de Saúde para este pedido de cuidados.',
        careConsentRequiredError:
          'Por segurança e privacidade, confirma o consentimento acima antes de partilhar a tua localização.',
      },
      entityPage: {
        dynamicFallbackDescription: 'Entidade registada no painel NHIMY TURISMO com dados reais de base de dados.',
        dynamicBasePriceUnit: 'por serviço',
        dynamicMonthLabel: 'Calendário Atual',
        gpsPendingLocationNotice:
          'Esta entidade encontra-se "Pendente de localização" no mapa público porque ainda não possui coordenadas GPS verificadas em Angola.',
        autoTranslatedBanner: 'Conteúdo introduzido pela entidade adaptado ao teu idioma',
      },
      health: {
        subcatHospital: 'Hospital / Clínica',
        subcatPharmacy: 'Farmácia',
        subcatDentist: 'Dentista',
        subcatOptician: 'Ótica',
        subcatAmbulance: 'Transporte Médico / Ambulância',
        subcategoryLabel: 'Subcategoria de Saúde',
        specialtiesLabel: 'Especialidades Disponíveis',
        emergency24hLabel: 'Urgência / Disponibilidade 24h',
        nightDuty24hLabel: 'Plantão Noturno / 24h',
        deliveryAvailableLabel: 'Entrega ao Domicílio',
        opticalServicesLabel: 'Produtos e Serviços Óticos',
        ambulanceVehicleLabel: 'Tipo de Veículo Médico',
        ambulanceEquipmentLabel: 'Equipamento a Bordo',
        coverageZonesLabel: 'Área de Cobertura',
        pricePerCallLabel: 'Preço por Chamada',
        pricePerKmLabel: 'Preço por Km',
        openingHoursLabel: 'Horário de Atendimento',
        available24hBadge: 'Urgência 24h ativa',
        noEmergencyBadge: 'Horário regular',
        nightDutyBadge: 'Plantão Noturno / 24h',
        standardHoursBadge: 'Sem plantão noturno',
        deliveryYesBadge: 'Faz entrega',
        deliveryNoBadge: 'Atendimento presencial',
        dentistCalendarHint: 'Escolhe uma data disponível no calendário ao lado para agendar a tua consulta dentária.',
        scheduleAppointmentBtn: 'Agendar Consulta',
        featuredServicesTitle: 'Serviços e Instalações em Destaque',
        goldenRuleHealthNote: 'Regra de Ouro: Serviços sem foto não aparecem em destaque.',
        noFeaturedServicesYet: 'Nenhum serviço com fotografia publicado em destaque até ao momento.',
        unitPerCall: 'por chamada',
        unitPerService: 'por consulta / serviço',
        allSubcategoriesFilter: 'Todas as subcategorias de Saúde',
        panelHeading: 'Configuração Clínica & Serviços de Saúde',
        panelSubtitle:
          'Gere a subcategoria, horários, especialidades, plantão, entrega ao domicílio ou frota de ambulância visíveis na página pública.',
        saveHealthProfileBtn: 'Guardar Dados de Saúde',
        servicesCatalogHeading: 'Serviços, Consultas e Instalações de Saúde',
        commaSeparatedHint: 'Separa vários itens por vírgula',
        specialtiesPlaceholder: 'Ex: Clínica Geral, Pediatria, Cardiologia, Medicina Dentária',
        opticalServicesPlaceholder: 'Ex: Exame de vista, Óculos graduados, Lentes de contacto',
        ambulanceVehiclePlaceholder: 'Ex: Ambulância Tipo B / UTI Móvel 4x4',
        ambulanceEquipmentPlaceholder: 'Ex: Desfibrilhador, Oxigénio, Maca hidráulica, Monitor cardíaco',
        coverageZonesPlaceholder: 'Ex: Luanda, Talatona, Viana, Benguela',
        dentistPanelCalendarNote:
          'Os horários e vagas para marcação de consultas dentárias utilizam o separador Calendário deste painel.',
        hiddenNoPhotoBadge: 'Sem foto — oculto do destaque público',
        serviceEquipmentLabel: 'Equipamento / Área ou detalhes técnicos (opcional)',
        serviceDurationHint: 'Ex: 30 min / 24h',
      },
      transportFuel: {
        serviceTypeLabel: 'Tipo de Serviço (Transportes)',
        typeTransportExp: 'Transporte / Experiência Turística',
        typeFuelStation: 'Bombas de Combustível / Abastecimento',
        allSubtypesFilter: 'Todos (Transportes & Combustível)',
        fuelTypesLabel: 'Combustíveis Disponíveis',
        fuelGasolina: 'Gasolina',
        fuelGasoleo: 'Gasóleo (Diesel)',
        fuelGpl: 'GPL / Gás Auto',
        fuelEletrico: 'Carregamento Elétrico (EV)',
        customFuelLabel: 'Outros combustíveis / serviços (separados por vírgula)',
        customFuelPlaceholder: 'Ex: AdBlue, Lubrificantes, Enchimento de Pneus',
        open24hLabel: 'Funcionamento 24 horas',
        open24hBadge: 'Aberto 24h',
        regularHoursBadge: 'Horário Normal',
        openingHoursLabel: 'Horário de Funcionamento',
        stationPhotoNote:
          'Regra de Ouro: publica sempre a foto do posto de abastecimento (Foto Principal / Entrada no separador Página Pública & Mídia e foto de cada serviço).',
        panelHeading: 'Configuração de Transportes ou Bombas de Combustível',
        panelSubtitle:
          'Define se a tua entidade oferece transportes/experiências ou bombas de combustível, combustíveis disponíveis e horário (incluindo 24h).',
        saveFuelProfileBtn: 'Guardar Configuração de Transporte / Combustível',
        fuelCatalogHeading: 'Combustíveis, Bombas e Serviços de Posto',
        fuelItemPlaceholder: 'Ex: Gasolina Sem Chumbo 95 / Gasóleo Rodoviário',
        fuelPriceHint: 'Preço de referência (ex: por litro ou serviço)',
        servicesTitleFuel: 'Combustíveis & Serviços de Abastecimento',
        verifiedFuelBadge: 'Posto de Abastecimento Verificado',
        unitPerLiter: 'por litro / serviço',
        noFuelTypesHint: 'Combustíveis em atualização pelo posto',
      },
      entityPanel: {
        namePlaceholder: 'Ex: Hotel Praia Morena',
        emailPlaceholder: 'nome@entidade.ao',
        emailLabelSimple: 'E-mail',
        sosAlertsHeading: 'Alertas SOS de Turistas Direcionados à Tua Entidade',
        sosAckBtn: 'Confirmar Receção',
        sosAckDefaultNote: 'Recebido por ',
        sosFromLabel: 'De:',
        gpsStatusPending: 'Pendente de localização',
        gpsStatusConfirmed: 'GPS Confirmado pela Equipa NHIMY',
        gpsStatusAwaitingAdmin: 'Aguarda Confirmação pela Equipa NHIMY',
        useCurrentGpsBtn: 'Usar GPS Atual',
        geocodeAddressBtn: 'Converter Morada / Referência em Coordenadas',
        methodBHint: '(Forma B — Arraste o pino ou clique no mapa)',
        paymentBankTransfer: 'Transferência Bancária',
        paymentCashOnSite: 'Pagamento no Local',
        previewCalendarLabel: 'Calendário Atual',
        previewDoubleBed: 'Cama Casal',
        previewDailyDish: 'Prato do Dia',
        previewOneDay: '1 dia',
        pinHintDynamicNotice:
          'Podes clicar/arrastar o pino no mapa, usar GPS do dispositivo ou converter a morada em coordenadas. Fica sujeito a confirmação pela equipa NHIMY.',
        mustChangePwdBannerTitle: 'Password inicial temporária ativa',
        mustChangePwdBannerDesc: 'A tua conta foi criada pela equipa NHIMY. Por segurança, altera a tua password pessoal no separador Minha Conta.',
        mustChangePwdActionBtn: 'Alterar Password Agora',
        tabPublicContent: 'Página Pública & Mídia',
        publicContentTitle: 'Conteúdo & Mídia da Página Pública',
        publicContentSubtitle: 'Todas as fotos, vídeo, descrições nos 3 idiomas, horários e províncias aparecem em tempo real na tua página pública.',
        coverPhotoLabel: 'Foto Principal / Entrada (URL)',
        galleryPhotosLabel: 'Galeria de Fotos Adicionais',
        addGalleryPhotoPlaceholder: 'https://... URL da foto da galeria',
        addGalleryPhotoBtn: 'Adicionar à Galeria',
        promoVideoUrlLabel: 'URL do Vídeo Promocional (10s / Apresentação)',
        descriptionPtLabel: 'Descrição Pública (Português)',
        descriptionEnLabel: 'Descrição Pública (Inglês - opcional)',
        descriptionFrLabel: 'Descrição Pública (Francês - opcional)',
        openingHoursLabel: 'Horário de Funcionamento',
        weeklyMenuTitle: 'Cardápio da Semana (Segunda a Domingo)',
        weeklyMenuSubtitle: 'Define os pratos planeados para cada dia da semana — visível na página pública do restaurante.',
        saveWeeklyMenuBtn: 'Guardar Cardápio da Semana',
        dayMon: 'Segunda',
        dayTue: 'Terça',
        dayWed: 'Quarta',
        dayThu: 'Quinta',
        dayFri: 'Sexta',
        daySat: 'Sábado',
        daySun: 'Domingo',
        dishNamePlaceholder: 'Nome do prato do dia...',
        criteriaScorePrefix: 'Critérios:',
        paymentMethodsCountLabel: 'método(s) ativo(s)',
        contactPhoneLabel: 'Telefone de Contacto / Urgência (opcional)',
        contactPhonePlaceholder: 'Ex: +244 9XX XXX XXX',
        careRequestBadge: 'Pedir Cuidados (Acordo Direto)',
        openInMapsBtn: 'Abrir GPS no Mapa',
        uploadImageBtn: 'Carregar imagem',
        uploadVideoBtn: 'Carregar vídeo',
        uploadingLabel: 'A carregar...',
        cancelUploadBtn: 'Cancelar',
        uploadImageHint: 'JPG, PNG ou WebP · máx. 8 MB',
        uploadVideoHint: 'MP4, WebM ou MOV · máx. 50 MB',
        removeMediaBtn: 'Remover',
        sourceStorageBadge: 'Storage',
        sourceExternalBadge: 'URL externo',
        uploadOrExternalHint: 'Podes carregar ficheiro real para o Firebase Storage ou manter/colar um URL externo.',
        mediaUploadedSavedNotice: 'Ficheiro carregado e guardado na página pública.',
        mediaRemovedNotice: 'Ficheiro removido.',
        mediaStorageDeleteWarn: 'Removido do perfil, mas não foi possível apagar o ficheiro antigo do Storage.',
        mediaGalleryFullHint: 'Limite de 8 fotos atingido. Remove uma foto para carregar outra.',
      },
      touristArea: {
        namePlaceholder: 'Ex: Maria António',
        photoPresentShort: 'Foto',
        photoMissingShort: 'Sem foto',
        sosSentTitle: 'Meus Alertas SOS Enviados',
        sosSentToPrefix: 'Para:',
        sosTeamSuffix: '+ Equipa NHIMY',
        sosResponsePrefix: 'Resposta:',
        sosStatusOpen: 'Em aberto',
        sosStatusAcknowledged: 'Em atendimento',
        sosStatusResolved: 'Resolvido',
        careRequestTag: 'Pedido de Cuidados Médicos',
        emailLabel: 'E-mail',
        airportSuffix: 'Aeroporto',
        langPt: 'Português',
        langEn: 'Inglês',
        langFr: 'Francês',
      },
      adminPanel: {
        refreshBtn: 'Atualizar',
        totalTouristVisitsSuffix: 'visitas concluídas',
        ownerNamePlaceholder: 'Ex: Ana Domingos',
        emailPlaceholder: 'nome@nhimy.ao',
        sosFeedTitle: 'Alertas SOS de Turistas',
        sosOpenSuffix: 'em aberto',
        sosEmpty: 'Sem ocorrências SOS registadas até ao momento.',
        sosTargetPrefix: 'Destinatário:',
        sosNotePrefix: 'Nota:',
        sosNotePlaceholder: 'Nota da equipa NHIMY...',
        sosAcknowledgedNoteDefault: 'Equipa NHIMY em contacto',
        sosAcknowledgedToast: 'SOS confirmado em atendimento.',
        sosAckBtn: 'Confirmar Receção',
        sosResolvedNoteDefault: 'Situação resolvida',
        sosResolvedToast: 'SOS marcado como resolvido.',
        sosResolveBtn: 'Marcar Resolvido',
        careRequestBadge: 'Pedido de Cuidados',
        contactPhoneLabel: 'Telefone de Contacto (opcional)',
        teamNamePlaceholder: 'Nome completo',
        inviteEmailPlaceholder: 'membro@nhimy.ao',
        levelWord: 'Nível',
        lastLoginPrefix: 'Último login:',
        levelUpdatedToast: 'Nível atualizado.',
        inviteRevokedToast: 'Convite revogado.',
        blockedToast: 'Conta bloqueada em 1 clique — acessos revogados.',
        unblockedToast: 'Acesso da conta reativado.',
        entityNamePlaceholder: 'Ex: Hotel Infotur',
        addressPlaceholder: 'Rua, bairro ou ponto de referência',
        noGpsCheckboxLabel: 'Deixar sem GPS ("Pendente de localização" — fora do mapa)',
        capturingGpsBtn: 'A capturar coordenadas...',
        markDoorHereBtn: 'Marcar Aqui Agora (GPS da Porta)',
        newEntityLabel: 'Nova Entidade',
        selectedPinPrefix: 'Pino selecionado:',
        geocodingBtn: 'A geocodificar...',
        convertAddressBtn: 'Converter Morada em Coordenadas',
        resultPrefix: 'Resultado:',
        gpsPendingMapNotice: 'Pendente de localização (fora do mapa público)',
        gpsConfirmedBadge: 'GPS Confirmado',
        gpsAwaitingConfirmBadge: 'Aguarda Confirmação NHIMY',
        badgeAssignedToast: 'Selo atribuído.',
        badgeRemovedToast: 'Selo removido.',
        entityReactivatedToast: 'Entidade reativada.',
        entityDeactivatedToast: 'Entidade desativada.',
        proposalDecidedApprovedToast: 'Proposta aprovada.',
        proposalDecidedRejectedToast: 'Proposta rejeitada.',
        stageSavedToast: 'Etapa de verificação atualizada.',
        gpsConfirmedToast: 'GPS da entidade confirmado com sucesso!',
        moderationLoggedToast: 'Ocorrência registada.',
        noteSavedToast: 'Nota operacional guardada.',
        moderationClosedToast: 'Moderação atualizada.',
        confirmGpsBtn: 'Confirmar Coordenadas GPS (Nível 1/2)',
        methodPresencialShort: 'Presencial',
        methodPainelShort: 'Painel',
        methodEnderecoShort: 'Endereço',
        gpsCapturedToastPrefix: 'GPS presencial capturado (±',
        addressConvertedToastPrefix: 'Endereço convertido: ',
        sosEmptyDetail:
          'Sem ocorrências SOS registadas no momento. Todos os envios com GPS do turista chegam aqui e à entidade/guia selecionado.',
        gpsConfirmedShort: '· Confirmado',
        gpsToConfirmShort: '· Por confirmar',
        confirmEntityPinMethodBBtn: 'Confirmar Pino da Entidade (Forma B)',
        markHereMethodABtn: 'Marcar Aqui Presencialmente (Forma A)',
        onsiteGpsSavedToast: 'GPS presencial da porta guardado e confirmado!',
        selectEntityPlaceholder: 'Selecionar entidade...',
        reporterPlaceholder: 'Nome / canal',
        moderationResolvedToast: 'Ocorrência marcada como resolvida.',
        moderationDismissedToast: 'Ocorrência arquivada.',
        entityLoginSectionTitle: 'Conta de Acesso da Entidade (Vínculo Direto)',
        entityLoginEmailLabel: 'E-mail de Login da Entidade',
        entityEmailPlaceholder: 'acesso@entidade.ao',
        initialPasswordLabel: 'Password Inicial (mín. 6 car.)',
        generatePasswordBtn: 'Gerar',
        otherProvincesLabel: 'Províncias Secundárias (opcional)',
        handoffTitle: 'Entidade Criada & Conta Vinculada com Sucesso!',
        handoffDesc: 'Entrega estes dados à entidade. Ao entrar pela página única de login, será encaminhada diretamente para o seu Painel da Entidade.',
        handoffLoginUrlLabel: 'Link Único de Acesso',
        handoffEmailLabel: 'E-mail da Entidade',
        handoffPasswordLabel: 'Password Inicial',
        handoffCopyAllBtn: 'Copiar Tudo',
        handoffCopiedBadge: 'Copiado!',
        entityAccountLinkedLabel: 'Conta vinculada:',
        mustChangePwdNote: 'Password inicial por alterar',
        creatingEntityBtn: 'A criar conta & gravar entidade...',
        editEntityBtn: 'Editar',
        deleteEntityBtn: 'Eliminar',
        editEntityModalTitle: 'Editar Entidade Existente',
        editEntityModalSubtitle: 'Atualiza dados cadastrais, localização, descrições e estado sem perder fotos de galeria, menus ou métodos de pagamento.',
        editEntityPreserveNote: 'Campos não mostrados aqui (galeria, cardápio semanal, métodos de pagamento e serviços do catálogo) são preservados intactos.',
        saveEntityChangesBtn: 'Guardar Alterações',
        savingEntityChangesBtn: 'A guardar alterações...',
        entityUpdatedToast: 'Entidade atualizada e sincronizada com o diretório público!',
        deleteEntityModalTitle: 'Confirmar Eliminação Permanente da Entidade',
        deleteEntityWarningBody: 'Esta ação remove definitivamente a entidade, os respetivos itens de catálogo, calendário, avaliações e presença no diretório público:',
        deleteEntityPermanentBadge: 'Ação irreversível registada em auditoria',
        confirmDeleteEntityBtn: 'Eliminar Definitivamente',
        deletingEntityBtn: 'A eliminar...',
        entityDeletedToast: 'Entidade eliminada com registo em auditoria.',
        descriptionsSectionLabel: 'Descrições Públicas (Opcional)',
        descPtLabel: 'Descrição (PT)',
        descEnLabel: 'Descrição (EN)',
        descFrLabel: 'Descrição (FR)',
        openingHoursLabel: 'Horário de Funcionamento',
        gpsConfigLabel: 'Localização GPS & Método de Marcação',
        verificationStageLabel: 'Etapa de Verificação',
        verificationNoteLabel: 'Nota de Verificação',
        selectAllVisibleLabel: 'Selecionar todas desta vista',
        selectedCountSuffix: 'selecionada(s)',
        clearSelectionBtn: 'Limpar seleção',
        bulkApproveBtn: 'Aprovar em massa',
        bulkSuspendBtn: 'Suspender em massa',
        bulkGrantBadgeBtn: 'Atribuir selo em massa',
        bulkModalApproveTitle: 'Confirmar Aprovação em Massa',
        bulkModalSuspendTitle: 'Confirmar Suspensão em Massa',
        bulkModalBadgeTitle: 'Confirmar Atribuição de Selo em Massa',
        bulkModalConfirmDesc: 'A operação será aplicada às entidades selecionadas abaixo e registada no log de auditoria:',
        bulkBadgeAttestationLabel: 'Confirmo que todas as entidades elegíveis selecionadas concluíram verificação documental/presencial ou contrato ativo válido.',
        bulkBadgeIneligibleWarning: 'Algumas entidades selecionadas não têm GPS válido em Angola e irão falhar na atribuição de selo (regra de tolerância zero).',
        bulkExecuteBtn: 'Confirmar e Aplicar',
        bulkExecutingBtn: 'A processar...',
        bulkResultSuccessPrefix: 'Atualizadas com sucesso:',
        bulkResultFailedPrefix: 'Falharam:',
        emailStatusPending: 'A enviar...',
        emailStatusSent: 'E-mail enviado',
        emailStatusFailed: 'Falha no envio',
        resendInviteEmailBtn: 'Reenviar e-mail',
        resendingEmailBtn: 'A reenviar...',
        inviteSavedEmailSentToast: 'Convite criado e e-mail automático enviado!',
        inviteSavedEmailFailedWarning: 'Convite registado na base de dados, mas o e-mail automático falhou:',
        emailResentToast: 'E-mail de convite reenviado com sucesso!',
        smtpNotConfiguredWarning: 'Servidor de e-mail (SMTP) não configurado neste ambiente. Define SMTP_HOST, SMTP_USER e SMTP_PASS para habilitar envios reais.',
        twoFactorActiveBadge: '2FA Ativo',
        twoFactorPendingBadge: '2FA Pendente',
        lockTwoFactorBtn: 'Bloquear 2FA',
        resetTwoFactorBtn: 'Repor 2FA',
        twoFactorResetToast: '2FA do membro reposto. Será exigida nova ativação no próximo acesso.',
        twoFactorLockedToast: 'Sessão 2FA bloqueada. Introduz o código para continuar.',
        twoFactorSetupBadge: 'SEGURANÇA OBRIGATÓRIA · ATIVAR 2FA',
        twoFactorSetupTitle: 'Ativar Autenticação em 2 Fatores (2FA)',
        twoFactorSetupDesc: 'Contas de Nível 1 e Nível 2 exigem TOTP ativo antes de aceder ao Painel NHIMY.',
        twoFactorStep1Title: '1. Lê o código QR na tua app autenticadora',
        twoFactorStep1Desc: 'Usa Google Authenticator, Authy, 1Password ou Microsoft Authenticator para ler o código abaixo.',
        twoFactorStep2Title: '2. Confirma o código de 6 dígitos',
        twoFactorStep2Desc: 'Introduz o código atual gerado pela aplicação para concluir a ativação.',
        twoFactorManualKeyLabel: 'Chave manual (Base32):',
        twoFactorCopyKeyBtn: 'Copiar chave',
        twoFactorVerifyBadge: 'SEGURANÇA OBRIGATÓRIA · VERIFICAÇÃO 2FA',
        twoFactorVerifyTitle: 'Verificação em 2 Fatores (2FA)',
        twoFactorVerifyDesc: 'Introduz o código de 6 dígitos da tua aplicação autenticadora para desbloquear esta sessão administrativa.',
        twoFactorCodeLabel: 'Código de 6 dígitos (TOTP)',
        twoFactorCodePlaceholder: '000000',
        twoFactorActivateBtn: 'Ativar 2FA e Entrar no Painel',
        twoFactorVerifyBtn: 'Validar Código 2FA',
        twoFactorVerifyingBtn: 'A validar...',
        twoFactorLoadingMsg: 'A verificar estado 2FA da conta...',
        twoFactorRetryQrBtn: 'Gerar novo QR Code',
        cmdTriggerBtn: 'Pesquisa rápida',
        cmdTitle: 'Pesquisa Universal · Admin HQ',
        cmdPlaceholder: 'Pesquisar entidade, província, categoria, turista, denúncia ou aba...',
        cmdNoResults: 'Sem resultados correspondentes nos registos carregados.',
        cmdGroupTabs: 'Abas & Atalhos',
        cmdGroupEntities: 'Entidades',
        cmdGroupTourists: 'Turistas',
        cmdGroupReports: 'Denúncias / Relatórios',
        cmdKeyboardHint: '↑↓ Navegar · Enter Abrir · Esc Fechar',
        cmdTouristPrivacyNote: 'Pesquisa de turistas por nome, país ou UID (por privacidade, e-mails ficam isolados fora da listagem).',
        cmdTeamShortcut: 'Equipa NHIMY & Auditoria (Nível 1)',
        cmdPartnersShortcut: 'Parceiros Oficiais (Multi-Grupo)',
        touristQuickViewTitle: 'Perfil Real do Turista',
        touristVisitsLabel: 'Visitas concluídas',
        touristCountryLabel: 'País',
        touristLanguageLabel: 'Idioma',
        touristCreatedLabel: 'Registado em',
        touristGpsSharingLabel: 'Partilha GPS',
        trustScoreLabel: 'Trust Score',
        trustScoreSortDefault: 'Ordenar: Padrão',
        trustScoreSortAsc: 'Menor Trust Score (prioridade)',
        trustScoreSortDesc: 'Maior Trust Score',
        trustBandExcellent: 'Excelente',
        trustBandGood: 'Bom',
        trustBandAttention: 'Atenção',
        trustBandPriority: 'Prioridade',
        trustNoDataBadge: 'N/D · Sem dados',
        trustRedistributedNote: 'Peso redistribuído proporcionalmente',
        trustModalTitle: 'Detalhe do Trust Score (100% Real)',
        trustFormulaSummary: 'Pontuação ponderada entre os pilares com dados reais, descontando penalizações transparentes por denúncias (máx. -45 pts).',
        trustPillarCompleteness: 'Completude do Perfil',
        trustPillarResponse: 'Tempo Médio de Resposta',
        trustPillarReviews: 'Avaliações Verificadas',
        trustCheckCover: 'Foto de capa',
        trustCheckVideo: 'Vídeo promocional',
        trustCheckDesc: 'Descrição pública (≥20 car.)',
        trustCheckPrice: 'Preço base (> 0 AOA)',
        trustCheckCatalog: 'Itens no catálogo real',
        trustCheckGps: 'GPS válido em Angola',
        trustPenaltyHeading: 'Penalizações por Denúncias',
        trustOpenReportsLabel: 'Abertas / em análise (-10 pts/cada)',
        trustConfirmedReportsLabel: 'Confirmadas / resolvidas (-15 pts/cada)',
        trustDismissedReportsLabel: 'Arquivadas / improcedentes (0 pts)',
        trustConfidenceLabel: 'Fator de confiança por volume',
        trustResponseAvgPrefix: 'Média real:',
        trustBaseScoreLabel: 'Score base ponderado',
        trustPenaltyAppliedLabel: 'Penalização aplicada',
        trustFinalScoreLabel: 'Trust Score final',
        trustPillarsRatioPrefix: 'Pilares com dados:',
        chartTitle: 'Evolução Temporal Real',
        chartSubtitle: 'Registos reais agrupados por dia a partir dos timestamps do Firestore (sem estimativas).',
        chartPeriodWeek: 'Semana (7d)',
        chartPeriodMonth: 'Mês (30d)',
        chartSeriesEntities: 'Entidades criadas',
        chartSeriesTourists: 'Turistas registados',
        chartSeriesVerifications: 'Verificações / selos',
        chartEmptyPeriod: 'Sem novos registos neste período selecionado.',
        chartSourceAuditNote: 'Fonte de verificações: registos reais em adminAuditLogs (Nível 1).',
        chartSourceEntityNote: 'Fonte de verificações: entidades ativas/aprovadas por updatedAt (auditoria completa exclusiva Nível 1).',
        twoFactorLevelNote: 'Proteção exigida pelo servidor e regras Firestore para Nível 1 e Nível 2.',
      },
      partnersAdmin: {
        sectionTitle: 'Gestão de Parceiros Oficiais (Multi-Grupo)',
        sectionSubtitle:
          'Organiza grupos de parceiros e controla os logótipos, textos e links apresentados na secção Cooperação Institucional do portal público.',
        nhimyOnlyNotice:
          'Acesso exclusivo da equipa NHIMY — entidades e turistas não podem alterar esta secção. Tudo o que for guardado reflete-se de imediato no portal público.',
        groupsManagerTitle: 'Grupos de Parceiros',
        restoreSuggestedGroupsBtn: 'Carregar 4 Grupos Sugeridos',
        addGroupTitle: 'Criar Novo Grupo',
        groupNamePtLabel: 'Nome do Grupo (PT) *',
        groupNameEnLabel: 'Nome do Grupo (EN)',
        groupNameFrLabel: 'Nome do Grupo (FR)',
        groupNamePtPlaceholder: 'Ex: Institucional, Nacional, Patrocinadores...',
        createGroupBtn: 'Criar Grupo',
        renameGroupBtn: 'Renomear',
        saveGroupBtn: 'Guardar',
        deleteGroupBtn: 'Remover Grupo',
        groupCreatedToast: 'Grupo de parceiros criado com sucesso.',
        groupRenamedToast: 'Grupo de parceiros atualizado.',
        groupDeletedToast: 'Grupo de parceiros removido.',
        defaultsRestoredToast: 'Grupos sugeridos adicionados.',
        deleteGroupWarnTitle: 'Aviso: este grupo tem parceiros associados',
        deleteGroupWarnBodyPrefix: 'Existem',
        deleteGroupWarnBodySuffix:
          'parceiro(s) neste grupo. Escolhe se pretendes transferi-los para outro grupo ou confirmar a remoção definitiva.',
        deleteGroupEmptyConfirm: 'Confirmar a remoção deste grupo vazio?',
        movePartnersToLabel: 'Transferir parceiros para:',
        moveAndDeleteBtn: 'Mover Parceiros e Remover Grupo',
        deleteAllInGroupBtn: 'Apagar Grupo e Parceiros Associados',
        addPartnerTitle: 'Adicionar Novo Parceiro',
        editPartnerTitle: 'Editar Parceiro',
        partnerNameLabel: 'Nome do Parceiro *',
        partnerNamePlaceholder: 'Ex: TAAG Linhas Aéreas de Angola',
        partnerGroupLabel: 'Grupo *',
        partnerLogoLabel: 'Logótipo / Foto (Obrigatório) *',
        partnerLogoUploadBtn: 'Carregar Logótipo',
        partnerLogoUploading: 'A otimizar imagem...',
        partnerLogoUrlPlaceholder: 'Ou cola URL https://... do logótipo',
        partnerLogoRuleHint: 'Obrigatório: nenhum parceiro aparece publicamente sem logótipo.',
        partnerWebsiteLabel: 'Website / Link (Opcional)',
        partnerWebsitePlaceholder: 'https://www.parceiro.ao',
        partnerDescPtLabel: 'Tipo de Cooperação / Descrição (PT) *',
        partnerDescEnLabel: 'Descrição (EN)',
        partnerDescFrLabel: 'Descrição (FR)',
        partnerDescPlaceholder: 'Ex: Apoio Institucional, Conectividade Aérea...',
        partnerActiveCheckbox: 'Parceria ativa (visível no portal público)',
        createPartnerBtn: 'Adicionar Parceiro',
        savePartnerBtn: 'Guardar Alterações',
        cancelEditPartnerBtn: 'Cancelar Edição',
        partnerCreatedToast: 'Parceiro adicionado com sucesso.',
        partnerUpdatedToast: 'Parceiro atualizado com sucesso.',
        partnerDeletedToast: 'Parceiro removido.',
        partnerActivatedToast: 'Parceiro ativado e visível no portal público.',
        partnerPausedToast: 'Parceria pausada (oculta no portal público).',
        partnerReorderedToast: 'Ordem dos parceiros atualizada no grupo.',
        activeStatusBadge: 'Ativo',
        pausedStatusBadge: 'Pausado',
        pauseBtn: 'Pausar',
        activateBtn: 'Ativar',
        moveUpTitle: 'Mover para cima',
        moveDownTitle: 'Mover para baixo',
        dragHint: 'Arrasta para cima/baixo ou usa as setas para reordenar dentro do grupo',
        noPartnersInGroup:
          'Sem parceiros neste grupo. Grupos sem parceiros ativos não aparecem no portal público.',
        confirmDeletePartnerPrompt: 'Tens a certeza que queres remover este parceiro?',
        publicVisibleTag: 'Visível no portal',
        publicHiddenTag: 'Oculto no portal (0 ativos)',
      },
      chat: {
        removeAttachmentAria: 'Remover anexo',
      },
      payments: {
        sectionTitle: 'Métodos de Pagamento Aceites por esta Entidade',
        sectionSubtitle: 'Configuração definida exclusivamente pelo operador.',
        directSettlementRule:
          'Pagamento direto à entidade — a plataforma NHIMY nunca processa, guarda nem toca em dinheiro.',
        zeroBankCollectionBadge: 'Sem recolha de cartão ou dados bancários no site',
        methodLabel: 'Método preferido para combinar com a entidade',
        chooseMethodPrompt: 'Escolhe como pretendes pagar diretamente à entidade:',
        entityConfiguredOnlyHint: 'Apenas os métodos ativados por esta entidade estão disponíveis.',
        noMethodsConfigured: 'Pagamento combinado diretamente no local com a entidade.',
        instructionsLabel: 'Indicações da Entidade (sem dados bancários)',
        instructionsSecurityHint:
          'Descreve apenas condições gerais (ex: "TPA e Multicaixa Express na receção"). Nunca peças números de cartão, CVV ou códigos bancários.',
        cardWarningBlocked:
          'Sequência numérica semelhante a cartão bloqueada por segurança. Descreve apenas meios aceites.',
        sendProofViaChatBtn: 'Enviar Comprovativo pelo Chat',
        paymentChosenLabel: 'Pagamento escolhido:',
        selectedMethodConfirmNote:
          'O acerto é feito diretamente com a entidade. Se precisares, envia o comprovativo no chat direto.',
        activeMethodsCountSuffix: 'métodos ativos no perfil público',
        labelMulticaixa: 'Multicaixa Express',
        labelTpa: 'TPA (Terminal no Local)',
        labelVisa: 'Cartão Visa (Presencial)',
        labelMastercard: 'Cartão Mastercard (Presencial)',
        labelTransfer: 'Transferência Bancária',
        labelLocal: 'Pagamento no Local',
      },
      booking: {
        serviceLabel: 'Serviço / Experiência',
        checkInLabel: 'Data de Início',
        checkOutLabel: 'Data de Fim',
        estimatedTotalLabel: 'Valor Estimado (AOA)',
        submitRequestBtn: 'Enviar Pedido de Reserva Direta',
        submittingBtn: 'A registar pedido...',
        demoNoticeTitle: 'Pré-visualização Interativa de Pagamento',
        demoNoticeDesc:
          'Esta ficha é um modelo ilustrativo. Em entidades reais registadas, o pedido fica gravado para confirmação direta e envio de comprovativo pelo chat.',
        loginTouristRequired:
          'Para enviar um pedido de reserva real e trocar comprovativos, entra com a tua conta de Turista.',
        openTouristAreaBtn: 'Entrar / Área do Turista',
        successTitle: 'Pedido de Reserva Registado!',
        successDesc:
          'A entidade recebeu o teu pedido com o método de pagamento escolhido. O acerto é feito diretamente com a entidade — nunca na plataforma.',
        sendProofChatBtn: 'Enviar Comprovativo pelo Chat Direto',
        viewBookingsBtn: 'Ver Minhas Reservas',
        cancelBookingBtn: 'Cancelar Pedido',
        markCompletedBtn: 'Marcar como Concluída',
        statusCompleted: 'Concluída',
        completedUnlockedReviewNote:
          'Serviço concluído — já podes avaliar esta entidade por critérios reais.',
        completedVisitCountedNotice:
          'Reserva concluída e visita registada no perfil do turista.',
        completedWithoutTouristSyncNotice:
          'Reserva concluída, mas o perfil do turista não foi encontrado para somar a visita.',
        bookingOfflineError:
          'Sem ligação à internet. Liga a rede para atualizar o estado da reserva.',
        bookingTimeoutError:
          'Ligação lenta ou instável. A atualização da reserva expirou — tenta novamente.',
        bookingGenericError:
          'Não foi possível atualizar o estado da reserva. Tenta novamente.',
      },
      reviews: {
        sectionTitle: 'Avaliações Reais por Critérios',
        realDataOnlyNote: 'Médias calculadas exclusivamente a partir de reservas concluídas.',
        criteriaCleanliness: 'Limpeza',
        criteriaService: 'Atendimento',
        criteriaLocation: 'Localização',
        criteriaValue: 'Preço justo',
        overallScoreLabel: 'Nota Média Real',
        reviewsCountLabel: 'avaliações reais',
        verifiedCompletedBookingPill: 'Reserva Concluída & Verificada',
        noReviewsYetTitle: 'Sem avaliações reais registadas ainda',
        noReviewsYetDesc:
          'As notas e comentários só aparecem quando turistas com reserva confirmada e concluída avaliam esta entidade.',
        onlyCompletedCanReviewNote:
          'Regra anti-fraude: só quem concluiu uma reserva confirmada nesta entidade pode avaliar.',
        writeReviewTitle: 'Avaliar Experiência Concluída',
        alreadyReviewedBadge: 'Avaliação verificada publicada',
        entityReplyBadge: 'Resposta da Entidade',
        submitCriteriaBtn: 'Publicar Avaliação Verificada',
        commentPlaceholder:
          'Partilha como foi a limpeza, atendimento, localização e relação qualidade-preço...',
        eligibleBookingSelectLabel: 'Reserva concluída a avaliar:',
      },
    },
  },
  en: {
    common: {
      close: 'Close',
      refresh: 'Refresh',
      loading: 'Loading...',
      online: 'Online',
      offline: 'Offline',
      weakNetwork: 'Weak Network',
      angolaOfficial: 'Official Angola',
      verifiedBadge: 'Verified Badge',
      translatingShort: 'Translating...',
      yes: 'Yes',
      no: 'No',
      save: 'Save',
      cancel: 'Cancel',
      remove: 'Remove',
      edit: 'Edit',
      add: 'Add',
      back: 'Back',
      error: 'Error',
      or: 'or',
      defaultEntityName: 'NHIMY Operator',
      defaultTouristName: 'NHIMY Traveler',
      defaultOwnerName: 'NHIMY Owner',
      noneYet: 'None',
      noPhotoShort: 'No photo',
      photoShort: 'Photo',
    },
    bookingModal: {
      titleRestaurant: 'Menu & Table Inquiry',
      titleBooking: 'Booking Request',
      certifiedOperator: 'Certified Tourism Operator',
      directNegotiationTitle: 'Direct Negotiation:',
      directNegotiationDesc:
        'Your request is sent directly to the operator with zero hidden fees or bank intermediation.',
      phaseNote:
        'The full transactional booking engine, date picker, and receipt generation will unlock in the dedicated Bookings phase.',
      understoodBtn: 'Understood',
    },
    gps: {
      mapsQuotaBanner:
        'Google Maps Quota Notice (Demo): Daily limit reached. NHIMY Offline Vector Map switched in automatically with all routes and coordinates.',
      mapsQuotaHowToFix: 'How to resolve quota →',
      permissionPromptTitle: 'Enable your location (optional)',
      onlineBadge: 'Online',
      weakModeBadge: 'Low-Bandwidth Mode',
      offlineBadge: 'Offline',
      activeCoordsPrefix: 'Active coordinates:',
      permissionHint:
        'If you choose "Yes", we show your blue dot ("You are here") for live distance and routes. If you prefer "No", choose a province or enter a zone manually — everything still works.',
      locatingBtn: 'Locating...',
      yesUseGpsBtn: 'Yes, use my GPS',
      turnOffGpsBtn: 'Turn Off GPS',
      noChooseZoneBtn: 'No, pick zone',
      weakModeBtnTitle: 'Enable lightweight mode for weak mobile networks',
      weakModeActiveLabel: 'Weak Net: ON',
      lightModeLabel: 'Light Mode',
      provinceFieldLabel: 'Province',
      zoneFieldLabel: 'Zone / District / Landmark',
      zonePlaceholder: 'e.g. Praia Morena, Baía Azul, Marginal...',
      confirmManualZoneBtn: 'Confirm Manual Zone',
      youAreHere: 'You are here',
      youAreHereGpsPrefix: 'You are here (GPS ±',
      bearingLabel: 'Bearing',
      linearDistanceLabel: 'Straight-line distance:',
      estimateLabel: 'Estimate:',
      clickVectorMapHint: 'Click on the offline vector map to reposition the pin',
      centerLabel: 'Center:',
      cachedPinsLabel: 'cached pin(s)',
      offlineVectorTitle: 'Offline Mode — Vector Map',
      quotaVectorTitle: 'Maps Quota Reached — Vector Map',
      lowBandwidthVectorTitle: 'Data Saver Mode (Weak Network)',
      defaultVectorTitle: 'NHIMY Offline Vector Map',
      dragPinToDoor: 'Drag pin to entrance',
      gpsRouteDirectionsPrefix: 'GPS - Directions:',
      mapsRoutesTitle: 'GPS Map & Angola Routes',
      verifiedCoordsBadge: 'Verified coordinates',
      liveLocationActive: 'Live location active',
      pendingLocationBadge: 'Location pending',
      pendingLocationEntityNotice:
        'This operator does not have verified doorstep GPS coordinates yet. Exact routing and public map visibility remain disabled until pinned.',
      byCar: 'By Car',
      onFoot: 'On Foot',
      googleMapsRouteLabel: 'Google Maps Route',
      offlineHaversineLabel: 'Offline / Haversine Calculation',
      enableGpsHint: 'Enable your GPS or pick a zone below to calculate real distance and route.',
      stepByStepTitle: 'Key step-by-step directions',
      exactCoordsTitle: 'Exact Coordinates',
      saveOfflinePackBtn: 'Save offline map for this province',
      openInGoogleMapsBtn: 'Open Route in Google Maps',
      manualZoneLabel: 'Manual Zone',
      fromLabel: 'From:',
      enableGpsOrZoneBelow: 'enable GPS or pick a zone below',
      optionalWorksOfflineHint: 'Optional — also works with manual area choice or offline.',
      pinVerifiedLabel: 'NHIMY Verified',
    },
    offlinePacks: {
      title: 'Offline Maps by Province',
      savedCountSuffix: 'pack(s) saved on device',
      desc: 'Download the vector map and verified pins for each province while online. Your phone GPS still tracks your position without internet.',
      localsSuffix: 'places',
      capitalLabel: 'Capital:',
      updateBtn: 'Update offline pack',
      removeBtn: 'Remove pack',
      savingBtn: 'Saving...',
      downloadBtn: 'Download',
      downloadedBadge: 'Saved offline',
      savedPackFeedback: 'Offline pack saved:',
      searchPlaceholder: 'Search province or capital (e.g. Huila, Cazombo)...',
      clearSearchBtn: 'Clear filter',
      showingProvincesSuffix: 'provinces',
      noProvincesFound: 'No provinces match your search.',
      networkErrorOffline:
        'No internet connection. Connect to Wi-Fi or mobile data to download or update this pack.',
      networkErrorTimeout:
        'Connection is weak or unstable and the download timed out. Please try again.',
      storageQuotaError:
        'Device offline storage is full. Remove an older pack and try again.',
      genericPackError:
        'Could not save or remove this offline pack. Check your connection.',
      retryBtn: 'Try again',
    },
    pwa: {
      installedBadge: 'NHIMY App installed for offline use',
      installTitle: 'Install NHIMY Turismo on your phone',
      installBtn: 'Install App',
      installMobileTitle: 'Install NHIMY on Mobile (Offline Access)',
      iosTitle: 'Install on iPhone / iPad',
      iosDesc: 'To use province maps and offline packs without internet on Safari:',
      iosStep1: '1. Tap the Share button on the bottom bar.',
      iosStep2: '2. Select Add to Home Screen.',
      understoodBtn: 'Understood',
    },
    categoryModule: {
      defaultDuration: '4 hours',
      hotelOptBreakfast: 'Breakfast included',
      hotelOptPool: 'Swimming pool',
      hotelOptTransfer: 'Airport transfer / Shuttle',
      hotelOptGuide: 'In-house tour guide',
      houseModeLabel: 'Rental Mode',
      houseModeFull: 'Entire Home',
      houseModeRooms: 'Individual Rooms',
      houseModeBoth: 'Entire Home or Rooms',
      houseAmenitiesLabel: 'Amenities (comma-separated)',
      houseAmenitiesPlaceholder: 'Wi-Fi, Air Conditioning, Pool, Power Backup',
      houseSmokingLabel: 'Smoking Allowed',
      housePetsLabel: 'Pets Allowed',
      guideAgeLabel: 'Age',
      guideLanguagesLabel: 'Languages (comma-separated)',
      guideLanguagesPlaceholder: 'Portuguese, English, French',
      guideZonesLabel: 'Coverage Zones (comma-separated)',
      guideZonesPlaceholder: 'Mussulo Island, Kissama, Miradouro da Lua',
      restaurantDishNameLabel: 'Dish of the Day Name',
      restaurantDishNamePlaceholder: 'e.g. Grilled Fish Mufete with Fried Plantain',
      restaurantHoursLabel: 'Available until / Opening Hours',
      restaurantPublishDishBtn: 'Publish Dish of the Day',
      gpsCurrentBtn: 'Current GPS',
      geocodeBtn: 'Geocode',
      gpsStartInputPlaceholder: 'Departure point',
      gpsEndInputPlaceholder: 'Destination',
      excursionGpsBadge: 'Excursion GPS Point',
      entityPinShortLabel: 'Entity Pin',
      excursionPinShortLabel: 'Excursion point',
      emptyCatalogNotice: 'No items registered in this module yet. Click "Add New Item".',
      videoBadge: 'Video',
      editItemBtn: 'Edit',
      editingBannerTitle: 'Editing existing item:',
      saveItemEditBtn: 'Save Item Changes',
      cancelEditBtn: 'Cancel Edit',
    },
    errors: {
      generic: 'Could not complete the operation. Please try again.',
      authInvalidCredential: 'Incorrect e-mail or password.',
      authTooManyRequests: 'Too many attempts. Please wait a few minutes before retrying.',
      authEmailInUse: 'This e-mail is already registered to another account.',
      authWeakPassword: 'Password must be at least 6 characters long.',
      authInvalidEmail: 'Invalid e-mail format.',
      authNetworkFailed: 'Network connection error. Please check your internet.',
      authPopupClosed: 'Google sign-in window closed before completing.',
      authWrongCurrentPassword: 'Your current password is incorrect.',
      authNoEmailUser: 'This account does not use a local password.',
      emailNotVerifiedYet: 'Your e-mail is still showing as unverified.',
      invalidImageFile: 'Invalid or oversized JPG, PNG, or WebP image.',
      invalidAttachmentFile: 'Only JPG, PNG, WebP, or PDF files are allowed.',
      pdfTooLarge: 'PDF exceeds the 260 KB limit for direct chat upload.',
      imageTooLarge: 'Image remains too large even after compression.',
      fileReadFailed: 'Failed to read the selected file.',
      gpsUnsupported: 'This device does not support GPS geolocation.',
      gpsDenied: 'Location permission denied. You can choose a province or zone manually.',
      gpsUnavailable: 'GPS signal unavailable right now. Please select your zone manually.',
      gpsEntityFetchFail: 'Unable to retrieve your device’s current GPS coordinates.',
      geocodeEmptyAddress: 'Enter a street address, municipality, or landmark.',
      geocodeQuotaExceeded: 'Geocoding quota reached. Use the manual map pin instead.',
      geocodeFailed: 'Could not convert this address into coordinates.',
      coordsOutsideAngola: 'Coordinates fall outside Angola’s valid coverage bounds.',
      missingDoorPhoto:
        'A real door photo is required before public listing. Add the entrance photo (URL or upload) to complete publication.',
      gpsAdminConfirmationRequired:
        'GPS coordinates are awaiting Admin confirmation. Public listing only happens once an Admin confirms the pin.',
      rejectionReasonRequired:
        'Provide a clear rejection reason (at least 3 characters). This reason is logged for audit and shown to the entity.',
      invalidAngolaNif:
        'Invalid Angolan NIF. Use 10 digits for companies (e.g. 5417123456) or 14-char national ID format for individuals (e.g. 001234567LA042).',
      alvaraExpiredBadgeBlocked:
        'Cannot activate or keep the verified badge while the license/SIGTUR is expired. Renew the date or apply a justified exemption.',
      alvaraExemptionReasonRequired:
        'To mark the license as "Not applicable", provide a clear justification (at least 3 characters) for the audit log.',
      complianceDocInvalidType: 'Invalid document format. Use PDF, JPG, PNG, or WebP.',
      complianceDocTooLarge: 'License document exceeds the 10 MB limit.',
      complianceDocUnauthorized:
        'Not authorized to access this restricted document. Only the entity owner or authorized Admin (L1/L2 with claims) can open it.',
      complianceDocReadFailed: 'Could not load the restricted license document.',
      nationalityRequired: 'Please select your nationality from the list.',
      nationalityOtherRequired: 'Please enter your country of nationality (at least 2 characters).',
      reviewExistenceRequired: 'Please confirm whether the place actually existed (Yes or No).',
      reviewNightsRequired: 'Please select how many nights you stayed.',
      offlineIndexedDbUnavailable: 'IndexedDB is unavailable in this browser.',
      offlineOpenError: 'Failed to open offline storage.',
      offlineReadError: 'Failed to read offline map packs.',
      offlineInvalidProvince: 'Invalid province for offline map pack.',
      offlineSaveError: 'Failed to save offline map pack on this device.',
      offlineDeleteError: 'Failed to remove offline map pack.',
      adminLevel1Or2Required: 'Action restricted to Level 1 or Level 2.',
      adminLevel1Only: 'Action restricted to Level 1 Owner.',
      adminPasswordChangeFail: 'Could not update password. Verify your current password.',
      adminInviteMissingFields: 'Enter both member e-mail and display name.',
      chatEmptyMessage: 'Write a message or attach a file before sending.',
      chatIncompleteProfile: 'Complete name, photo, country, and language before opening chat.',
      sosEmptyNoteAndPositionFail: 'No coordinates or note available to copy.',
      bookingPaymentRequired: 'Select one of the payment methods accepted by this operator.',
      bookingCardNumbersBlocked:
        'NHIMY Security: Never enter card numbers, CVV codes, or bank credentials in instructions.',
      reviewIncompleteComment: 'Please enter a review comment of at least 3 characters.',
      reviewAlreadySubmitted: 'You have already submitted a review for this completed booking.',
      adminCreateEntityEmailRequired: 'Enter a valid login e-mail for this entity account.',
      adminCreateEntityPasswordWeak: 'Initial entity password must be at least 6 characters long.',
      adminEntityAuthEmailInUse: 'This e-mail already exists in Firebase Auth. Use a different e-mail to link this entity.',
      partnerGroupNameRequired: 'Enter the group name in Portuguese.',
      partnerNameRequired: 'Enter the partner name.',
      partnerLogoRequired: 'Partner logo/photo is mandatory.',
      partnerDescRequired: 'Enter the short cooperation description.',
      partnerWebsiteInvalid: 'Invalid website URL. Use https://...',
      partnerGroupHasPartners: 'This group still contains partners. Choose how to proceed before removing it.',
      targetPartnerGroupRequired: 'Select a valid target group.',
      receiptUrlInvalid: 'Invalid receipt URL. Use https://... or leave blank.',
      entityPaymentMethodMinOne: 'Select at least 1 accepted payment method before saving.',
      entityNameRequired: 'Entity name is required.',
      bulkEmptySelection: 'Select at least one entity before running a bulk action.',
      bulkBadgeConfirmRequired: 'Confirm real verification / valid contract before bulk granting badges.',
      twoFactorInvalidCode: 'Invalid or expired 2FA code. Enter the current 6-digit code from your authenticator app.',
      twoFactorCodeAlreadyUsed: 'This 6-digit code was already used. Wait for the next 30-second window.',
      twoFactorSetupRequired: 'Mandatory 2FA enrollment is incomplete for this admin account.',
      smtpNotConfigured: 'Email credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured on the server.',
      inviteEmailSendFailed: 'Failed to send invite email via SMTP server.',
      mediaUploadEmptyFile: 'The selected file is empty.',
      mediaUploadInvalidImageType: 'Invalid image format. Use JPG, PNG, or WebP.',
      mediaUploadInvalidVideoType: 'Invalid video format. Use MP4, WebM, or MOV.',
      mediaUploadImageTooLarge: 'Image exceeds the 8 MB maximum size.',
      mediaUploadVideoTooLarge: 'Video exceeds the 50 MB maximum size.',
      mediaUploadOffline: 'You are offline. Reconnect to upload photos or videos.',
      mediaUploadCancelled: 'Upload cancelled.',
      mediaUploadTimeout: 'Upload timed out due to a slow or unstable connection. Please try again.',
      mediaUploadQuotaExceeded: 'Storage quota exceeded. Please contact NHIMY support.',
      mediaUploadUnauthorized: 'Not authorized to upload files for this entity. Check your login and verified email.',
      mediaUploadBucketUnavailable: 'Firebase Storage is not enabled on this project yet. Verify the bucket setup.',
      mediaUploadFailed: 'Could not complete the file upload. Please try again.',
    },
    unifiedLogin: {
      badge: 'NHIMY TURISMO · SINGLE SIGN-IN',
      title: 'Sign In to NHIMY',
      subtitle: 'Enter your e-mail and password. We automatically open your assigned workspace.',
      emailLabel: 'E-mail',
      passwordLabel: 'Password',
      signInBtn: 'Sign In',
      signingInBtn: 'Verifying access...',
      forgotLink: 'Forgot password',
      forgotTitle: 'Reset Password by E-mail',
      forgotDesc: 'Enter your registered e-mail address. We will send a secure password reset link.',
      sendResetBtn: 'Send Reset Link',
      backToLoginBtn: 'Back to Sign In',
      registerTouristLink: 'New here? Create a traveler account',
      registerTouristTitle: 'Create Traveler Account',
      registerTouristNote: 'Manage bookings, favorites, offline maps, and verified reviews. Tourism operators receive credentials directly from the NHIMY team.',
      fullNameLabel: 'Full Name',
      createTouristAccountBtn: 'Create Account & Verify E-mail',
      googleBtn: 'Continue with Google',
      orDivider: 'or',
      verifyEmailTitle: 'Verify your e-mail to continue',
      verifyEmailDesc: 'We sent a confirmation link to your e-mail address. Open the link and confirm below.',
      resendVerifyBtn: 'Resend Verification E-mail',
      refreshVerifyBtn: 'I have verified my e-mail',
      verifySentMsg: 'Verification e-mail sent successfully.',
      resetSentMsg: 'Secure reset link sent. Please check your inbox and spam folder.',
      detectingRoleMsg: 'Routing to your dashboard...',
    },
    ext: {
      hero: {
        tagBeachCoast: 'Beach & Atlantic Coast',
        tagNatureWaterfalls: 'Nature & Waterfalls',
        tagMountainsViewpoints: 'Mountains & Viewpoints',
        tagDesertCoast: 'Ancient Desert & Coast',
        tagWorldHeritage: 'UNESCO World Heritage',
        pillMussulo: 'Mussulo',
        pillKalandula: 'Kalandula',
        pillSerraLeba: 'Serra da Leba',
        pillTundavala: 'Tundavala Gap',
        pillDesertoNamibe: 'Namib Desert',
        pillBaiaAzul: 'Baía Azul',
        pillMbanzaKongo: 'Mbanza Kongo',
      },
      search: {
        verifiedSuffix: 'verified',
        activeSuffix: 'active',
        statProvinces: '21 Provinces',
        statCategories: '6 Categories',
        statVerifiedSeal: 'Audited Badge',
      },
      categories: {
        exploreCta: 'Explore',
      },
      provinces: {
        allRegionsFilter: 'All',
        regionNorth: 'North',
        regionCenter: 'Center',
        regionSouth: 'South',
        regionEast: 'East',
        legalDivisionNote:
          '* Administrative division updated to reflect all 21 official provinces of Angola.',
        aboutProvinceTitle: 'About the Province',
        highlightsTitle: 'Key Highlights',
        verifiedOperatorsLabel: 'Badged Operators:',
        verifiedCountSuffix: 'verified',
        exploreInSearchBtn: 'Explore in Search',
        exploreProvinceBtn: 'Explore',
        changeProvinceLabel: 'Switch Province:',
        provinceOfPrefix: 'Province of',
        regionPrefix: 'Region',
        hideDemoCards: 'Hide Demo Cards',
        viewDemoCardsFormat: 'Preview 6-Card Layout',
        operatorsInPrefix: 'Operators in',
        noneYetTitle: 'No badged operators registered yet in',
        noneYetDesc:
          'NHIMY TURISMO field teams are conducting on-site door GPS and license audits across this province. Zero fake listings or reviews are ever invented.',
        previewCardsCta: 'Preview how audited cards appear once published',
        regionalCoverageBadge: 'Regional Coverage',
        strictGpsBadge: 'Strict Geolocation',
        inPrefix: 'in',
        gpsStrictNote:
          'Only operators with verified Angola doorstep coordinates appear on this map. Without exact door GPS, entities remain pending and hidden.',
        calcRouteToPrefix: 'Calculate Route to',
        transparencyReviewsBadge: 'Non-Negotiable Transparency: Zero fake or invented reviews',
        gpsDoorAudited: 'Audited Door GPS',
        gpsLocationPending: 'Location pending',
        rateNightLabel: 'Rate / Night:',
        priceDayLabel: 'Rate per Day:',
        peopleSuffix: 'guests',
        guideDailyRateLabel: 'Guide Daily Rate:',
        actionAsk: 'Inquire',
        actionMenu: 'Menu',
        actionBook: 'Book',
        experienceValueLabel: 'Experience Price:',
        openingHoursLabel: 'Hours:',
      },
      verified: {
        hidePreview: 'Hide preview',
        nonNegotiableRuleTitle: 'Non-Negotiable Rule: Zero fictitious data',
        clickToPreviewCards: 'Click to preview verified card template',
        demoWarningText:
          'Demo Notice: The cards below illustrate the official NHIMY VERIFIED badge standard (door GPS, real entrance photo, and landmarks). They are not live database entries.',
        backToRealEmptyState: 'Return to real empty state',
        unitPerNight: 'per night',
        unitPerPerson: 'per person',
      },
      testimonials: {
        pillConfirmedBookings: 'Completed bookings only',
        pillBankReceiptVerified: 'Receipt shared via chat',
        pillZeroManipulated: 'Zero fictional reviews',
      },
      sponsors: {
        partner1Name: 'Ministry of Culture and Tourism',
        partner1Note: 'Institutional Support',
        partner2Name: 'TAAG Angola Airlines',
        partner2Note: 'Air Connectivity',
        partner3Name: 'Hotel Association of Angola',
        partner3Note: 'Hospitality Sector',
        partner4Name: 'National Guides & Operators',
        partner4Note: 'Local Empowerment',
        emptyTitle: 'Official Partner Network Being Updated',
        emptyDesc:
          'Active official partners with approved logos published by the NHIMY team appear here organized by group.',
        visitSiteBtn: 'Visit website',
        partnersCountSuffix: 'partners',
        groupBadgePrefix: 'Partners',
      },
      footer: {
        platformCol: 'Platform',
        operatorsCol: 'Operators',
        supportSafetyCol: 'Support & Safety',
        badgeCriteriaLink: 'Verified Badge Criteria',
        doorGpsAuditLink: 'Doorstep GPS Audit',
        institutionalPartnersLink: 'Institutional Partners',
        travelerSupportLink: 'NHIMY Traveler Support',
        madeWithPrideAngola: 'Proudly built in Angola',
        sosFabAriaLabel: 'Need help? NHIMY Traveler Support',
        sosFabLabel: 'NEED HELP? · NHIMY SUPPORT',
        portalUnifiedSubtitle: 'Unified Angola Tourism Portal',
      },
      modals: {
        guideFluentDesc:
          'Guides fluent in Portuguese, English, French, and national languages from airport pickup to departure.',
        guideAll21ProvincesNote: 'Available for guided circuits across all 21 provinces of Angola.',
        joinHeadline:
          'On NHIMY TURISMO, no entity is listed without physical verification. Follow the 3 official steps:',
        joinCommercialContactLabel: 'Business Contact:',
      },
      sos: {
        centralTeamLabel: 'NHIMY Central Admin Team (Support & Coordination)',
        activeBookingTag: '(Active Booking)',
        centerTag: '(Center)',
        gpsActiveTag: 'Live GPS',
        manualZoneTag: 'Manual Zone',
        msgSentWithAccuracy:
          'Location sent successfully to the selected contact and NHIMY team (GPS accuracy ±',
        msgSentManual: 'Manual location sent to the selected contact and NHIMY team.',
        msgQueuedOfflinePrefix: 'Currently offline: SOS request with coordinates (',
        msgQueuedOfflineSuffix: ') was queued and will send automatically once back online.',
        gpsUpdatedSuccess: 'GPS position updated.',
        copiedSuccess: 'SOS summary with coordinates copied for WhatsApp/SMS.',
        copyFallbackMsg: 'Automatic copy failed. Please use the text shown.',
        modalTitle: 'Send Emergency / Support Location',
        modalSubtitle: 'NHIMY Turismo · Direct dispatch to Guide/Operator & Admin Team',
        securityTransparencyBanner:
          'Safety & transparency: Your coordinates are sent straight to NHIMY staff and your chosen operator/guide. National emergency hotlines will only appear after official confirmation.',
        currentPositionLabel: 'Current Position to Send',
        gettingGpsBtn: 'Getting GPS...',
        updateMyGpsBtn: 'Update My GPS',
        offlineQueueNotice:
          'Offline: your alert stays saved on this device and sends automatically once connection returns.',
        targetLabel: 'Guide / Operator in contact (plus NHIMY team)',
        noteLabel: 'Short situation note (optional)',
        notePlaceholder: 'e.g. Flat tire near Serra da Leba road, need quick assistance...',
        sendingBtn: 'Sending location...',
        sendSosBtn: 'Send Location to Guide & NHIMY',
        copySosBtn: 'Copy SOS',
        coordEmailLabel: 'NHIMY Coordination Email',
        supportChatLabel: 'NHIMY Support Chat',
        supportChatChannel: 'Direct in-platform channel',
        footerSecurityNote: 'Encrypted dispatch logged in the NHIMY Admin Panel.',
        offlineQueuedCountBadge: 'pending SOS alert(s) in offline queue',
        syncOfflineQueuedToast: 'queued SOS alert(s) synced to NHIMY team.',
        lifeRiskBannerTitle: 'MANDATORY WARNING — IN CASE OF RISK TO LIFE',
        lifeRiskBannerBody:
          'In any life-threatening emergency, you must also contact Angola’s official public emergency services immediately. National emergency numbers will only be listed here after verification against current official sources.',
        nearbyHealthTitle: 'Nearest Verified Health Partners',
        nearbyHealthSubtitle:
          'Partner clinics, hospitals, and medical transport with verified GPS coordinates.',
        noHealthPartnersYet:
          'No nearby verified Health partner with confirmed GPS is listed yet. Use direct alert to your guide or NHIMY team below.',
        previewPartnerBadge: 'Preview',
        verifiedPartnerBadge: 'Verified Partner',
        callClinicBtn: 'Call',
        noPhoneConfigured: 'Direct phone not configured',
        viewClinicProfileBtn: 'View Profile',
        chatClinicBtn: 'Chat',
        directionsGpsBtn: 'Directions (GPS)',
        requestCareBtn: 'Request Care',
        careRequestPanelTitle: 'Request Medical Care Dispatch',
        careDirectPayDisclaimer:
          'Paid service agreed directly between you and the Health provider — NHIMY never processes or handles money.',
        careShareGpsNote:
          'Your real-time location (live GPS or manual zone) will be shared directly with this clinic.',
        careTwoWayHint:
          'Once sent: the clinic can come to your GPS location, or you can head to the clinic using "Directions (GPS)".',
        careAlsoAlertGuideLabel:
          'Also send the safety alert to the selected guide/entity and NHIMY team',
        careNoteLabel: 'Brief details or on-site landmark (optional)',
        careNotePlaceholder: 'e.g. Need medical check at accommodation, Room 204...',
        careSubmitBtn: 'Request Care & Share Live GPS',
        careSendingBtn: 'Sending care request...',
        careSentSuccessPrefix: 'Care request + coordinates sent to ',
        careQueuedOfflineMsg:
          'Offline right now: your care request is saved locally and will send automatically once internet returns.',
        cancelCareSelectionBtn: 'Cancel',
        careConsentCheckboxLabel:
          'I expressly consent to share my real-time location (live GPS or selected zone) with this Health provider for this care request.',
        careConsentRequiredError:
          'For your safety and privacy, please confirm the consent box above before sharing your location.',
      },
      entityPage: {
        dynamicFallbackDescription: 'Registered operator in NHIMY TURISMO connected to live database records.',
        dynamicBasePriceUnit: 'per service',
        dynamicMonthLabel: 'Current Calendar',
        gpsPendingLocationNotice:
          'This operator is marked "Location pending" on the public map until valid doorstep GPS coordinates in Angola are confirmed.',
        autoTranslatedBanner: 'Operator-entered details adapted to your language',
      },
      health: {
        subcatHospital: 'Hospital / Clinic',
        subcatPharmacy: 'Pharmacy',
        subcatDentist: 'Dentist',
        subcatOptician: 'Optician',
        subcatAmbulance: 'Medical Transport / Ambulance',
        subcategoryLabel: 'Health Subcategory',
        specialtiesLabel: 'Available Specialties',
        emergency24hLabel: '24/7 Emergency Availability',
        nightDuty24hLabel: 'Night Duty / 24h',
        deliveryAvailableLabel: 'Home Delivery',
        opticalServicesLabel: 'Optical Products & Services',
        ambulanceVehicleLabel: 'Medical Vehicle Type',
        ambulanceEquipmentLabel: 'Onboard Equipment',
        coverageZonesLabel: 'Coverage Area',
        pricePerCallLabel: 'Price per Call',
        pricePerKmLabel: 'Price per Km',
        openingHoursLabel: 'Opening Hours',
        available24hBadge: '24/7 Emergency Open',
        noEmergencyBadge: 'Regular Hours',
        nightDutyBadge: 'Night Duty / 24h',
        standardHoursBadge: 'Daytime Hours',
        deliveryYesBadge: 'Delivery available',
        deliveryNoBadge: 'In-store pickup only',
        dentistCalendarHint: 'Select an available day on the calendar beside to schedule your dental appointment.',
        scheduleAppointmentBtn: 'Book Appointment',
        featuredServicesTitle: 'Featured Facilities & Services',
        goldenRuleHealthNote: 'Golden Rule: Services without a photo are never featured publicly.',
        noFeaturedServicesYet: 'No photographed services featured publicly yet.',
        unitPerCall: 'per callout',
        unitPerService: 'per visit / service',
        allSubcategoriesFilter: 'All Health subcategories',
        panelHeading: 'Health & Medical Profile Configuration',
        panelSubtitle:
          'Manage your subcategory, opening hours, specialties, night duty, home delivery, or ambulance fleet displayed on your public page.',
        saveHealthProfileBtn: 'Save Health Details',
        servicesCatalogHeading: 'Health Services, Appointments & Facilities',
        commaSeparatedHint: 'Separate multiple items with commas',
        specialtiesPlaceholder: 'e.g. General Practice, Pediatrics, Cardiology, Dentistry',
        opticalServicesPlaceholder: 'e.g. Eye exams, Prescription glasses, Contact lenses',
        ambulanceVehiclePlaceholder: 'e.g. Type B Ambulance / Mobile ICU 4x4',
        ambulanceEquipmentPlaceholder: 'e.g. Defibrillator, Oxygen, Hydraulic stretcher, Cardiac monitor',
        coverageZonesPlaceholder: 'e.g. Luanda, Talatona, Viana, Benguela',
        dentistPanelCalendarNote:
          'Available dates and slots for dental appointments use the Calendar tab of this panel.',
        hiddenNoPhotoBadge: 'No photo — hidden from public highlights',
        serviceEquipmentLabel: 'Equipment / Coverage or technical details (optional)',
        serviceDurationHint: 'e.g. 30 min / 24h',
      },
      transportFuel: {
        serviceTypeLabel: 'Transport Service Type',
        typeTransportExp: 'Transport / Tourist Experience',
        typeFuelStation: 'Fuel Station / Refueling',
        allSubtypesFilter: 'All (Transport & Fuel)',
        fuelTypesLabel: 'Available Fuel Types',
        fuelGasolina: 'Gasoline / Petrol',
        fuelGasoleo: 'Diesel',
        fuelGpl: 'LPG / Auto Gas',
        fuelEletrico: 'EV Charging',
        customFuelLabel: 'Other fuels / station services (comma-separated)',
        customFuelPlaceholder: 'e.g. AdBlue, Lubricants, Tire Air',
        open24hLabel: 'Open 24 Hours',
        open24hBadge: 'Open 24h',
        regularHoursBadge: 'Standard Hours',
        openingHoursLabel: 'Opening Hours',
        stationPhotoNote:
          'Golden Rule: always publish a photo of the fuel station (Main / Entrance Photo in Public Page & Media plus a photo on featured services).',
        panelHeading: 'Transport & Fuel Station Configuration',
        panelSubtitle:
          'Specify whether your entity operates tourist transport/experiences or a fuel station, available fuel types, and opening hours (including 24h).',
        saveFuelProfileBtn: 'Save Transport / Fuel Configuration',
        fuelCatalogHeading: 'Fuels, Pumps & Station Services',
        fuelItemPlaceholder: 'e.g. Unleaded Petrol 95 / Road Diesel',
        fuelPriceHint: 'Reference price (e.g. per liter or service)',
        servicesTitleFuel: 'Fuels & Station Services',
        verifiedFuelBadge: 'Verified Fuel Station',
        unitPerLiter: 'per liter / service',
        noFuelTypesHint: 'Fuel availability pending update by station',
      },
      entityPanel: {
        namePlaceholder: 'e.g. Hotel Praia Morena',
        emailPlaceholder: 'name@operator.ao',
        emailLabelSimple: 'E-mail',
        sosAlertsHeading: 'Tourist SOS Alerts Sent to Your Entity',
        sosAckBtn: 'Confirm Receipt',
        sosAckDefaultNote: 'Received by ',
        sosFromLabel: 'From:',
        gpsStatusPending: 'Location pending',
        gpsStatusConfirmed: 'GPS Confirmed by NHIMY Team',
        gpsStatusAwaitingAdmin: 'Awaiting NHIMY Team Confirmation',
        useCurrentGpsBtn: 'Use Current GPS',
        geocodeAddressBtn: 'Convert Address / Reference to Coords',
        methodBHint: '(Method B — Drag pin or click on the map)',
        paymentBankTransfer: 'Bank Transfer',
        paymentCashOnSite: 'Pay on Arrival',
        previewCalendarLabel: 'Current Calendar',
        previewDoubleBed: 'Double Bed',
        previewDailyDish: 'Dish of the Day',
        previewOneDay: '1 day',
        pinHintDynamicNotice:
          'Click or drag the map pin, use your device GPS, or geocode an address. Subject to confirmation by the NHIMY team.',
        mustChangePwdBannerTitle: 'Temporary initial password active',
        mustChangePwdBannerDesc: 'Your account was provisioned by the NHIMY team. For security, set your own personal password in My Account.',
        mustChangePwdActionBtn: 'Change Password Now',
        tabPublicContent: 'Public Page & Media',
        publicContentTitle: 'Public Page Content & Media',
        publicContentSubtitle: 'All photos, promo video, trilingual descriptions, opening hours, and provinces sync live to your public page.',
        coverPhotoLabel: 'Main / Entrance Photo (URL)',
        galleryPhotosLabel: 'Additional Photo Gallery',
        addGalleryPhotoPlaceholder: 'https://... gallery image URL',
        addGalleryPhotoBtn: 'Add to Gallery',
        promoVideoUrlLabel: 'Promotional Video URL (10s / Overview)',
        descriptionPtLabel: 'Public Description (Portuguese)',
        descriptionEnLabel: 'Public Description (English - optional)',
        descriptionFrLabel: 'Public Description (French - optional)',
        openingHoursLabel: 'Opening Hours',
        weeklyMenuTitle: 'Weekly Menu (Monday to Sunday)',
        weeklyMenuSubtitle: 'Set planned dishes for each weekday — displayed publicly on your restaurant page.',
        saveWeeklyMenuBtn: 'Save Weekly Menu',
        dayMon: 'Monday',
        dayTue: 'Tuesday',
        dayWed: 'Wednesday',
        dayThu: 'Thursday',
        dayFri: 'Friday',
        daySat: 'Saturday',
        daySun: 'Sunday',
        dishNamePlaceholder: 'Dish name...',
        criteriaScorePrefix: 'Criteria:',
        paymentMethodsCountLabel: 'active method(s)',
        contactPhoneLabel: 'Contact / Emergency Phone (optional)',
        contactPhonePlaceholder: 'e.g. +244 9XX XXX XXX',
        careRequestBadge: 'Care Request (Direct Payment)',
        openInMapsBtn: 'Open GPS in Map',
        uploadImageBtn: 'Upload image',
        uploadVideoBtn: 'Upload video',
        uploadingLabel: 'Uploading...',
        cancelUploadBtn: 'Cancel',
        uploadImageHint: 'JPG, PNG or WebP · max 8 MB',
        uploadVideoHint: 'MP4, WebM or MOV · max 50 MB',
        removeMediaBtn: 'Remove',
        sourceStorageBadge: 'Storage',
        sourceExternalBadge: 'External URL',
        uploadOrExternalHint: 'Upload a real file to Firebase Storage or keep/paste an external URL.',
        mediaUploadedSavedNotice: 'File uploaded and saved to your public page.',
        mediaRemovedNotice: 'File removed.',
        mediaStorageDeleteWarn: 'Removed from profile, but could not delete the old file from Storage.',
        mediaGalleryFullHint: 'Maximum of 8 photos reached. Remove one to upload another.',
      },
      touristArea: {
        namePlaceholder: 'e.g. Maria António',
        photoPresentShort: 'Photo',
        photoMissingShort: 'No photo',
        sosSentTitle: 'My Sent SOS Alerts',
        sosSentToPrefix: 'To:',
        sosTeamSuffix: '+ NHIMY Team',
        sosResponsePrefix: 'Reply:',
        sosStatusOpen: 'Open',
        sosStatusAcknowledged: 'In Progress',
        sosStatusResolved: 'Resolved',
        careRequestTag: 'Medical Care Request',
        emailLabel: 'E-mail',
        airportSuffix: 'Airport',
        langPt: 'Portuguese',
        langEn: 'English',
        langFr: 'French',
      },
      adminPanel: {
        refreshBtn: 'Refresh',
        totalTouristVisitsSuffix: 'completed visits',
        ownerNamePlaceholder: 'e.g. Ana Domingos',
        emailPlaceholder: 'name@nhimy.ao',
        sosFeedTitle: 'Tourist SOS Alerts',
        sosOpenSuffix: 'open',
        sosEmpty: 'No SOS alerts recorded so far.',
        sosTargetPrefix: 'Recipient:',
        sosNotePrefix: 'Note:',
        sosNotePlaceholder: 'NHIMY staff note...',
        sosAcknowledgedNoteDefault: 'NHIMY team in contact',
        sosAcknowledgedToast: 'SOS confirmed as in progress.',
        sosAckBtn: 'Confirm Receipt',
        sosResolvedNoteDefault: 'Situation resolved',
        sosResolvedToast: 'SOS marked as resolved.',
        sosResolveBtn: 'Mark Resolved',
        careRequestBadge: 'Care Request',
        contactPhoneLabel: 'Contact Phone (optional)',
        teamNamePlaceholder: 'Full name',
        inviteEmailPlaceholder: 'member@nhimy.ao',
        levelWord: 'Level',
        lastLoginPrefix: 'Last login:',
        levelUpdatedToast: 'Access level updated.',
        inviteRevokedToast: 'Invite revoked.',
        blockedToast: 'Account blocked in 1 click — permissions revoked.',
        unblockedToast: 'Account access restored.',
        entityNamePlaceholder: 'e.g. Hotel Infotur',
        addressPlaceholder: 'Street, district, or landmark',
        noGpsCheckboxLabel: 'Leave without GPS ("Location pending" — hidden from map)',
        capturingGpsBtn: 'Capturing coordinates...',
        markDoorHereBtn: 'Pin Here Now (Door GPS)',
        newEntityLabel: 'New Entity',
        selectedPinPrefix: 'Selected pin:',
        geocodingBtn: 'Geocoding...',
        convertAddressBtn: 'Convert Address to Coordinates',
        resultPrefix: 'Result:',
        gpsPendingMapNotice: 'Location pending (hidden from public map)',
        gpsConfirmedBadge: 'GPS Confirmed',
        gpsAwaitingConfirmBadge: 'Awaiting NHIMY Confirmation',
        badgeAssignedToast: 'Badge assigned.',
        badgeRemovedToast: 'Badge removed.',
        entityReactivatedToast: 'Entity reactivated.',
        entityDeactivatedToast: 'Entity deactivated.',
        proposalDecidedApprovedToast: 'Proposal approved.',
        proposalDecidedRejectedToast: 'Proposal rejected.',
        stageSavedToast: 'Verification stage updated.',
        gpsConfirmedToast: 'Entity GPS coordinates confirmed!',
        moderationLoggedToast: 'Report logged.',
        noteSavedToast: 'Operational note saved.',
        moderationClosedToast: 'Moderation decision updated.',
        confirmGpsBtn: 'Confirm GPS Coordinates (Level 1/2)',
        methodPresencialShort: 'On-site',
        methodPainelShort: 'Panel',
        methodEnderecoShort: 'Address',
        gpsCapturedToastPrefix: 'On-site GPS captured (±',
        addressConvertedToastPrefix: 'Address converted: ',
        sosEmptyDetail:
          'No SOS alerts recorded at the moment. Every submission with tourist GPS arrives here and at the selected entity/guide.',
        gpsConfirmedShort: '· Confirmed',
        gpsToConfirmShort: '· Pending confirmation',
        confirmEntityPinMethodBBtn: 'Confirm Entity Pin (Method B)',
        markHereMethodABtn: 'Pin Current Doorstep GPS (Method A)',
        onsiteGpsSavedToast: 'Doorstep GPS saved and confirmed!',
        selectEntityPlaceholder: 'Select entity...',
        reporterPlaceholder: 'Name / channel',
        moderationResolvedToast: 'Report marked as resolved.',
        moderationDismissedToast: 'Report dismissed.',
        entityLoginSectionTitle: 'Entity Login Account (Direct Link)',
        entityLoginEmailLabel: 'Entity Login E-mail',
        entityEmailPlaceholder: 'access@operator.ao',
        initialPasswordLabel: 'Initial Password (min. 6 chars)',
        generatePasswordBtn: 'Generate',
        otherProvincesLabel: 'Secondary Provinces (optional)',
        handoffTitle: 'Entity Created & Account Linked!',
        handoffDesc: 'Share these credentials with the operator. Signing in via the single login page routes directly to their Entity Dashboard.',
        handoffLoginUrlLabel: 'Unified Login Link',
        handoffEmailLabel: 'Entity E-mail',
        handoffPasswordLabel: 'Initial Password',
        handoffCopyAllBtn: 'Copy All',
        handoffCopiedBadge: 'Copied!',
        entityAccountLinkedLabel: 'Linked account:',
        mustChangePwdNote: 'Initial password pending update',
        creatingEntityBtn: 'Provisioning account & saving...',
        editEntityBtn: 'Edit',
        deleteEntityBtn: 'Delete',
        editEntityModalTitle: 'Edit Existing Entity',
        editEntityModalSubtitle: 'Update profile, category, location, descriptions, and status without overwriting photo galleries, menus, or payment settings.',
        editEntityPreserveNote: 'Optional fields not shown here (gallery photos, weekly menu, payment methods, and catalog items) remain preserved.',
        saveEntityChangesBtn: 'Save Changes',
        savingEntityChangesBtn: 'Saving changes...',
        entityUpdatedToast: 'Entity updated and synced with the public directory!',
        deleteEntityModalTitle: 'Confirm Permanent Entity Deletion',
        deleteEntityWarningBody: 'This action permanently deletes the entity, its catalog items, calendar, reviews, and public directory listing:',
        deleteEntityPermanentBadge: 'Irreversible action logged to audit trail',
        confirmDeleteEntityBtn: 'Delete Permanently',
        deletingEntityBtn: 'Deleting...',
        entityDeletedToast: 'Entity deleted and recorded in audit log.',
        descriptionsSectionLabel: 'Public Descriptions (Optional)',
        descPtLabel: 'Description (PT)',
        descEnLabel: 'Description (EN)',
        descFrLabel: 'Description (FR)',
        openingHoursLabel: 'Opening Hours',
        gpsConfigLabel: 'GPS Location & Pin Method',
        verificationStageLabel: 'Verification Stage',
        verificationNoteLabel: 'Verification Note',
        selectAllVisibleLabel: 'Select all in current view',
        selectedCountSuffix: 'selected',
        clearSelectionBtn: 'Clear selection',
        bulkApproveBtn: 'Bulk Approve',
        bulkSuspendBtn: 'Bulk Suspend',
        bulkGrantBadgeBtn: 'Bulk Grant Badge',
        bulkModalApproveTitle: 'Confirm Bulk Approval',
        bulkModalSuspendTitle: 'Confirm Bulk Suspension',
        bulkModalBadgeTitle: 'Confirm Bulk Badge Assignment',
        bulkModalConfirmDesc: 'This action will be applied to the selected entities below and recorded in the audit log:',
        bulkBadgeAttestationLabel: 'I confirm that all eligible selected entities completed field/document verification or have a valid active contract.',
        bulkBadgeIneligibleWarning: 'Some selected entities lack valid Angola GPS coordinates and will fail badge assignment (zero-tolerance rule).',
        bulkExecuteBtn: 'Confirm & Apply',
        bulkExecutingBtn: 'Processing...',
        bulkResultSuccessPrefix: 'Successfully updated:',
        bulkResultFailedPrefix: 'Failed:',
        emailStatusPending: 'Sending...',
        emailStatusSent: 'Email sent',
        emailStatusFailed: 'Delivery failed',
        resendInviteEmailBtn: 'Resend email',
        resendingEmailBtn: 'Resending...',
        inviteSavedEmailSentToast: 'Invite created and automatic email sent!',
        inviteSavedEmailFailedWarning: 'Invite saved in database, but automatic email failed:',
        emailResentToast: 'Invite email resent successfully!',
        smtpNotConfiguredWarning: 'Email server (SMTP) is not configured in this environment. Set SMTP_HOST, SMTP_USER, and SMTP_PASS to enable real delivery.',
        twoFactorActiveBadge: '2FA Active',
        twoFactorPendingBadge: '2FA Pending',
        lockTwoFactorBtn: 'Lock 2FA',
        resetTwoFactorBtn: 'Reset 2FA',
        twoFactorResetToast: 'Member 2FA reset. Re-enrollment will be required on next sign-in.',
        twoFactorLockedToast: '2FA session locked. Enter a code to continue.',
        twoFactorSetupBadge: 'MANDATORY SECURITY · ENABLE 2FA',
        twoFactorSetupTitle: 'Activate Two-Factor Authentication (2FA)',
        twoFactorSetupDesc: 'Level 1 & Level 2 admin accounts require active TOTP before accessing the NHIMY Admin HQ.',
        twoFactorStep1Title: '1. Scan the QR code with your authenticator app',
        twoFactorStep1Desc: 'Use Google Authenticator, Authy, 1Password, or Microsoft Authenticator to scan below.',
        twoFactorStep2Title: '2. Confirm the 6-digit code',
        twoFactorStep2Desc: 'Enter the current 6-digit code generated by your app to complete activation.',
        twoFactorManualKeyLabel: 'Manual key (Base32):',
        twoFactorCopyKeyBtn: 'Copy key',
        twoFactorVerifyBadge: 'MANDATORY SECURITY · 2FA CHECK',
        twoFactorVerifyTitle: 'Two-Factor Verification (2FA)',
        twoFactorVerifyDesc: 'Enter the 6-digit code from your authenticator app to unlock this admin session.',
        twoFactorCodeLabel: '6-digit code (TOTP)',
        twoFactorCodePlaceholder: '000000',
        twoFactorActivateBtn: 'Enable 2FA & Enter Panel',
        twoFactorVerifyBtn: 'Verify 2FA Code',
        twoFactorVerifyingBtn: 'Verifying...',
        twoFactorLoadingMsg: 'Checking account 2FA status...',
        twoFactorRetryQrBtn: 'Regenerate QR Code',
        cmdTriggerBtn: 'Quick search',
        cmdTitle: 'Universal Search · Admin HQ',
        cmdPlaceholder: 'Search entity, province, category, tourist, report, or tab...',
        cmdNoResults: 'No matching results in loaded records.',
        cmdGroupTabs: 'Tabs & Shortcuts',
        cmdGroupEntities: 'Entities',
        cmdGroupTourists: 'Tourists',
        cmdGroupReports: 'Reports / Moderation',
        cmdKeyboardHint: '↑↓ Navigate · Enter Open · Esc Close',
        cmdTouristPrivacyNote: 'Tourists matched by name, country, or UID (for privacy, emails stay isolated outside listable profiles).',
        cmdTeamShortcut: 'NHIMY Team & Audit (Level 1)',
        cmdPartnersShortcut: 'Official Partners (Multi-Group)',
        touristQuickViewTitle: 'Real Tourist Profile',
        touristVisitsLabel: 'Completed visits',
        touristCountryLabel: 'Country',
        touristLanguageLabel: 'Language',
        touristCreatedLabel: 'Registered on',
        touristGpsSharingLabel: 'GPS sharing',
        trustScoreLabel: 'Trust Score',
        trustScoreSortDefault: 'Sort: Default',
        trustScoreSortAsc: 'Lowest Trust Score (priority)',
        trustScoreSortDesc: 'Highest Trust Score',
        trustBandExcellent: 'Excellent',
        trustBandGood: 'Good',
        trustBandAttention: 'Attention',
        trustBandPriority: 'Priority',
        trustNoDataBadge: 'N/A · No data',
        trustRedistributedNote: 'Weight redistributed proportionally',
        trustModalTitle: 'Trust Score Breakdown (100% Real)',
        trustFormulaSummary: 'Weighted average across pillars with real data, minus transparent moderation report penalties (capped at -45 pts).',
        trustPillarCompleteness: 'Profile Completeness',
        trustPillarResponse: 'Average Response Time',
        trustPillarReviews: 'Verified Reviews',
        trustCheckCover: 'Cover photo',
        trustCheckVideo: 'Promo video',
        trustCheckDesc: 'Public description (≥20 chars)',
        trustCheckPrice: 'Base price (> 0 AOA)',
        trustCheckCatalog: 'Real catalog items',
        trustCheckGps: 'Valid Angola GPS',
        trustPenaltyHeading: 'Moderation Report Penalties',
        trustOpenReportsLabel: 'Open / under review (-10 pts each)',
        trustConfirmedReportsLabel: 'Confirmed / resolved (-15 pts each)',
        trustDismissedReportsLabel: 'Dismissed (0 pts)',
        trustConfidenceLabel: 'Volume confidence factor',
        trustResponseAvgPrefix: 'Real average:',
        trustBaseScoreLabel: 'Weighted base score',
        trustPenaltyAppliedLabel: 'Penalty applied',
        trustFinalScoreLabel: 'Final Trust Score',
        trustPillarsRatioPrefix: 'Pillars with data:',
        chartTitle: 'Real Temporal Evolution',
        chartSubtitle: 'Real daily counts from Firestore timestamps (zero estimates).',
        chartPeriodWeek: 'Week (7d)',
        chartPeriodMonth: 'Month (30d)',
        chartSeriesEntities: 'Entities created',
        chartSeriesTourists: 'Tourists registered',
        chartSeriesVerifications: 'Verifications / badges',
        chartEmptyPeriod: 'No new records found in this period.',
        chartSourceAuditNote: 'Verifications source: real adminAuditLogs entries (Level 1).',
        chartSourceEntityNote: 'Verifications source: active/approved entities by updatedAt (full audit log is Level 1-only).',
        twoFactorLevelNote: 'Required by server & Firestore rules for Level 1 and Level 2.',
      },
      partnersAdmin: {
        sectionTitle: 'Official Partners Management (Multi-Group)',
        sectionSubtitle:
          'Manage partner groups and control logos, cooperation labels, and links shown in the Institutional Cooperation section on the public portal.',
        nhimyOnlyNotice:
          'Exclusive to the NHIMY team — entities and tourists have zero access. Saved changes reflect immediately on the public portal.',
        groupsManagerTitle: 'Partner Groups',
        restoreSuggestedGroupsBtn: 'Load 4 Default Groups',
        addGroupTitle: 'Create New Group',
        groupNamePtLabel: 'Group Name (PT) *',
        groupNameEnLabel: 'Group Name (EN)',
        groupNameFrLabel: 'Group Name (FR)',
        groupNamePtPlaceholder: 'e.g. Institutional, National, Sponsors...',
        createGroupBtn: 'Create Group',
        renameGroupBtn: 'Rename',
        saveGroupBtn: 'Save',
        deleteGroupBtn: 'Delete Group',
        groupCreatedToast: 'Partner group created.',
        groupRenamedToast: 'Partner group updated.',
        groupDeletedToast: 'Partner group removed.',
        defaultsRestoredToast: 'Default suggested groups added.',
        deleteGroupWarnTitle: 'Warning: this group contains linked partners',
        deleteGroupWarnBodyPrefix: 'There are',
        deleteGroupWarnBodySuffix:
          'partner(s) assigned to this group. Choose whether to move them to another group or confirm permanent deletion.',
        deleteGroupEmptyConfirm: 'Confirm removal of this empty group?',
        movePartnersToLabel: 'Move partners to:',
        moveAndDeleteBtn: 'Move Partners & Delete Group',
        deleteAllInGroupBtn: 'Delete Group & All Linked Partners',
        addPartnerTitle: 'Add New Partner',
        editPartnerTitle: 'Edit Partner',
        partnerNameLabel: 'Partner Name *',
        partnerNamePlaceholder: 'e.g. TAAG Angola Airlines',
        partnerGroupLabel: 'Group *',
        partnerLogoLabel: 'Logo / Photo (Mandatory) *',
        partnerLogoUploadBtn: 'Upload Logo',
        partnerLogoUploading: 'Optimizing image...',
        partnerLogoUrlPlaceholder: 'Or paste logo URL https://...',
        partnerLogoRuleHint: 'Mandatory: no partner ever appears publicly without a valid logo.',
        partnerWebsiteLabel: 'Website Link (Optional)',
        partnerWebsitePlaceholder: 'https://www.partner.ao',
        partnerDescPtLabel: 'Cooperation Type / Description (PT) *',
        partnerDescEnLabel: 'Description (EN)',
        partnerDescFrLabel: 'Description (FR)',
        partnerDescPlaceholder: 'e.g. Institutional Support, Air Connectivity...',
        partnerActiveCheckbox: 'Active partnership (visible on public portal)',
        createPartnerBtn: 'Add Partner',
        savePartnerBtn: 'Save Changes',
        cancelEditPartnerBtn: 'Cancel Edit',
        partnerCreatedToast: 'Partner added successfully.',
        partnerUpdatedToast: 'Partner updated successfully.',
        partnerDeletedToast: 'Partner removed.',
        partnerActivatedToast: 'Partner activated on public portal.',
        partnerPausedToast: 'Partnership paused (hidden from public portal).',
        partnerReorderedToast: 'Partner order updated in group.',
        activeStatusBadge: 'Active',
        pausedStatusBadge: 'Paused',
        pauseBtn: 'Pause',
        activateBtn: 'Activate',
        moveUpTitle: 'Move up',
        moveDownTitle: 'Move down',
        dragHint: 'Drag up/down or use the arrows to reorder within this group',
        noPartnersInGroup:
          'No partners in this group yet. Groups without active partners remain hidden on the public portal.',
        confirmDeletePartnerPrompt: 'Are you sure you want to remove this partner?',
        publicVisibleTag: 'Visible publicly',
        publicHiddenTag: 'Hidden publicly (0 active)',
      },
      chat: {
        removeAttachmentAria: 'Remove attachment',
      },
      payments: {
        sectionTitle: 'Payment Methods Accepted by this Operator',
        sectionSubtitle: 'Configuration set directly by the entity.',
        directSettlementRule:
          'Direct payment to the operator — NHIMY never processes, holds, or touches money.',
        zeroBankCollectionBadge: 'No card or bank credentials collected on platform',
        methodLabel: 'Preferred method to arrange with the operator',
        chooseMethodPrompt: 'Choose how you plan to pay the operator directly:',
        entityConfiguredOnlyHint: 'Only methods enabled by this specific operator are shown.',
        noMethodsConfigured: 'Payment arranged directly on site with the operator.',
        instructionsLabel: 'Operator Instructions (no banking credentials)',
        instructionsSecurityHint:
          'Describe general terms only (e.g. "POS terminal and Multicaixa Express at reception"). Never request card numbers, CVV, or bank PINs.',
        cardWarningBlocked:
          'Card-like numeric sequence blocked for security. Describe accepted payment modes only.',
        sendProofViaChatBtn: 'Send Proof via Chat',
        paymentChosenLabel: 'Selected payment:',
        selectedMethodConfirmNote:
          'Settlement happens directly with the operator. Send your proof in direct chat if needed.',
        activeMethodsCountSuffix: 'active methods shown publicly',
        labelMulticaixa: 'Multicaixa Express',
        labelTpa: 'POS Terminal (On-site)',
        labelVisa: 'Visa Card (In-person)',
        labelMastercard: 'Mastercard (In-person)',
        labelTransfer: 'Bank Transfer',
        labelLocal: 'Pay on Arrival',
      },
      booking: {
        serviceLabel: 'Service / Experience',
        checkInLabel: 'Start Date',
        checkOutLabel: 'End Date',
        estimatedTotalLabel: 'Estimated Total (AOA)',
        submitRequestBtn: 'Send Direct Booking Request',
        submittingBtn: 'Saving request...',
        demoNoticeTitle: 'Interactive Payment Preview',
        demoNoticeDesc:
          'This card is an illustrative sample. For live registered operators, requests are persisted for direct confirmation and receipt sharing via chat.',
        loginTouristRequired:
          'To submit a live booking request and share payment receipts, sign in with your Tourist account.',
        openTouristAreaBtn: 'Sign In / Tourist Area',
        successTitle: 'Booking Request Saved!',
        successDesc:
          'The operator received your request with your chosen payment method. Payment is arranged directly with the operator — never on NHIMY.',
        sendProofChatBtn: 'Send Receipt via Direct Chat',
        viewBookingsBtn: 'View My Bookings',
        cancelBookingBtn: 'Cancel Request',
        markCompletedBtn: 'Mark as Completed',
        statusCompleted: 'Completed',
        completedUnlockedReviewNote:
          'Trip completed — you can now submit a verified criteria review.',
        completedVisitCountedNotice:
          'Booking completed and visit recorded on the tourist profile.',
        completedWithoutTouristSyncNotice:
          'Booking completed, but the tourist profile could not be synced for visit counting.',
        bookingOfflineError:
          'No internet connection. Reconnect to update the booking status.',
        bookingTimeoutError:
          'Weak or unstable connection. Booking update timed out — please try again.',
        bookingGenericError:
          'Could not update the booking status. Please try again.',
      },
      reviews: {
        sectionTitle: 'Real Criteria-Based Reviews',
        realDataOnlyNote: 'Averages are strictly computed from completed bookings.',
        criteriaCleanliness: 'Cleanliness',
        criteriaService: 'Hospitality',
        criteriaLocation: 'Location',
        criteriaValue: 'Fair Price',
        overallScoreLabel: 'Real Average Score',
        reviewsCountLabel: 'verified reviews',
        verifiedCompletedBookingPill: 'Completed & Verified Booking',
        noReviewsYetTitle: 'No real reviews submitted yet',
        noReviewsYetDesc:
          'Scores and comments only appear after travelers with a confirmed and completed booking review this operator.',
        onlyCompletedCanReviewNote:
          'Anti-fraud rule: only travelers who completed a confirmed booking here may review.',
        writeReviewTitle: 'Review Completed Experience',
        alreadyReviewedBadge: 'Verified review published',
        entityReplyBadge: 'Operator Reply',
        submitCriteriaBtn: 'Publish Verified Review',
        commentPlaceholder:
          'Share your real experience on cleanliness, hospitality, location, and value...',
        eligibleBookingSelectLabel: 'Completed booking to review:',
      },
    },
  },
  fr: {
    common: {
      close: 'Fermer',
      refresh: 'Actualiser',
      loading: 'Chargement...',
      online: 'En ligne',
      offline: 'Hors ligne',
      weakNetwork: 'Réseau Faible',
      angolaOfficial: 'Angola Officiel',
      verifiedBadge: 'Badge Vérifié',
      translatingShort: 'Traduction...',
      yes: 'Oui',
      no: 'Non',
      save: 'Enregistrer',
      cancel: 'Annuler',
      remove: 'Supprimer',
      edit: 'Modifier',
      add: 'Ajouter',
      back: 'Retour',
      error: 'Erreur',
      or: 'ou',
      defaultEntityName: 'Établissement NHIMY',
      defaultTouristName: 'Touriste NHIMY',
      defaultOwnerName: 'Propriétaire NHIMY',
      noneYet: 'Aucun',
      noPhotoShort: 'Sans photo',
      photoShort: 'Photo',
    },
    bookingModal: {
      titleRestaurant: 'Menu & Réservation de Table',
      titleBooking: 'Demande de Réservation',
      certifiedOperator: 'Opérateur Touristique Certifié',
      directNegotiationTitle: 'Négociation Directe :',
      directNegotiationDesc:
        'La demande est envoyée directement à l’opérateur sans frais cachés ni intermédiaire bancaire.',
      phaseNote:
        'Le moteur complet de réservations, calendrier et émission de reçus sera activé dans la phase dédiée.',
      understoodBtn: 'Compris',
    },
    gps: {
      mapsQuotaBanner:
        'Alerte Quota Google Maps (Démo) : Limite atteinte. La carte vectorielle hors ligne NHIMY prend le relais automatiquement avec itinéraires et repères.',
      mapsQuotaHowToFix: 'Résoudre le quota →',
      permissionPromptTitle: 'Activer votre position (optionnel)',
      onlineBadge: 'En ligne',
      weakModeBadge: 'Mode Réseau Faible',
      offlineBadge: 'Hors ligne',
      activeCoordsPrefix: 'Coordonnées actives :',
      permissionHint:
        'Si vous choisissez « Oui », votre point bleu (« Vous êtes ici ») s’affiche pour distances et trajets. Si « Non », choisissez une province ou zone manuellement — tout reste fonctionnel.',
      locatingBtn: 'Localisation...',
      yesUseGpsBtn: 'Oui, utiliser mon GPS',
      turnOffGpsBtn: 'Désactiver GPS',
      noChooseZoneBtn: 'Non, choisir zone',
      weakModeBtnTitle: 'Activer le mode léger pour zones à faible réseau',
      weakModeActiveLabel: 'Réseau Faible : ON',
      lightModeLabel: 'Mode Léger',
      provinceFieldLabel: 'Province',
      zoneFieldLabel: 'Zone / Quartier / Point de repère',
      zonePlaceholder: 'Ex : Praia Morena, Baía Azul, Marginal...',
      confirmManualZoneBtn: 'Confirmer la Zone Manuelle',
      youAreHere: 'Vous êtes ici',
      youAreHereGpsPrefix: 'Vous êtes ici (GPS ±',
      bearingLabel: 'Cap',
      linearDistanceLabel: 'Distance à vol d’oiseau :',
      estimateLabel: 'Estimation :',
      clickVectorMapHint: 'Cliquez sur la carte vectorielle hors ligne pour replacer le repère',
      centerLabel: 'Centre :',
      cachedPinsLabel: 'repère(s) en cache',
      offlineVectorTitle: 'Mode Hors Ligne — Carte Vectorielle',
      quotaVectorTitle: 'Quota Maps Atteint — Carte Vectorielle',
      lowBandwidthVectorTitle: 'Mode Économie de Données (Réseau Faible)',
      defaultVectorTitle: 'Carte Vectorielle Hors Ligne NHIMY',
      dragPinToDoor: 'Déplacer sur la porte',
      gpsRouteDirectionsPrefix: 'GPS - Itinéraire :',
      mapsRoutesTitle: 'Carte GPS & Itinéraires en Angola',
      verifiedCoordsBadge: 'Coordonnées certifiées',
      liveLocationActive: 'Position en direct active',
      pendingLocationBadge: 'Position en attente',
      pendingLocationEntityNotice:
        'Cet établissement n’a pas encore de coordonnées GPS valides à l’entrée. L’itinéraire exact et la carte publique restent masqués.',
      byCar: 'En Voiture',
      onFoot: 'À Pied',
      googleMapsRouteLabel: 'Itinéraire Google Maps',
      offlineHaversineLabel: 'Calcul Hors Ligne / Haversine',
      enableGpsHint:
        'Activez votre GPS ou sélectionnez une zone ci-dessous pour calculer la distance réelle.',
      stepByStepTitle: 'Instructions principales étape par étape',
      exactCoordsTitle: 'Coordonnées Exactes',
      saveOfflinePackBtn: 'Enregistrer la carte hors ligne de cette province',
      openInGoogleMapsBtn: 'Ouvrir dans Google Maps',
      manualZoneLabel: 'Zone Manuelle',
      fromLabel: 'Depuis :',
      enableGpsOrZoneBelow: 'activez le GPS ou choisissez la zone ci-dessous',
      optionalWorksOfflineHint: 'Optionnel — fonctionne aussi avec choix manuel ou hors ligne.',
      pinVerifiedLabel: 'NHIMY Vérifié',
    },
    offlinePacks: {
      title: 'Cartes Hors Ligne par Province',
      savedCountSuffix: 'pack(s) enregistré(s) sur l’appareil',
      desc: 'Téléchargez la carte vectorielle et les repères certifiés de chaque province avec internet. Le GPS du téléphone continue de fonctionner même sans réseau.',
      localsSuffix: 'lieux',
      capitalLabel: 'Capitale :',
      updateBtn: 'Mettre à jour',
      removeBtn: 'Supprimer le pack',
      savingBtn: 'Enregistrement...',
      downloadBtn: 'Télécharger',
      downloadedBadge: 'Enregistré hors ligne',
      savedPackFeedback: 'Pack hors ligne enregistré :',
      searchPlaceholder: 'Rechercher une province ou capitale (ex : Huíla, Cazombo)...',
      clearSearchBtn: 'Effacer le filtre',
      showingProvincesSuffix: 'provinces',
      noProvincesFound: 'Aucune province ne correspond à votre recherche.',
      networkErrorOffline:
        'Pas de connexion Internet. Activez le Wi-Fi ou les données mobiles pour télécharger ou mettre à jour ce pack.',
      networkErrorTimeout:
        'La connexion est faible ou instable et le téléchargement a expiré. Réessayez.',
      storageQuotaError:
        'Stockage hors ligne plein sur cet appareil. Supprimez un ancien pack et réessayez.',
      genericPackError:
        'Impossible d’enregistrer ou de supprimer ce pack hors ligne. Vérifiez votre connexion.',
      retryBtn: 'Réessayer',
    },
    pwa: {
      installedBadge: 'App NHIMY installée pour usage hors ligne',
      installTitle: 'Installer NHIMY Turismo sur mobile',
      installBtn: 'Installer l’App',
      installMobileTitle: 'Installer NHIMY sur Mobile (Accès Hors Ligne)',
      iosTitle: 'Installer sur iPhone / iPad',
      iosDesc: 'Pour utiliser cartes et packs de provinces sans internet sous Safari :',
      iosStep1: '1. Touchez le bouton Partager dans la barre inférieure.',
      iosStep2: '2. Choisissez Sur l’écran d’accueil.',
      understoodBtn: 'Compris',
    },
    categoryModule: {
      defaultDuration: '4 heures',
      hotelOptBreakfast: 'Petit-déjeuner inclus',
      hotelOptPool: 'Piscine',
      hotelOptTransfer: 'Navette / Transfert',
      hotelOptGuide: 'Guide interne de l’hôtel',
      houseModeLabel: 'Mode de Location',
      houseModeFull: 'Maison Complète',
      houseModeRooms: 'Chambres Individuelles',
      houseModeBoth: 'Maison Complète ou Chambres',
      houseAmenitiesLabel: 'Équipements (séparés par des virgules)',
      houseAmenitiesPlaceholder: 'Wi-Fi, Climatisation, Piscine, Groupe électrogène',
      houseSmokingLabel: 'Fumeurs Acceptés',
      housePetsLabel: 'Animaux Acceptés',
      guideAgeLabel: 'Âge',
      guideLanguagesLabel: 'Langues (séparées par des virgules)',
      guideLanguagesPlaceholder: 'Portugais, Anglais, Français',
      guideZonesLabel: 'Zones Couvertes (séparées par des virgules)',
      guideZonesPlaceholder: 'Île de Mussulo, Kissama, Miradouro da Lua',
      restaurantDishNameLabel: 'Nom du Plat du Jour',
      restaurantDishNamePlaceholder: 'Ex : Mufete de Poisson Grillé avec Banane Plantain',
      restaurantHoursLabel: 'Disponible jusqu’à / Horaires d’ouverture',
      restaurantPublishDishBtn: 'Publier le Plat du Jour',
      gpsCurrentBtn: 'GPS actuel',
      geocodeBtn: 'Géocoder',
      gpsStartInputPlaceholder: 'Lieu de départ',
      gpsEndInputPlaceholder: 'Destination',
      excursionGpsBadge: 'Point GPS de l’Excursion',
      entityPinShortLabel: 'Repère Établissement',
      excursionPinShortLabel: 'Point d’excursion',
      emptyCatalogNotice: 'Aucun élément enregistré dans ce module. Cliquez sur « Ajouter un Élément ».',
      videoBadge: 'Vidéo',
      editItemBtn: 'Modifier',
      editingBannerTitle: 'Modification de l’élément :',
      saveItemEditBtn: 'Enregistrer les Modifications',
      cancelEditBtn: 'Annuler',
    },
    errors: {
      generic: 'Impossible de terminer l’opération. Veuillez réessayer.',
      authInvalidCredential: 'E-mail ou mot de passe incorrect.',
      authTooManyRequests: 'Trop de tentatives. Patientez quelques minutes.',
      authEmailInUse: 'Cet e-mail est déjà associé à un autre compte.',
      authWeakPassword: 'Le mot de passe doit contenir au moins 6 caractères.',
      authInvalidEmail: 'Format d’e-mail invalide.',
      authNetworkFailed: 'Erreur de connexion réseau. Vérifiez votre accès internet.',
      authPopupClosed: 'Fenêtre Google fermée avant la fin de la connexion.',
      authWrongCurrentPassword: 'Le mot de passe actuel est incorrect.',
      authNoEmailUser: 'Ce compte n’utilise pas de mot de passe local.',
      emailNotVerifiedYet: 'L’e-mail apparaît encore comme non vérifié.',
      invalidImageFile: 'Image JPG, PNG ou WebP invalide ou trop volumineuse.',
      invalidAttachmentFile: 'Seuls les fichiers JPG, PNG, WebP ou PDF sont autorisés.',
      pdfTooLarge: 'Le PDF dépasse la limite de 260 Ko pour l’envoi direct.',
      imageTooLarge: 'L’image reste trop lourde même après compression.',
      fileReadFailed: 'Échec de la lecture du fichier sélectionné.',
      gpsUnsupported: 'Cet appareil ne prend pas en charge la géolocalisation GPS.',
      gpsDenied: 'Autorisation GPS refusée. Vous pouvez choisir la province ou zone manuellement.',
      gpsUnavailable: 'Signal GPS indisponible pour le moment. Utilisez la sélection manuelle.',
      gpsEntityFetchFail: 'Impossible de récupérer le GPS actuel de l’appareil.',
      geocodeEmptyAddress: 'Saisissez une adresse, municipalité ou point de repère.',
      geocodeQuotaExceeded: 'Quota de géocodage atteint. Utilisez le repère manuel sur la carte.',
      geocodeFailed: 'Impossible de convertir cette adresse en coordonnées.',
      coordsOutsideAngola: 'Coordonnées en dehors de la zone valide de l’Angola.',
      missingDoorPhoto:
        'Une photo réelle de la porte est obligatoire avant la publication publique. Ajoutez la photo d’entrée (URL ou envoi) pour publier.',
      gpsAdminConfirmationRequired:
        'Les coordonnées GPS sont enregistrées en attente de confirmation par l’Admin. La publication publique aura lieu après validation.',
      rejectionReasonRequired:
        'Indiquez un motif clair de rejet (minimum 3 caractères). Ce motif sera journalisé et affiché à l’entité.',
      invalidAngolaNif:
        'NIF angolais invalide. Utilisez 10 chiffres pour une entreprise ou 14 caractères (BI) pour une personne physique.',
      alvaraExpiredBadgeBlocked:
        'Impossible d’activer ou conserver le label avec une licence/SIGTUR expirée. Renouvelez la date ou enregistrez une dispense justifiée.',
      alvaraExemptionReasonRequired:
        'Pour marquer la licence comme « Non applicable », indiquez une justification (min. 3 caractères) pour le journal d’audit.',
      complianceDocInvalidType: 'Format invalide. Utilisez PDF, JPG, PNG ou WebP.',
      complianceDocTooLarge: 'Le document dépasse la limite de 10 Mo.',
      complianceDocUnauthorized:
        'Accès refusé à ce document restreint. Seul le propriétaire ou un Admin autorisé (Niveau 1/2 avec claims) peut l’ouvrir.',
      complianceDocReadFailed: 'Impossible de charger le document restreint.',
      nationalityRequired: 'Sélectionnez votre nationalité dans la liste.',
      nationalityOtherRequired: 'Indiquez votre pays de nationalité (min. 2 caractères).',
      reviewExistenceRequired: 'Indiquez si le lieu existait réellement (Oui ou Non).',
      reviewNightsRequired: 'Indiquez le nombre de nuits passées.',
      offlineIndexedDbUnavailable: 'IndexedDB indisponible sur ce navigateur.',
      offlineOpenError: 'Erreur d’ouverture du stockage hors ligne.',
      offlineReadError: 'Erreur de lecture des packs hors ligne.',
      offlineInvalidProvince: 'Province invalide pour le pack hors ligne.',
      offlineSaveError: 'Échec d’enregistrement de la carte hors ligne.',
      offlineDeleteError: 'Échec de suppression du pack hors ligne.',
      adminLevel1Or2Required: 'Action réservée au Niveau 1 ou Niveau 2.',
      adminLevel1Only: 'Action strictement réservée au Propriétaire (Niveau 1).',
      adminPasswordChangeFail: 'Impossible de modifier le mot de passe. Vérifiez l’actuel.',
      adminInviteMissingFields: 'Renseignez l’e-mail et le nom du membre.',
      chatEmptyMessage: 'Écrivez un message ou joignez un fichier avant d’envoyer.',
      chatIncompleteProfile: 'Complétez nom, photo, pays et langue avant d’ouvrir le chat.',
      sosEmptyNoteAndPositionFail: 'Aucune coordonnée ni note disponible à copier.',
      bookingPaymentRequired: 'Sélectionnez un moyen de paiement accepté par cet établissement.',
      bookingCardNumbersBlocked:
        'Sécurité NHIMY : Ne saisissez jamais de numéros de carte, CVV ou données bancaires dans les instructions.',
      reviewIncompleteComment: 'Rédigez un commentaire d’au moins 3 caractères.',
      reviewAlreadySubmitted: 'Vous avez déjà publié un avis pour cette réservation terminée.',
      adminCreateEntityEmailRequired: 'Saisissez un e-mail valide pour le compte de cette entité.',
      adminCreateEntityPasswordWeak: 'Le mot de passe initial doit comporter au moins 6 caractères.',
      adminEntityAuthEmailInUse: 'Cet e-mail existe déjà dans Firebase Auth. Utilisez un autre e-mail.',
      partnerGroupNameRequired: 'Saisissez le nom du groupe en portugais.',
      partnerNameRequired: 'Saisissez le nom du partenaire.',
      partnerLogoRequired: 'Le logo/photo du partenaire est obligatoire.',
      partnerDescRequired: 'Saisissez la description de la coopération.',
      partnerWebsiteInvalid: 'Lien du site invalide. Utilisez https://...',
      partnerGroupHasPartners: 'Ce groupe contient encore des partenaires. Choisissez comment procéder avant de supprimer.',
      targetPartnerGroupRequired: 'Sélectionnez un groupe de destination valide.',
      receiptUrlInvalid: 'URL du justificatif invalide. Utilisez https://... ou laissez vide.',
      entityPaymentMethodMinOne: 'Sélectionnez au moins 1 moyen de paiement accepté avant d’enregistrer.',
      entityNameRequired: 'Le nom de l’entité est obligatoire.',
      bulkEmptySelection: 'Sélectionnez au moins une entité avant de lancer une action groupée.',
      bulkBadgeConfirmRequired: 'Confirmez la vérification réelle / contrat valide avant d’attribuer le label en masse.',
      twoFactorInvalidCode: 'Code 2FA invalide ou expiré. Saisissez les 6 chiffres actuels de votre application.',
      twoFactorCodeAlreadyUsed: 'Ce code à 6 chiffres a déjà été utilisé. Attendez le cycle de 30 secondes suivant.',
      twoFactorSetupRequired: 'L’activation 2FA obligatoire est incomplète pour ce compte administrateur.',
      smtpNotConfigured: 'Les identifiants e-mail (SMTP_HOST, SMTP_USER, SMTP_PASS) ne sont pas configurés sur le serveur.',
      inviteEmailSendFailed: 'Échec de l’envoi de l’e-mail d’invitation via le serveur SMTP.',
      mediaUploadEmptyFile: 'Le fichier sélectionné est vide.',
      mediaUploadInvalidImageType: 'Format d’image invalide. Utilisez JPG, PNG ou WebP.',
      mediaUploadInvalidVideoType: 'Format vidéo invalide. Utilisez MP4, WebM ou MOV.',
      mediaUploadImageTooLarge: 'L’image dépasse la limite maximale de 8 Mo.',
      mediaUploadVideoTooLarge: 'La vidéo dépasse la limite maximale de 50 Mo.',
      mediaUploadOffline: 'Vous êtes hors ligne. Reconnectez-vous pour téléverser.',
      mediaUploadCancelled: 'Téléversement annulé.',
      mediaUploadTimeout: 'Le téléversement a expiré (connexion lente ou instable). Réessayez.',
      mediaUploadQuotaExceeded: 'Quota de stockage dépassé. Contactez le support NHIMY.',
      mediaUploadUnauthorized: 'Autorisation refusée pour cette entité. Vérifiez votre compte et votre e-mail.',
      mediaUploadBucketUnavailable: 'Firebase Storage n’est pas encore activé sur ce projet. Vérifiez le bucket.',
      mediaUploadFailed: 'Impossible de terminer le téléversement. Réessayez.',
    },
    unifiedLogin: {
      badge: 'NHIMY TURISMO · CONNEXION UNIQUE',
      title: 'Se connecter à NHIMY',
      subtitle: 'Saisissez votre e-mail et mot de passe. Le système vous dirige automatiquement vers votre espace.',
      emailLabel: 'E-mail',
      passwordLabel: 'Mot de passe',
      signInBtn: 'Entrer',
      signingInBtn: 'Vérification en cours...',
      forgotLink: 'Mot de passe oublié',
      forgotTitle: 'Réinitialiser le Mot de Passe par E-mail',
      forgotDesc: 'Saisissez votre e-mail enregistré. Nous vous enverrons un lien sécurisé.',
      sendResetBtn: 'Envoyer le Lien de Réinitialisation',
      backToLoginBtn: 'Retour à la Connexion',
      registerTouristLink: 'Nouveau ici ? Créer un compte voyageur',
      registerTouristTitle: 'Créer un Compte Voyageur',
      registerTouristNote: 'Pour vos réservations, favoris, cartes hors ligne et avis vérifiés. Les établissements reçoivent leurs accès via l’équipe NHIMY.',
      fullNameLabel: 'Nom Complet',
      createTouristAccountBtn: 'Créer le Compte & Vérifier l’E-mail',
      googleBtn: 'Continuer avec Google',
      orDivider: 'ou',
      verifyEmailTitle: 'Confirmez votre e-mail pour continuer',
      verifyEmailDesc: 'Un lien de confirmation a été envoyé à votre adresse e-mail. Ouvrez-le puis confirmez ci-dessous.',
      resendVerifyBtn: 'Renvoyer l’E-mail de Vérification',
      refreshVerifyBtn: 'J’ai confirmé mon e-mail',
      verifySentMsg: 'E-mail de vérification envoyé.',
      resetSentMsg: 'Lien sécurisé envoyé. Vérifiez votre boîte de réception et vos spams.',
      detectingRoleMsg: 'Redirection vers votre espace...',
    },
    ext: {
      hero: {
        tagBeachCoast: 'Plage & Côte Atlantique',
        tagNatureWaterfalls: 'Nature & Chutes d’Eau',
        tagMountainsViewpoints: 'Montagnes & Belvédères',
        tagDesertCoast: 'Désert Millénaire & Côte',
        tagWorldHeritage: 'Patrimoine Mondial UNESCO',
        pillMussulo: 'Mussulo',
        pillKalandula: 'Kalandula',
        pillSerraLeba: 'Serra da Leba',
        pillTundavala: 'Faille de Tundavala',
        pillDesertoNamibe: 'Désert du Namibe',
        pillBaiaAzul: 'Baía Azul',
        pillMbanzaKongo: 'Mbanza Kongo',
      },
      search: {
        verifiedSuffix: 'vérifiés',
        activeSuffix: 'actives',
        statProvinces: '21 Provinces',
        statCategories: '6 Catégories',
        statVerifiedSeal: 'Badge Audité',
      },
      categories: {
        exploreCta: 'Explorer',
      },
      provinces: {
        allRegionsFilter: 'Toutes',
        regionNorth: 'Nord',
        regionCenter: 'Centre',
        regionSouth: 'Sud',
        regionEast: 'Est',
        legalDivisionNote:
          '* Découpage administratif actualisé selon les 21 provinces officielles de l’Angola.',
        aboutProvinceTitle: 'À propos de la Province',
        highlightsTitle: 'Points Forts',
        verifiedOperatorsLabel: 'Opérateurs Labellisés :',
        verifiedCountSuffix: 'vérifiés',
        exploreInSearchBtn: 'Explorer dans la Recherche',
        exploreProvinceBtn: 'Explorer',
        changeProvinceLabel: 'Changer de Province :',
        provinceOfPrefix: 'Province de',
        regionPrefix: 'Région',
        hideDemoCards: 'Masquer les Cartes Démo',
        viewDemoCardsFormat: 'Voir Aperçu des 6 Cartes',
        operatorsInPrefix: 'Opérateurs à',
        noneYetTitle: 'Aucun opérateur labellisé encore enregistré à',
        noneYetDesc:
          'L’équipe NHIMY TURISMO mène des audits sur site des accès et licences dans cette province. Aucun faux établissement ni avis n’est inventé.',
        previewCardsCta: 'Aperçu du format officiel une fois audité',
        regionalCoverageBadge: 'Couverture Régionale',
        strictGpsBadge: 'Géolocalisation Stricte',
        inPrefix: 'à',
        gpsStrictNote:
          'Seuls les établissements aux coordonnées vérifiées en Angola s’affichent sur cette carte. Sans GPS exact, l’établissement reste en attente et masqué.',
        calcRouteToPrefix: 'Calculer l’Itinéraire vers',
        transparencyReviewsBadge: 'Transparence Absolue : Zéro faux avis toléré',
        gpsDoorAudited: 'GPS de Porte Audité',
        gpsLocationPending: 'Position en attente',
        rateNightLabel: 'Tarif / Nuit :',
        priceDayLabel: 'Tarif par Jour :',
        peopleSuffix: 'pers.',
        guideDailyRateLabel: 'Tarif Jour du Guide :',
        actionAsk: 'Demander',
        actionMenu: 'Menu',
        actionBook: 'Réserver',
        experienceValueLabel: 'Tarif de l’Expérience :',
        openingHoursLabel: 'Horaires :',
      },
      verified: {
        hidePreview: 'Masquer l’aperçu',
        nonNegotiableRuleTitle: 'Règle Stricte : Aucune donnée fictive',
        clickToPreviewCards: 'Cliquez pour voir le modèle de carte vérifiée',
        demoWarningText:
          'Avis de Démonstration : Ces cartes illustrent le modèle officiel du Badge NHIMY VÉRIFIÉ (coordonnées, photo d’entrée et repères). Ce ne sont pas des fiches actives.',
        backToRealEmptyState: 'Revenir à l’état réel (vide)',
        unitPerNight: 'par nuit',
        unitPerPerson: 'par personne',
      },
      testimonials: {
        pillConfirmedBookings: 'Réservations terminées uniquement',
        pillBankReceiptVerified: 'Justificatif envoyé par chat',
        pillZeroManipulated: 'Zéro avis fictif',
      },
      sponsors: {
        partner1Name: 'Ministère de la Culture et du Tourisme',
        partner1Note: 'Soutien Institutionnel',
        partner2Name: 'TAAG Lignes Aériennes d’Angola',
        partner2Note: 'Connectivité Aérienne',
        partner3Name: 'Association des Hôtels d’Angola',
        partner3Note: 'Secteur Hôtelier',
        partner4Name: 'Guides & Opérateurs Nationaux',
        partner4Note: 'Formation Locale',
        emptyTitle: 'Réseau de Partenaires Officiels en Mise à Jour',
        emptyDesc:
          'Les partenaires officiels actifs disposant d’un logo validé par l’équipe NHIMY apparaîtront ici classés par groupe.',
        visitSiteBtn: 'Visiter le site',
        partnersCountSuffix: 'partenaires',
        groupBadgePrefix: 'Partenaires',
      },
      footer: {
        platformCol: 'Plateforme',
        operatorsCol: 'Opérateurs',
        supportSafetyCol: 'Assistance & Sécurité',
        badgeCriteriaLink: 'Critères du Badge Vérifié',
        doorGpsAuditLink: 'Audit GPS de Porte d’Entrée',
        institutionalPartnersLink: 'Partenaires Institutionnels',
        travelerSupportLink: 'Assistance Voyageur NHIMY',
        madeWithPrideAngola: 'Conçu avec fierté en Angola',
        sosFabAriaLabel: 'Besoin d’aide ? Assistance Voyageur NHIMY',
        sosFabLabel: 'BESOIN D’AIDE ? · ASSISTANCE NHIMY',
        portalUnifiedSubtitle: 'Portail Unifié du Tourisme en Angola',
      },
      modals: {
        guideFluentDesc:
          'Guides parlant portugais, anglais, français et langues nationales de l’arrivée à l’aéroport jusqu’au retour.',
        guideAll21ProvincesNote: 'Disponibles pour des circuits dans les 21 provinces de l’Angola.',
        joinHeadline:
          'Sur NHIMY TURISMO, aucun établissement n’entre sans vérification physique. Voici les 3 étapes officielles :',
        joinCommercialContactLabel: 'Contact Commercial :',
      },
      sos: {
        centralTeamLabel: 'Équipe Centrale Admin NHIMY (Appui et Coordination)',
        activeBookingTag: '(Réservation Active)',
        centerTag: '(Centre)',
        gpsActiveTag: 'GPS actif',
        manualZoneTag: 'Zone Manuelle',
        msgSentWithAccuracy:
          'Position envoyée avec succès au contact sélectionné et à l’équipe NHIMY (précision GPS ±',
        msgSentManual: 'Position manuelle envoyée au contact sélectionné et à l’équipe NHIMY.',
        msgQueuedOfflinePrefix: 'Hors ligne actuellement : alerte SOS (',
        msgQueuedOfflineSuffix: ') enregistrée localement et sera transmise dès le retour du réseau.',
        gpsUpdatedSuccess: 'Position GPS actualisée.',
        copiedSuccess: 'Résumé SOS avec coordonnées copié pour WhatsApp/SMS.',
        copyFallbackMsg: 'Copie automatique impossible. Utilisez le texte affiché.',
        modalTitle: 'Envoyer Position d’Urgence / Assistance',
        modalSubtitle: 'NHIMY Turismo · Envoi direct au Guide/Établissement et Équipe Admin',
        securityTransparencyBanner:
          'Sécurité et transparence : Votre position est transmise directement à l’équipe NHIMY et à votre contact choisi. Les numéros nationaux d’urgence ne s’affichent qu’après confirmation officielle.',
        currentPositionLabel: 'Position Actuelle à Envoyer',
        gettingGpsBtn: 'Acquisition GPS...',
        updateMyGpsBtn: 'Actualiser mon GPS',
        offlineQueueNotice:
          'Hors ligne : votre alerte reste sauvegardée sur l’appareil et s’envoie dès le retour du réseau.',
        targetLabel: 'Guide / Établissement en contact (en plus de NHIMY)',
        noteLabel: 'Note brève sur la situation (optionnel)',
        notePlaceholder: 'Ex : Pneu crevé vers Serra da Leba, besoin d’aide rapide...',
        sendingBtn: 'Envoi de la position...',
        sendSosBtn: 'Envoyer la Position au Guide et à NHIMY',
        copySosBtn: 'Copier SOS',
        coordEmailLabel: 'E-mail de Coordination NHIMY',
        supportChatLabel: 'Chat d’Assistance NHIMY',
        supportChatChannel: 'Canal direct sur la plateforme',
        footerSecurityNote: 'Partage sécurisé enregistré dans le Panneau Admin NHIMY.',
        offlineQueuedCountBadge: 'alerte(s) SOS en file hors ligne',
        syncOfflineQueuedToast: 'alerte(s) SOS synchronisée(s) vers l’équipe NHIMY.',
        lifeRiskBannerTitle: 'AVERTISSEMENT OBLIGATOIRE — EN CAS DE DANGER DE MORT',
        lifeRiskBannerBody:
          'En cas de danger vital, contactez aussi immédiatement les services d’urgence publics officiels de l’Angola. Les numéros nationaux d’urgence ne seront publiés ici qu’après confirmation des sources officielles actuelles.',
        nearbyHealthTitle: 'Établissements de Santé Vérifiés les Plus Proches',
        nearbyHealthSubtitle:
          'Cliniques, hôpitaux et ambulances partenaires avec coordonnées GPS vérifiées.',
        noHealthPartnersYet:
          'Aucun partenaire Santé vérifié avec GPS proche n’est encore enregistré. Utilisez l’envoi direct au guide ou à l’équipe NHIMY ci-dessous.',
        previewPartnerBadge: 'Aperçu',
        verifiedPartnerBadge: 'Partenaire Vérifié',
        callClinicBtn: 'Appeler',
        noPhoneConfigured: 'Téléphone direct non renseigné',
        viewClinicProfileBtn: 'Voir Profil',
        chatClinicBtn: 'Chat',
        directionsGpsBtn: 'Itinéraire (GPS)',
        requestCareBtn: 'Demander des Soins',
        careRequestPanelTitle: 'Demander le Déplacement de la Clinique',
        careDirectPayDisclaimer:
          'Service payant convenu directement entre vous et la clinique partenaire — NHIMY ne traite jamais d’argent.',
        careShareGpsNote:
          'Votre position en temps réel (GPS ou zone manuelle) sera partagée directement avec cette clinique.',
        careTwoWayHint:
          'Après l’envoi : la clinique peut se déplacer jusqu’à votre GPS, ou vous pouvez vous y rendre via « Itinéraire (GPS) ».',
        careAlsoAlertGuideLabel:
          'Envoyer également l’alerte au guide/établissement sélectionné et à l’équipe NHIMY',
        careNoteLabel: 'Précision brève / repère sur place (optionnel)',
        careNotePlaceholder: 'Ex : Besoin de consultation à l’hôtel, chambre 204...',
        careSubmitBtn: 'Demander des Soins & Partager GPS',
        careSendingBtn: 'Envoi de la demande de soins...',
        careSentSuccessPrefix: 'Demande de soins + position envoyées à ',
        careQueuedOfflineMsg:
          'Hors ligne : la demande de soins est enregistrée localement et sera envoyée dès le retour du réseau.',
        cancelCareSelectionBtn: 'Annuler',
        careConsentCheckboxLabel:
          'Je consens expressément à partager ma position en temps réel (GPS ou zone choisie) avec cet établissement de Santé pour cette demande de soins.',
        careConsentRequiredError:
          'Pour votre sécurité et confidentialité, veuillez cocher votre consentement ci-dessus avant de partager votre position.',
      },
      entityPage: {
        dynamicFallbackDescription:
          'Établissement enregistré sur NHIMY TURISMO relié aux données en temps réel.',
        dynamicBasePriceUnit: 'par service',
        dynamicMonthLabel: 'Calendrier Actuel',
        gpsPendingLocationNotice:
          'Cet établissement est marqué « Position en attente » sur la carte publique tant que ses coordonnées GPS en Angola ne sont pas confirmées.',
        autoTranslatedBanner: 'Textes saisis par l’établissement adaptés à votre langue',
      },
      health: {
        subcatHospital: 'Hôpital / Clinique',
        subcatPharmacy: 'Pharmacie',
        subcatDentist: 'Dentiste',
        subcatOptician: 'Opticien',
        subcatAmbulance: 'Transport Médical / Ambulance',
        subcategoryLabel: 'Sous-catégorie Santé',
        specialtiesLabel: 'Spécialités Disponibles',
        emergency24hLabel: 'Urgences / Disponibilité 24h',
        nightDuty24hLabel: 'Garde de Nuit / 24h',
        deliveryAvailableLabel: 'Livraison à Domicile',
        opticalServicesLabel: 'Produits et Services Optiques',
        ambulanceVehicleLabel: 'Type de Véhicule Médical',
        ambulanceEquipmentLabel: 'Équipement à Bord',
        coverageZonesLabel: 'Zone de Couverture',
        pricePerCallLabel: 'Tarif par Intervention',
        pricePerKmLabel: 'Tarif par Km',
        openingHoursLabel: 'Horaires d’Ouverture',
        available24hBadge: 'Urgences 24h/24',
        noEmergencyBadge: 'Horaires normaux',
        nightDutyBadge: 'Garde de Nuit / 24h',
        standardHoursBadge: 'Horaires de jour',
        deliveryYesBadge: 'Livraison disponible',
        deliveryNoBadge: 'Retrait sur place',
        dentistCalendarHint: 'Sélectionnez une date disponible sur le calendrier ci-contre pour fixer votre rendez-vous dentaire.',
        scheduleAppointmentBtn: 'Prendre Rendez-vous',
        featuredServicesTitle: 'Services et Installations en Vedette',
        goldenRuleHealthNote: 'Règle d’Or : Les services sans photo ne sont pas mis en avant.',
        noFeaturedServicesYet: 'Aucun service avec photo n’est encore publié en vedette.',
        unitPerCall: 'par appel',
        unitPerService: 'par consultation',
        allSubcategoriesFilter: 'Toutes les sous-catégories Santé',
        panelHeading: 'Configuration Médicale & Services de Santé',
        panelSubtitle:
          'Gérez votre sous-catégorie, horaires, spécialités, garde de nuit, livraison à domicile ou flotte d’ambulances visibles publiquement.',
        saveHealthProfileBtn: 'Enregistrer les Données Santé',
        servicesCatalogHeading: 'Services, Consultations et Installations de Santé',
        commaSeparatedHint: 'Séparez plusieurs éléments par des virgules',
        specialtiesPlaceholder: 'Ex : Médecine Générale, Pédiatrie, Cardiologie, Soins Dentaires',
        opticalServicesPlaceholder: 'Ex : Examen de la vue, Lunettes de vue, Lentilles de contact',
        ambulanceVehiclePlaceholder: 'Ex : Ambulance Type B / USI Mobile 4x4',
        ambulanceEquipmentPlaceholder: 'Ex : Défibrillateur, Oxygène, Brancard hydraulique, Moniteur cardiaque',
        coverageZonesPlaceholder: 'Ex : Luanda, Talatona, Viana, Benguela',
        dentistPanelCalendarNote:
          'Les dates et créneaux pour les rendez-vous dentaires utilisent l’onglet Calendrier de ce panneau.',
        hiddenNoPhotoBadge: 'Sans photo — masqué de la vitrine publique',
        serviceEquipmentLabel: 'Équipement / Couverture ou détails techniques (optionnel)',
        serviceDurationHint: 'Ex : 30 min / 24h',
      },
      transportFuel: {
        serviceTypeLabel: 'Type de Service (Transports)',
        typeTransportExp: 'Transport / Expérience Touristique',
        typeFuelStation: 'Station-Service / Carburant',
        allSubtypesFilter: 'Tous (Transports & Carburant)',
        fuelTypesLabel: 'Carburants Disponibles',
        fuelGasolina: 'Essence',
        fuelGasoleo: 'Diesel / Gazole',
        fuelGpl: 'GPL / Gaz Auto',
        fuelEletrico: 'Recharge Électrique (EV)',
        customFuelLabel: 'Autres carburants / services (séparés par des virgules)',
        customFuelPlaceholder: 'Ex : AdBlue, Lubrifiants, Gonflage Pneus',
        open24hLabel: 'Ouvert 24h/24',
        open24hBadge: 'Ouvert 24h',
        regularHoursBadge: 'Horaires Normaux',
        openingHoursLabel: 'Horaires d’Ouverture',
        stationPhotoNote:
          'Règle d’Or : publiez toujours la photo de la station-service (Photo Principale / Entrée dans Page Publique & Médias et photo par service).',
        panelHeading: 'Configuration Transport ou Station-Service',
        panelSubtitle:
          'Définissez si votre établissement propose des transports/expériences ou une station-service, les carburants disponibles et les horaires (dont 24h/24).',
        saveFuelProfileBtn: 'Enregistrer Configuration Transport / Carburant',
        fuelCatalogHeading: 'Carburants, Pompes & Services de Station',
        fuelItemPlaceholder: 'Ex : Essence Sans Plomb 95 / Gazole Routier',
        fuelPriceHint: 'Tarif de référence (ex : par litre ou service)',
        servicesTitleFuel: 'Carburants & Services de Ravitaillement',
        verifiedFuelBadge: 'Station-Service Vérifiée',
        unitPerLiter: 'par litre / service',
        noFuelTypesHint: 'Disponibilité des carburants en cours de mise à jour',
      },
      entityPanel: {
        namePlaceholder: 'Ex : Hôtel Praia Morena',
        emailPlaceholder: 'nom@etablissement.ao',
        emailLabelSimple: 'E-mail',
        sosAlertsHeading: 'Alertes SOS Touristes Adressées à Votre Établissement',
        sosAckBtn: 'Confirmer Réception',
        sosAckDefaultNote: 'Reçu par ',
        sosFromLabel: 'De :',
        gpsStatusPending: 'Position en attente',
        gpsStatusConfirmed: 'GPS Confirmé par l’Équipe NHIMY',
        gpsStatusAwaitingAdmin: 'En attente de Confirmation NHIMY',
        useCurrentGpsBtn: 'Utiliser GPS Actuel',
        geocodeAddressBtn: 'Convertir Adresse / Repère en Coordonnées',
        methodBHint: '(Méthode B — Déplacez le repère ou cliquez sur la carte)',
        paymentBankTransfer: 'Virement Bancaire',
        paymentCashOnSite: 'Paiement sur Place',
        previewCalendarLabel: 'Calendrier Actuel',
        previewDoubleBed: 'Lit Double',
        previewDailyDish: 'Plat du Jour',
        previewOneDay: '1 jour',
        pinHintDynamicNotice:
          'Cliquez ou déplacez le repère sur la carte, utilisez le GPS ou géocodez l’adresse. Sujet à confirmation par l’équipe NHIMY.',
        mustChangePwdBannerTitle: 'Mot de passe initial temporaire actif',
        mustChangePwdBannerDesc: 'Votre compte a été créé par l’équipe NHIMY. Par sécurité, changez votre mot de passe dans Mon Compte.',
        mustChangePwdActionBtn: 'Changer le Mot de Passe',
        tabPublicContent: 'Page Publique & Médias',
        publicContentTitle: 'Contenu & Médias de la Page Publique',
        publicContentSubtitle: 'Photos, vidéo, descriptions en 3 langues, horaires et provinces sont synchronisés en temps réel avec votre page publique.',
        coverPhotoLabel: 'Photo Principale / Entrée (URL)',
        galleryPhotosLabel: 'Galerie de Photos Supplémentaires',
        addGalleryPhotoPlaceholder: 'https://... URL de photo galerie',
        addGalleryPhotoBtn: 'Ajouter à la Galerie',
        promoVideoUrlLabel: 'URL Vidéo de Présentation (10s)',
        descriptionPtLabel: 'Description Publique (Portugais)',
        descriptionEnLabel: 'Description Publique (Anglais - optionnel)',
        descriptionFrLabel: 'Description Publique (Français - optionnel)',
        openingHoursLabel: 'Horaires d’Ouverture',
        weeklyMenuTitle: 'Menu de la Semaine (Lundi à Dimanche)',
        weeklyMenuSubtitle: 'Définissez les plats prévus chaque jour — affichés sur la page publique du restaurant.',
        saveWeeklyMenuBtn: 'Enregistrer le Menu Hebdomadaire',
        dayMon: 'Lundi',
        dayTue: 'Mardi',
        dayWed: 'Mercredi',
        dayThu: 'Jeudi',
        dayFri: 'Vendredi',
        daySat: 'Samedi',
        daySun: 'Dimanche',
        dishNamePlaceholder: 'Nom du plat...',
        criteriaScorePrefix: 'Critères :',
        paymentMethodsCountLabel: 'moyen(s) actif(s)',
        contactPhoneLabel: 'Téléphone de Contact / Urgence (optionnel)',
        contactPhonePlaceholder: 'Ex : +244 9XX XXX XXX',
        careRequestBadge: 'Demande de Soins (Paiement Direct)',
        openInMapsBtn: 'Ouvrir GPS sur Carte',
        uploadImageBtn: 'Téléverser une image',
        uploadVideoBtn: 'Téléverser une vidéo',
        uploadingLabel: 'Téléversement...',
        cancelUploadBtn: 'Annuler',
        uploadImageHint: 'JPG, PNG ou WebP · max 8 Mo',
        uploadVideoHint: 'MP4, WebM ou MOV · max 50 Mo',
        removeMediaBtn: 'Supprimer',
        sourceStorageBadge: 'Storage',
        sourceExternalBadge: 'URL externe',
        uploadOrExternalHint: 'Téléversez un vrai fichier vers Firebase Storage ou conservez/collez une URL externe.',
        mediaUploadedSavedNotice: 'Fichier téléversé et enregistré sur votre page publique.',
        mediaRemovedNotice: 'Fichier supprimé.',
        mediaStorageDeleteWarn: 'Retiré du profil, mais impossible de supprimer l’ancien fichier dans Storage.',
        mediaGalleryFullHint: 'Limite de 8 photos atteinte. Supprimez-en une pour en ajouter.',
      },
      touristArea: {
        namePlaceholder: 'Ex : Maria António',
        photoPresentShort: 'Photo',
        photoMissingShort: 'Sans photo',
        sosSentTitle: 'Mes Alertes SOS Envoyées',
        sosSentToPrefix: 'À :',
        sosTeamSuffix: '+ Équipe NHIMY',
        sosResponsePrefix: 'Réponse :',
        sosStatusOpen: 'Ouvert',
        sosStatusAcknowledged: 'En cours',
        sosStatusResolved: 'Résolu',
        careRequestTag: 'Demande de Soins Médicaux',
        emailLabel: 'E-mail',
        airportSuffix: 'Aéroport',
        langPt: 'Portugais',
        langEn: 'Anglais',
        langFr: 'Français',
      },
      adminPanel: {
        refreshBtn: 'Actualiser',
        totalTouristVisitsSuffix: 'visites terminées',
        ownerNamePlaceholder: 'Ex : Ana Domingos',
        emailPlaceholder: 'nom@nhimy.ao',
        sosFeedTitle: 'Alertes SOS Touristes',
        sosOpenSuffix: 'ouvert(s)',
        sosEmpty: 'Aucune alerte SOS enregistrée pour le moment.',
        sosTargetPrefix: 'Destinataire :',
        sosNotePrefix: 'Note :',
        sosNotePlaceholder: 'Note de l’équipe NHIMY...',
        sosAcknowledgedNoteDefault: 'Équipe NHIMY en contact',
        sosAcknowledgedToast: 'SOS confirmé en prise en charge.',
        sosAckBtn: 'Confirmer Réception',
        sosResolvedNoteDefault: 'Situation résolue',
        sosResolvedToast: 'SOS marqué comme résolu.',
        sosResolveBtn: 'Marquer Résolu',
        careRequestBadge: 'Demande de Soins',
        contactPhoneLabel: 'Téléphone de Contact (optionnel)',
        teamNamePlaceholder: 'Nom complet',
        inviteEmailPlaceholder: 'membre@nhimy.ao',
        levelWord: 'Niveau',
        lastLoginPrefix: 'Dernière connexion :',
        levelUpdatedToast: 'Niveau mis à jour.',
        inviteRevokedToast: 'Invitation révoquée.',
        blockedToast: 'Compte bloqué en 1 clic — accès révoqués.',
        unblockedToast: 'Accès au compte réactivé.',
        entityNamePlaceholder: 'Ex : Hôtel Infotur',
        addressPlaceholder: 'Rue, quartier ou point de repère',
        noGpsCheckboxLabel: 'Laisser sans GPS (« Position en attente » — hors carte)',
        capturingGpsBtn: 'Acquisition des coordonnées...',
        markDoorHereBtn: 'Épingler Ici Maintenant (GPS Porte)',
        newEntityLabel: 'Nouvelle Entité',
        selectedPinPrefix: 'Repère sélectionné :',
        geocodingBtn: 'Géocodage...',
        convertAddressBtn: 'Convertir Adresse en Coordonnées',
        resultPrefix: 'Résultat :',
        gpsPendingMapNotice: 'Position en attente (hors carte publique)',
        gpsConfirmedBadge: 'GPS Confirmé',
        gpsAwaitingConfirmBadge: 'En attente de Confirmation NHIMY',
        badgeAssignedToast: 'Label attribué.',
        badgeRemovedToast: 'Label retiré.',
        entityReactivatedToast: 'Entité réactivée.',
        entityDeactivatedToast: 'Entité désactivée.',
        proposalDecidedApprovedToast: 'Proposition approuvée.',
        proposalDecidedRejectedToast: 'Proposition rejetée.',
        stageSavedToast: 'Étape de vérification mise à jour.',
        gpsConfirmedToast: 'Coordonnées GPS de l’entité confirmées !',
        moderationLoggedToast: 'Signalement enregistré.',
        noteSavedToast: 'Note opérationnelle enregistrée.',
        moderationClosedToast: 'Décision de modération enregistrée.',
        confirmGpsBtn: 'Confirmer Coordonnées GPS (Niveau 1/2)',
        methodPresencialShort: 'Sur place',
        methodPainelShort: 'Panneau',
        methodEnderecoShort: 'Adresse',
        gpsCapturedToastPrefix: 'GPS sur place capturé (±',
        addressConvertedToastPrefix: 'Adresse convertie : ',
        sosEmptyDetail:
          'Aucune alerte SOS enregistrée pour le moment. Chaque envoi avec le GPS du touriste arrive ici et chez le guide ou établissement choisi.',
        gpsConfirmedShort: '· Confirmé',
        gpsToConfirmShort: '· À confirmer',
        confirmEntityPinMethodBBtn: 'Confirmer Repère Entité (Méthode B)',
        markHereMethodABtn: 'Épingler Sur Place Maintenant (Méthode A)',
        onsiteGpsSavedToast: 'GPS sur place enregistré et confirmé !',
        selectEntityPlaceholder: 'Sélectionner une entité...',
        reporterPlaceholder: 'Nom / canal',
        moderationResolvedToast: 'Signalement marqué comme résolu.',
        moderationDismissedToast: 'Signalement classé sans suite.',
        entityLoginSectionTitle: 'Compte de Connexion de l’Entité (Lien Direct)',
        entityLoginEmailLabel: 'E-mail de Connexion de l’Entité',
        entityEmailPlaceholder: 'acces@etablissement.ao',
        initialPasswordLabel: 'Mot de Passe Initial (min. 6 car.)',
        generatePasswordBtn: 'Générer',
        otherProvincesLabel: 'Provinces Secondaires (optionnel)',
        handoffTitle: 'Entité Créée & Compte Lié avec Succès !',
        handoffDesc: 'Transmettez ces accès à l’opérateur. En se connectant via la page unique, il accédera directement à son Panneau.',
        handoffLoginUrlLabel: 'Lien de Connexion Unique',
        handoffEmailLabel: 'E-mail de l’Entité',
        handoffPasswordLabel: 'Mot de Passe Initial',
        handoffCopyAllBtn: 'Tout Copier',
        handoffCopiedBadge: 'Copié !',
        entityAccountLinkedLabel: 'Compte lié :',
        mustChangePwdNote: 'Mot de passe initial à modifier',
        creatingEntityBtn: 'Création du compte & enregistrement...',
        editEntityBtn: 'Modifier',
        deleteEntityBtn: 'Supprimer',
        editEntityModalTitle: 'Modifier une Entité Existante',
        editEntityModalSubtitle: 'Mettez à jour la fiche, catégorie, localisation, descriptions et statut sans écraser galeries photo, menus ou moyens de paiement.',
        editEntityPreserveNote: 'Les champs optionnels non affichés ici (galerie photo, menu hebdomadaire, paiements et services du catalogue) sont conservés.',
        saveEntityChangesBtn: 'Enregistrer les Modifications',
        savingEntityChangesBtn: 'Enregistrement...',
        entityUpdatedToast: 'Entité mise à jour et synchronisée avec l’annuaire public !',
        deleteEntityModalTitle: 'Confirmer la Suppression Définitive',
        deleteEntityWarningBody: 'Cette action supprime définitivement l’entité, ses services du catalogue, calendrier, avis et fiche publique :',
        deleteEntityPermanentBadge: 'Action irréversible inscrite au journal d’audit',
        confirmDeleteEntityBtn: 'Supprimer Définitivement',
        deletingEntityBtn: 'Suppression...',
        entityDeletedToast: 'Entité supprimée et enregistrée dans le journal d’audit.',
        descriptionsSectionLabel: 'Descriptions Publiques (Optionnel)',
        descPtLabel: 'Description (PT)',
        descEnLabel: 'Description (EN)',
        descFrLabel: 'Description (FR)',
        openingHoursLabel: 'Horaires d’Ouverture',
        gpsConfigLabel: 'Localisation GPS & Méthode de Repérage',
        verificationStageLabel: 'Étape de Vérification',
        verificationNoteLabel: 'Note de Vérification',
        selectAllVisibleLabel: 'Tout sélectionner dans cette vue',
        selectedCountSuffix: 'sélectionnée(s)',
        clearSelectionBtn: 'Effacer la sélection',
        bulkApproveBtn: 'Approuver en masse',
        bulkSuspendBtn: 'Suspendre en masse',
        bulkGrantBadgeBtn: 'Attribuer le label en masse',
        bulkModalApproveTitle: 'Confirmer l’Approbation en Masse',
        bulkModalSuspendTitle: 'Confirmer la Suspension en Masse',
        bulkModalBadgeTitle: 'Confirmer l’Attribution de Label en Masse',
        bulkModalConfirmDesc: 'L’opération sera appliquée aux entités sélectionnées ci-dessous et enregistrée dans l’audit :',
        bulkBadgeAttestationLabel: 'Je confirme que toutes les entités éligibles sélectionnées ont achevé la vérification réelle / disposent d’un contrat valide.',
        bulkBadgeIneligibleWarning: 'Certaines entités sélectionnées n’ont pas de GPS valide en Angola et échoueront à l’attribution du label (règle tolérance zéro).',
        bulkExecuteBtn: 'Confirmer et Appliquer',
        bulkExecutingBtn: 'Traitement...',
        bulkResultSuccessPrefix: 'Mises à jour réussies :',
        bulkResultFailedPrefix: 'Échecs :',
        emailStatusPending: 'Envoi...',
        emailStatusSent: 'E-mail envoyé',
        emailStatusFailed: 'Échec d’envoi',
        resendInviteEmailBtn: 'Renvoyer l’e-mail',
        resendingEmailBtn: 'Renvoi...',
        inviteSavedEmailSentToast: 'Invitation créée et e-mail automatique envoyé !',
        inviteSavedEmailFailedWarning: 'Invitation enregistrée en base, mais l’e-mail automatique a échoué :',
        emailResentToast: 'E-mail d’invitation renvoyé avec succès !',
        smtpNotConfiguredWarning: 'Serveur e-mail (SMTP) non configuré dans cet environnement. Définissez SMTP_HOST, SMTP_USER et SMTP_PASS pour activer les envois réels.',
        twoFactorActiveBadge: '2FA Actif',
        twoFactorPendingBadge: '2FA En attente',
        lockTwoFactorBtn: 'Verrouiller 2FA',
        resetTwoFactorBtn: 'Réinitialiser 2FA',
        twoFactorResetToast: '2FA du membre réinitialisé. Réactivation exigée à la prochaine connexion.',
        twoFactorLockedToast: 'Session 2FA verrouillée. Saisissez le code pour continuer.',
        twoFactorSetupBadge: 'SÉCURITÉ OBLIGATOIRE · ACTIVER 2FA',
        twoFactorSetupTitle: 'Activer la Double Authentification (2FA)',
        twoFactorSetupDesc: 'Les comptes Niveau 1 et Niveau 2 exigent un TOTP actif avant d’accéder au Panneau NHIMY.',
        twoFactorStep1Title: '1. Scannez le QR code dans votre app d’authentification',
        twoFactorStep1Desc: 'Utilisez Google Authenticator, Authy, 1Password ou Microsoft Authenticator.',
        twoFactorStep2Title: '2. Confirmez le code à 6 chiffres',
        twoFactorStep2Desc: 'Saisissez le code actuel généré par l’application pour activer.',
        twoFactorManualKeyLabel: 'Clé manuelle (Base32) :',
        twoFactorCopyKeyBtn: 'Copier la clé',
        twoFactorVerifyBadge: 'SÉCURITÉ OBLIGATOIRE · CONTRÔLE 2FA',
        twoFactorVerifyTitle: 'Vérification en 2 Facteurs (2FA)',
        twoFactorVerifyDesc: 'Saisissez le code à 6 chiffres de votre application d’authentification pour déverrouiller cette session.',
        twoFactorCodeLabel: 'Code à 6 chiffres (TOTP)',
        twoFactorCodePlaceholder: '000000',
        twoFactorActivateBtn: 'Activer 2FA et Accéder',
        twoFactorVerifyBtn: 'Valider le Code 2FA',
        twoFactorVerifyingBtn: 'Validation...',
        twoFactorLoadingMsg: 'Vérification de l’état 2FA du compte...',
        twoFactorRetryQrBtn: 'Régénérer le QR Code',
        cmdTriggerBtn: 'Recherche rapide',
        cmdTitle: 'Recherche Universelle · Admin HQ',
        cmdPlaceholder: 'Rechercher entité, province, catégorie, touriste, signalement ou onglet...',
        cmdNoResults: 'Aucun résultat correspondant dans les données chargées.',
        cmdGroupTabs: 'Onglets & Raccourcis',
        cmdGroupEntities: 'Entités',
        cmdGroupTourists: 'Touristes',
        cmdGroupReports: 'Signalements / Modération',
        cmdKeyboardHint: '↑↓ Naviguer · Entrée Ouvrir · Échap Fermer',
        cmdTouristPrivacyNote: 'Touristes filtrés par nom, pays ou UID (par confidentialité, les e-mails restent isolés).',
        cmdTeamShortcut: 'Équipe NHIMY & Audit (Niveau 1)',
        cmdPartnersShortcut: 'Partenaires Officiels (Multi-Groupes)',
        touristQuickViewTitle: 'Profil Réel du Touriste',
        touristVisitsLabel: 'Visites effectuées',
        touristCountryLabel: 'Pays',
        touristLanguageLabel: 'Langue',
        touristCreatedLabel: 'Inscrit le',
        touristGpsSharingLabel: 'Partage GPS',
        trustScoreLabel: 'Trust Score',
        trustScoreSortDefault: 'Trier : Défaut',
        trustScoreSortAsc: 'Trust Score le plus bas (priorité)',
        trustScoreSortDesc: 'Trust Score le plus élevé',
        trustBandExcellent: 'Excellent',
        trustBandGood: 'Bon',
        trustBandAttention: 'Attention',
        trustBandPriority: 'Priorité',
        trustNoDataBadge: 'N/D · Sans données',
        trustRedistributedNote: 'Poids redistribué proportionnellement',
        trustModalTitle: 'Détail du Trust Score (100 % Réel)',
        trustFormulaSummary: 'Moyenne pondérée des piliers disposant de données réelles, moins les pénalités de modération (plafond -45 pts).',
        trustPillarCompleteness: 'Complétude du Profil',
        trustPillarResponse: 'Temps Moyen de Réponse',
        trustPillarReviews: 'Avis Vérifiés',
        trustCheckCover: 'Photo de couverture',
        trustCheckVideo: 'Vidéo promotionnelle',
        trustCheckDesc: 'Description publique (≥20 car.)',
        trustCheckPrice: 'Prix de base (> 0 AOA)',
        trustCheckCatalog: 'Éléments du catalogue réel',
        trustCheckGps: 'GPS valide en Angola',
        trustPenaltyHeading: 'Pénalités pour Signalements',
        trustOpenReportsLabel: 'Ouverts / en cours (-10 pts chacun)',
        trustConfirmedReportsLabel: 'Confirmés / résolus (-15 pts chacun)',
        trustDismissedReportsLabel: 'Classés sans suite (0 pt)',
        trustConfidenceLabel: 'Facteur de confiance (volume)',
        trustResponseAvgPrefix: 'Moyenne réelle :',
        trustBaseScoreLabel: 'Score de base pondéré',
        trustPenaltyAppliedLabel: 'Pénalité appliquée',
        trustFinalScoreLabel: 'Trust Score final',
        trustPillarsRatioPrefix: 'Piliers avec données :',
        chartTitle: 'Évolution Temporelle Réelle',
        chartSubtitle: 'Comptages quotidiens réels issus des horodatages Firestore (sans estimation).',
        chartPeriodWeek: 'Semaine (7j)',
        chartPeriodMonth: 'Mois (30j)',
        chartSeriesEntities: 'Entités créées',
        chartSeriesTourists: 'Touristes inscrits',
        chartSeriesVerifications: 'Vérifications / labels',
        chartEmptyPeriod: 'Aucun nouvel enregistrement sur cette période.',
        chartSourceAuditNote: 'Source vérifications : journaux réels adminAuditLogs (Niveau 1).',
        chartSourceEntityNote: 'Source vérifications : entités actives/approuvées par updatedAt (audit complet Niveau 1).',
        twoFactorLevelNote: 'Exigé par le serveur et les règles Firestore pour les Niveaux 1 et 2.',
      },
      partnersAdmin: {
        sectionTitle: 'Gestion des Partenaires Officiels (Multi-Groupes)',
        sectionSubtitle:
          'Gérez les groupes de partenaires et contrôlez logos, descriptions et liens affichés dans la section Coopération Institutionnelle du portail public.',
        nhimyOnlyNotice:
          'Réservé exclusivement à l’équipe NHIMY — entités et touristes n’y ont aucun accès. Les modifications s’appliquent immédiatement sur le portail public.',
        groupsManagerTitle: 'Groupes de Partenaires',
        restoreSuggestedGroupsBtn: 'Charger les 4 Groupes Suggérés',
        addGroupTitle: 'Créer un Nouveau Groupe',
        groupNamePtLabel: 'Nom du Groupe (PT) *',
        groupNameEnLabel: 'Nom du Groupe (EN)',
        groupNameFrLabel: 'Nom du Groupe (FR)',
        groupNamePtPlaceholder: 'Ex : Institutionnel, National, Sponsors...',
        createGroupBtn: 'Créer le Groupe',
        renameGroupBtn: 'Renommer',
        saveGroupBtn: 'Enregistrer',
        deleteGroupBtn: 'Supprimer le Groupe',
        groupCreatedToast: 'Groupe de partenaires créé.',
        groupRenamedToast: 'Groupe de partenaires mis à jour.',
        groupDeletedToast: 'Groupe de partenaires supprimé.',
        defaultsRestoredToast: 'Groupes suggérés ajoutés.',
        deleteGroupWarnTitle: 'Attention : ce groupe contient des partenaires associés',
        deleteGroupWarnBodyPrefix: 'Ce groupe contient',
        deleteGroupWarnBodySuffix:
          'partenaire(s). Choisissez de les transférer vers un autre groupe ou confirmez la suppression définitive.',
        deleteGroupEmptyConfirm: 'Confirmer la suppression de ce groupe vide ?',
        movePartnersToLabel: 'Transférer les partenaires vers :',
        moveAndDeleteBtn: 'Transférer & Supprimer le Groupe',
        deleteAllInGroupBtn: 'Supprimer le Groupe et ses Partenaires',
        addPartnerTitle: 'Ajouter un Nouveau Partenaire',
        editPartnerTitle: 'Modifier le Partenaire',
        partnerNameLabel: 'Nom du Partenaire *',
        partnerNamePlaceholder: 'Ex : TAAG Lignes Aériennes d’Angola',
        partnerGroupLabel: 'Groupe *',
        partnerLogoLabel: 'Logo / Photo (Obligatoire) *',
        partnerLogoUploadBtn: 'Importer un Logo',
        partnerLogoUploading: 'Optimisation de l’image...',
        partnerLogoUrlPlaceholder: 'Ou collez une URL https://... du logo',
        partnerLogoRuleHint: 'Obligatoire : aucun partenaire n’apparaît publiquement sans logo valide.',
        partnerWebsiteLabel: 'Lien Site Web (Optionnel)',
        partnerWebsitePlaceholder: 'https://www.partenaire.ao',
        partnerDescPtLabel: 'Type de Coopération / Description (PT) *',
        partnerDescEnLabel: 'Description (EN)',
        partnerDescFrLabel: 'Description (FR)',
        partnerDescPlaceholder: 'Ex : Soutien Institutionnel, Connectivité Aérienne...',
        partnerActiveCheckbox: 'Partenariat actif (visible sur le portail public)',
        createPartnerBtn: 'Ajouter le Partenaire',
        savePartnerBtn: 'Enregistrer les Modifications',
        cancelEditPartnerBtn: 'Annuler l’Édition',
        partnerCreatedToast: 'Partenaire ajouté avec succès.',
        partnerUpdatedToast: 'Partenaire mis à jour.',
        partnerDeletedToast: 'Partenaire supprimé.',
        partnerActivatedToast: 'Partenaire activé sur le portail public.',
        partnerPausedToast: 'Partenariat mis en pause (masqué du portail public).',
        partnerReorderedToast: 'Ordre des partenaires mis à jour dans le groupe.',
        activeStatusBadge: 'Actif',
        pausedStatusBadge: 'En pause',
        pauseBtn: 'Mettre en pause',
        activateBtn: 'Activer',
        moveUpTitle: 'Monter',
        moveDownTitle: 'Descendre',
        dragHint: 'Glissez-déposez ou utilisez les flèches pour réordonner dans ce groupe',
        noPartnersInGroup:
          'Aucun partenaire dans ce groupe. Les groupes sans partenaire actif restent masqués du portail public.',
        confirmDeletePartnerPrompt: 'Voulez-vous vraiment supprimer ce partenaire ?',
        publicVisibleTag: 'Visible publiquement',
        publicHiddenTag: 'Masqué publiquement (0 actif)',
      },
      chat: {
        removeAttachmentAria: 'Supprimer la pièce jointe',
      },
      payments: {
        sectionTitle: 'Moyens de Paiement Acceptés par cet Établissement',
        sectionSubtitle: 'Configuration définie directement par l’opérateur.',
        directSettlementRule:
          'Paiement direct à l’établissement — la plateforme NHIMY ne traite ni ne touche jamais d’argent.',
        zeroBankCollectionBadge: 'Aucune collecte de carte ou donnée bancaire sur la plateforme',
        methodLabel: 'Moyen souhaité pour régler l’établissement',
        chooseMethodPrompt: 'Choisissez comment vous souhaitez payer directement :',
        entityConfiguredOnlyHint: 'Seuls les moyens activés par cet établissement sont proposés.',
        noMethodsConfigured: 'Paiement convenu directement sur place avec l’établissement.',
        instructionsLabel: 'Instructions de l’Établissement (sans coordonnées bancaires)',
        instructionsSecurityHint:
          'Décrivez uniquement les conditions générales (ex. « Terminal TPE et Multicaixa Express à l’accueil »). Ne demandez jamais de numéro de carte ni de code.',
        cardWarningBlocked:
          'Suite numérique de type carte bloquée par sécurité. Indiquez uniquement les moyens acceptés.',
        sendProofViaChatBtn: 'Envoyer Justificatif par Chat',
        paymentChosenLabel: 'Paiement choisi :',
        selectedMethodConfirmNote:
          'Le règlement se fait directement auprès de l’opérateur. Envoyez votre justificatif via le chat direct si besoin.',
        activeMethodsCountSuffix: 'moyens actifs visibles publiquement',
        labelMulticaixa: 'Multicaixa Express',
        labelTpa: 'Terminal TPE (Sur place)',
        labelVisa: 'Carte Visa (En personne)',
        labelMastercard: 'Mastercard (En personne)',
        labelTransfer: 'Virement Bancaire',
        labelLocal: 'Paiement sur Place',
      },
      booking: {
        serviceLabel: 'Service / Expérience',
        checkInLabel: 'Date de début',
        checkOutLabel: 'Date de fin',
        estimatedTotalLabel: 'Montant Estimé (AOA)',
        submitRequestBtn: 'Envoyer la Demande Directe',
        submittingBtn: 'Enregistrement...',
        demoNoticeTitle: 'Aperçu Interactif du Paiement',
        demoNoticeDesc:
          'Cette fiche est un modèle de démonstration. Pour les opérateurs enregistrés, la demande est sauvegardée pour confirmation directe et envoi de justificatif par chat.',
        loginTouristRequired:
          'Pour envoyer une demande réelle et partager des justificatifs, connectez-vous à votre compte Touriste.',
        openTouristAreaBtn: 'Connexion / Espace Touriste',
        successTitle: 'Demande Enregistrée !',
        successDesc:
          'L’établissement a reçu votre demande avec le moyen de paiement choisi. Le règlement s’effectue directement auprès de lui — jamais sur NHIMY.',
        sendProofChatBtn: 'Envoyer le Justificatif par Chat Direct',
        viewBookingsBtn: 'Voir Mes Réservations',
        cancelBookingBtn: 'Annuler la Demande',
        markCompletedBtn: 'Marquer comme Terminée',
        statusCompleted: 'Terminée',
        completedUnlockedReviewNote:
          'Prestation terminée — vous pouvez désormais publier un avis vérifié par critères.',
        completedVisitCountedNotice:
          'Réservation terminée et visite enregistrée sur le profil du touriste.',
        completedWithoutTouristSyncNotice:
          'Réservation terminée, mais le profil du touriste est introuvable pour compter la visite.',
        bookingOfflineError:
          'Pas de connexion Internet. Reconnectez-vous pour mettre à jour la réservation.',
        bookingTimeoutError:
          'Connexion faible ou instable. La mise à jour a expiré — veuillez réessayer.',
        bookingGenericError:
          'Impossible de mettre à jour le statut de la réservation. Veuillez réessayer.',
      },
      reviews: {
        sectionTitle: 'Avis Réels par Critères',
        realDataOnlyNote: 'Moyennes calculées exclusivement à partir de réservations terminées.',
        criteriaCleanliness: 'Propreté',
        criteriaService: 'Accueil',
        criteriaLocation: 'Emplacement',
        criteriaValue: 'Juste Prix',
        overallScoreLabel: 'Note Moyenne Réelle',
        reviewsCountLabel: 'avis vérifiés',
        verifiedCompletedBookingPill: 'Réservation Terminée & Vérifiée',
        noReviewsYetTitle: 'Aucun avis réel publié pour le moment',
        noReviewsYetDesc:
          'Les notes et commentaires n’apparaissent qu’après évaluation par des voyageurs ayant terminé une réservation confirmée.',
        onlyCompletedCanReviewNote:
          'Règle anti-fraude : seuls les voyageurs ayant terminé une réservation confirmée peuvent noter.',
        writeReviewTitle: 'Évaluer l’Expérience Terminée',
        alreadyReviewedBadge: 'Avis vérifié publié',
        entityReplyBadge: 'Réponse de l’Établissement',
        submitCriteriaBtn: 'Publier l’Avis Vérifié',
        commentPlaceholder:
          'Partagez votre avis réel sur la propreté, l’accueil, l’emplacement et le rapport qualité-prix...',
        eligibleBookingSelectLabel: 'Réservation terminée à évaluer :',
      },
    },
  },
};

export function translateAppError(
  err: unknown,
  bundle: ExtendedTranslationBundle
): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : String(err || '');

  // Firebase Auth error codes (check both .code and .message string)
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    msg.includes('auth/invalid-credential') ||
    msg.includes('auth/wrong-password') ||
    msg.includes('auth/user-not-found')
  ) {
    return bundle.errors.authInvalidCredential;
  }
  if (code === 'auth/too-many-requests' || msg.includes('auth/too-many-requests')) {
    return bundle.errors.authTooManyRequests;
  }
  if (code === 'auth/email-already-in-use' || msg.includes('auth/email-already-in-use')) {
    return bundle.errors.authEmailInUse;
  }
  if (code === 'auth/weak-password' || msg.includes('auth/weak-password')) {
    return bundle.errors.authWeakPassword;
  }
  if (code === 'auth/invalid-email' || msg.includes('auth/invalid-email')) {
    return bundle.errors.authInvalidEmail;
  }
  if (code === 'auth/network-request-failed' || msg.includes('auth/network-request-failed')) {
    return bundle.errors.authNetworkFailed;
  }
  if (code === 'auth/popup-closed-by-user' || msg.includes('auth/popup-closed-by-user')) {
    return bundle.errors.authPopupClosed;
  }
  if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
    const host =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : '';
    const isPt = bundle.errors.generic.startsWith('Não');
    const isFr = bundle.errors.generic.startsWith('Impossible');
    if (isFr) {
      return `Domaine non autorisé dans Firebase Auth (${host || 'ce domaine'}). Ajoutez le domaine exact dans Firebase Console → Authentication → Settings → Authorized domains (projet stately-vista-xbcxw).`;
    }
    if (!isPt) {
      return `Unauthorized domain in Firebase Auth (${host || 'this domain'}). Add the exact domain in Firebase Console → Authentication → Settings → Authorized domains (project stately-vista-xbcxw).`;
    }
    return `Domínio não autorizado no Firebase Auth (${host || 'este domínio'}). Adicione o domínio exato na Consola Firebase → Authentication → Settings → Authorized domains (projeto stately-vista-xbcxw).`;
  }
  if (code === 'WRONG_PASSWORD' || msg === 'WRONG_PASSWORD') {
    return 'Senha errada.';
  }
  if (code === 'NOT_ADMIN_EMAIL' || msg === 'NOT_ADMIN_EMAIL') {
    return 'Email não é admin.';
  }
  if (code === 'MISSING_ADMIN_ENV' || msg.startsWith('MISSING_ADMIN_ENV')) {
    return msg.includes(':') ? msg.replace(/^MISSING_ADMIN_ENV:\s*/, '') : 'Variável não encontrada: SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD.';
  }

  // Custom thrown codes across contexts/libs
  if (msg === 'NO_EMAIL_USER' || msg.includes('NO_EMAIL_USER')) return bundle.errors.authNoEmailUser;
  if (msg === 'EMAIL_NOT_VERIFIED_YET') return bundle.errors.emailNotVerifiedYet;
  if (msg === 'LEVEL_1_OR_2_REQUIRED') return bundle.errors.adminLevel1Or2Required;
  if (msg === 'LEVEL_1_ONLY') return bundle.errors.adminLevel1Only;
  if (msg === 'EMPTY_MESSAGE') return bundle.errors.chatEmptyMessage;
  if (msg === 'INCOMPLETE_TOURIST_PROFILE') return bundle.errors.chatIncompleteProfile;
  if (msg === 'UNSUPPORTED_IMAGE_TYPE') return bundle.errors.invalidImageFile;
  if (msg === 'UNSUPPORTED_FILE_TYPE') return bundle.errors.invalidAttachmentFile;
  if (msg === 'PDF_TOO_LARGE') return bundle.errors.pdfTooLarge;
  if (msg === 'FILE_TOO_LARGE' || msg === 'IMAGE_TOO_LARGE') return bundle.errors.imageTooLarge;
  if (msg === 'FILE_READ_FAILED' || msg === 'IMAGE_DECODE_FAILED' || msg === 'CANVAS_UNAVAILABLE') {
    return bundle.errors.fileReadFailed;
  }
  if (msg === 'ADMIN_CREATE_ENTITY_EMAIL_REQUIRED') return bundle.errors.adminCreateEntityEmailRequired;
  if (msg === 'ADMIN_CREATE_ENTITY_PASSWORD_WEAK') return bundle.errors.adminCreateEntityPasswordWeak;
  if (msg === 'ADMIN_ENTITY_AUTH_EMAIL_IN_USE') return bundle.errors.adminEntityAuthEmailInUse;
  if (msg === 'PARTNER_GROUP_NAME_REQUIRED') return bundle.errors.partnerGroupNameRequired;
  if (msg === 'PARTNER_NAME_REQUIRED') return bundle.errors.partnerNameRequired;
  if (msg === 'PARTNER_LOGO_REQUIRED') return bundle.errors.partnerLogoRequired;
  if (msg === 'PARTNER_DESC_REQUIRED') return bundle.errors.partnerDescRequired;
  if (msg === 'PARTNER_WEBSITE_INVALID') return bundle.errors.partnerWebsiteInvalid;
  if (msg === 'GROUP_HAS_PARTNERS') return bundle.errors.partnerGroupHasPartners;
  if (msg === 'TARGET_PARTNER_GROUP_REQUIRED') return bundle.errors.targetPartnerGroupRequired;
  if (msg === 'RECEIPT_URL_INVALID') return bundle.errors.receiptUrlInvalid;
  if (msg === 'ENTITY_NAME_REQUIRED') return bundle.errors.entityNameRequired;
  if (msg === 'BULK_EMPTY_SELECTION') return bundle.errors.bulkEmptySelection;
  if (msg === 'BULK_BADGE_CONFIRM_REQUIRED') return bundle.errors.bulkBadgeConfirmRequired;
  if (msg === 'TWO_FACTOR_INVALID_CODE') return bundle.errors.twoFactorInvalidCode;
  if (msg === 'TWO_FACTOR_CODE_ALREADY_USED') return bundle.errors.twoFactorCodeAlreadyUsed;
  if (msg === 'TWO_FACTOR_SETUP_REQUIRED') return bundle.errors.twoFactorSetupRequired;
  if (msg === 'SMTP_NOT_CONFIGURED' || msg.startsWith('SMTP_NOT_CONFIGURED')) {
    return bundle.errors.smtpNotConfigured;
  }
  if (msg === 'INVITE_EMAIL_SEND_FAILED') return bundle.errors.inviteEmailSendFailed;
  if (msg === 'MEDIA_UPLOAD_EMPTY_FILE') return bundle.errors.mediaUploadEmptyFile;
  if (msg === 'MEDIA_UPLOAD_INVALID_IMAGE_TYPE') return bundle.errors.mediaUploadInvalidImageType;
  if (msg === 'MEDIA_UPLOAD_INVALID_VIDEO_TYPE') return bundle.errors.mediaUploadInvalidVideoType;
  if (msg === 'MEDIA_UPLOAD_IMAGE_TOO_LARGE') return bundle.errors.mediaUploadImageTooLarge;
  if (msg === 'MEDIA_UPLOAD_VIDEO_TOO_LARGE') return bundle.errors.mediaUploadVideoTooLarge;
  if (msg === 'MEDIA_UPLOAD_OFFLINE') return bundle.errors.mediaUploadOffline;
  if (msg === 'MEDIA_UPLOAD_CANCELLED') return bundle.errors.mediaUploadCancelled;
  if (msg === 'MEDIA_UPLOAD_TIMEOUT') return bundle.errors.mediaUploadTimeout;
  if (msg === 'MEDIA_UPLOAD_QUOTA_EXCEEDED') return bundle.errors.mediaUploadQuotaExceeded;
  if (msg === 'MEDIA_UPLOAD_UNAUTHORIZED') return bundle.errors.mediaUploadUnauthorized;
  if (msg === 'MEDIA_UPLOAD_BUCKET_UNAVAILABLE') return bundle.errors.mediaUploadBucketUnavailable;
  if (msg === 'MEDIA_UPLOAD_FAILED') return bundle.errors.mediaUploadFailed;

  // Known geocoding / offline / admin messages or neutral error codes
  if (msg === 'GEOCODE_EMPTY_ADDRESS' || msg.includes('Introduza uma morada')) {
    return bundle.errors.geocodeEmptyAddress;
  }
  if (msg === 'GEOCODE_QUOTA_EXCEEDED' || msg.includes('Quota de geocodificação')) {
    return bundle.errors.geocodeQuotaExceeded;
  }
  if (msg === 'GEOCODE_FAILED' || msg.includes('Não foi possível converter este endereço')) {
    return bundle.errors.geocodeFailed;
  }
  if (msg === 'COORDS_OUTSIDE_ANGOLA' || msg.includes('fora da cobertura válida de Angola')) {
    return bundle.errors.coordsOutsideAngola;
  }
  if (msg === 'MISSING_DOOR_PHOTO') {
    return bundle.errors.missingDoorPhoto;
  }
  if (msg === 'GPS_ADMIN_CONFIRMATION_REQUIRED') {
    return bundle.errors.gpsAdminConfirmationRequired;
  }
  if (msg === 'REJECTION_REASON_REQUIRED') {
    return bundle.errors.rejectionReasonRequired;
  }
  if (msg === 'INVALID_ANGOLA_NIF') {
    return bundle.errors.invalidAngolaNif;
  }
  if (msg === 'ALVARA_EXPIRED_BADGE_BLOCKED') {
    return bundle.errors.alvaraExpiredBadgeBlocked;
  }
  if (msg === 'ALVARA_EXEMPTION_REASON_REQUIRED') {
    return bundle.errors.alvaraExemptionReasonRequired;
  }
  if (msg === 'COMPLIANCE_DOC_INVALID_TYPE') {
    return bundle.errors.complianceDocInvalidType;
  }
  if (msg === 'COMPLIANCE_DOC_TOO_LARGE') {
    return bundle.errors.complianceDocTooLarge;
  }
  if (msg === 'COMPLIANCE_DOC_UNAUTHORIZED') {
    return bundle.errors.complianceDocUnauthorized;
  }
  if (msg === 'COMPLIANCE_DOC_READ_FAILED' || msg === 'COMPLIANCE_DOC_INVALID_PATH') {
    return bundle.errors.complianceDocReadFailed;
  }
  if (msg === 'NATIONALITY_REQUIRED') {
    return bundle.errors.nationalityRequired;
  }
  if (msg === 'NATIONALITY_OTHER_REQUIRED') {
    return bundle.errors.nationalityOtherRequired;
  }
  if (msg === 'REVIEW_EXISTENCE_REQUIRED') {
    return bundle.errors.reviewExistenceRequired;
  }
  if (msg === 'REVIEW_NIGHTS_REQUIRED') {
    return bundle.errors.reviewNightsRequired;
  }
  if (msg === 'GPS_UNSUPPORTED' || msg.includes('não suporta geolocalização GPS')) {
    return bundle.errors.gpsUnsupported;
  }
  if (msg === 'GPS_ENTITY_FETCH_FAIL') {
    return bundle.errors.gpsEntityFetchFail;
  }
  if (msg === 'GPS_DENIED' || msg.includes('Permissão de localização recusada')) {
    return bundle.errors.gpsDenied;
  }
  if (msg === 'GPS_UNAVAILABLE' || msg.includes('Sinal GPS indisponível')) {
    return bundle.errors.gpsUnavailable;
  }
  if (msg === 'OFFLINE_INDEXEDDB_UNAVAILABLE' || msg.includes('IndexedDB indisponível')) {
    return bundle.errors.offlineIndexedDbUnavailable;
  }
  if (msg === 'OFFLINE_OPEN_ERROR' || msg.includes('Erro ao abrir armazenamento offline')) {
    return bundle.errors.offlineOpenError;
  }
  if (msg === 'OFFLINE_READ_ERROR' || msg.includes('Erro ao ler pacotes offline')) {
    return bundle.errors.offlineReadError;
  }
  if (msg === 'OFFLINE_INVALID_PROVINCE' || msg.includes('Província inválida para pacote')) {
    return bundle.errors.offlineInvalidProvince;
  }
  if (msg === 'OFFLINE_SAVE_ERROR' || msg.includes('Falha ao guardar mapa offline')) {
    return bundle.errors.offlineSaveError;
  }
  if (msg === 'OFFLINE_DELETE_ERROR' || msg.includes('Falha ao remover pacote offline')) {
    return bundle.errors.offlineDeleteError;
  }

  return msg && !msg.startsWith('auth/') ? msg : bundle.errors.generic;
}
