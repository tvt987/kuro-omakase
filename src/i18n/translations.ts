import type { OccasionId } from '../engines/reservation';
import type { SeatValidationCode } from '../engines/seating';

export type Lang = 'en' | 'vi';

export interface Translations {
  brandSubtitle: string;
  themeToggle: {
    sumiNight: string;
    washiDay: string;
  };
  nav: {
    floorplan: string;
    menus: string;
    provenanceLab: string;
    pairingLab: string;
    checkout: string;
    invitations: string;
  };
  hero: {
    sealPill: string;
    headline: string;
    subcopy: string;
    ctaPrimary: string;
    ctaSecondary: string;
    statSeatsLabel: string;
    statSeatsValue: string;
    statWavesLabel: string;
    statWavesValue: string;
    statSourceLabel: string;
    statSourceValue: string;
    statDepositLabel: string;
    statDepositValue: string;
    captionTitle: string;
    captionSub: string;
    liveTag: string;
  };
  floorplan: {
    eyebrow: string;
    title: string;
    subtitle: string;
    selectDate: string;
    selectWave: string;
    partySize: string;
    guestsSuffix: string;
    autoSelectBtn: string;
    clearBtn: string;
    seatsOpen: string;
    tatamiOpen: string;
    tatamiBooked: string;
    legendAvailable: string;
    legendSelected: string;
    legendOccupied: string;
    legendItamae: string;
    telemetryTitle: string;
    selectedSeatsLabel: string;
    noneSelected: string;
    chefProximityLabel: string;
    sightlineLabel: string;
    statusReady: string;
    orphanAdvisory: string;
    proceedToMenu: string;
    validation: Record<SeatValidationCode, string>;
    svgLabels: {
      itamae: string;
      itamaeName: string;
      hearth: string;
      sommelier: string;
      tokonoma: string;
      hinokiSlab: string;
      shojiScreen: string;
      tatamiTitle: string;
      tatamiCap: string;
      entrance: string;
    };
  };
  menus: {
    eyebrow: string;
    title: string;
    subtitle: string;
    recommended: string;
    perGuest: string;
    coursesWord: string;
    selectedCourse: string;
    selectCourse: string;
    dietaryTitle: string;
    dietarySubtitle: string;
    dietaryReset: string;
    accommodatedSummary: (safe: number, sub: number, total: number) => string;
    progressionTitle: string;
    originalSafe: string;
    chefSubBadge: string;
    replacesLabel: string;
    pairingTitle: string;
    pairingSubtitle: string;
    alcoholConflictTitle: string;
    alcoholConflictBody: string;
    switchToTeaBtn: string;
    zeroAlcoholTag: string;
    alcoholTag: string;
    complimentary: string;
  };
  pairingLab: {
    eyebrow: string;
    title: string;
    subtitle: string;
    constraintsTitle: string;
    resetConstraints: string;
    tiersTitle: string;
    safetyLockTitle: string;
    safetyLockBody: string;
    metricFlightTotal: string;
    metricAbvProfile: string;
    metricCaffeineProfile: string;
    metricHarmonicBalance: string;
    zeroProofLabel: string;
    standardDrinksUnit: string;
    caffeineUnit: string;
    noCaffeineLabel: string;
    flavorArcTitle: string;
    flavorArcHint: string;
    legendUmami: string;
    legendAcidity: string;
    legendRichness: string;
    legendSubstituted: string;
    inspectorCourseLabel: string;
    inspectorOriginalCatch: string;
    inspectorChefSub: string;
    inspectorOriginalSafe: string;
    inspectorPairedPour: string;
    inspectorParityLabel: string;
    ledgerAllTab: string;
    ledgerSubOnlyTab: string;
    attachButton: string;
    attachedSuccess: string;
    jumpToCheckout: string;
    attachPreviewLabel: string;
  };
  provenanceLab: {
    eyebrow: string;
    title: string;
    subtitle: string;
    mapTitle: string;
    mapSubtitle: string;
    hoursSinceAuctionLabel: string;
    coreTempLabel: string;
    coldChainVerifiedLabel: string;
    vesselMethodLabel: string;
    jukuseiTitle: string;
    jukuseiDayLabel: string;
    jukuseiPeakWindowLabel: string;
    jukuseiUmamiLabel: string;
    jukuseiFirmnessLabel: string;
    statusEarly: string;
    statusPeak: string;
    statusPastPeak: string;
    syncProfileBtn: string;
    sommelierTitle: string;
    sommelierSubtitle: string;
    modeSake: string;
    modeTea: string;
    axisFat: string;
    axisUmami: string;
    axisBrine: string;
    axisSmoke: string;
    compatibilityLabel: string;
    servingTempLabel: string;
    smvLabel: string;
    acidityLabel: string;
    seimaibuaiLabel: string;
    teaCraftLabel: string;
    rationaleLabel: string;
    alternativesTitle: string;
    buyoutTitle: string;
    buyoutSubtitle: string;
    buyoutGuestsLabel: string;
    buyoutSeatsUnit: string;
    buyoutMenuLabel: string;
    buyoutPairingLabel: string;
    buyoutCellarLabel: string;
    buyoutMenuSubtotal: string;
    buyoutPairingSubtotal: string;
    buyoutCellarSubtotal: string;
    buyoutServiceCharge: string;
    buyoutVat: string;
    buyoutGrandTotal: string;
    buyoutDeposit30: string;
    buyoutBalance70: string;
    buyoutPerGuest: string;
  };
  checkout: {
    eyebrow: string;
    title: string;
    subtitle: string;
    guestSectionTitle: string;
    fullName: string;
    fullNamePlaceholder: string;
    email: string;
    emailPlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    occasion: string;
    occasions: Record<OccasionId, string>;
    notes: string;
    notesPlaceholder: string;
    summaryTitle: string;
    diningDate: string;
    seatingWave: string;
    assignedSeats: string;
    tastingTier: string;
    beveragePairing: string;
    dietaryProtocol: string;
    noneDietary: string;
    courseSubtotal: string;
    pairingSubtotal: string;
    tatamiFee: string;
    tatamiWaived: string;
    serviceCharge: string;
    vat: string;
    grandTotal: string;
    depositDueNow: string;
    balanceAtTable: string;
    vietQrTitle: string;
    vietQrSubtitle: string;
    bankLabel: string;
    accountLabel: string;
    holderLabel: string;
    memoLabel: string;
    copyBtn: string;
    copiedBtn: string;
    confirmBtn: string;
    fixSeatFirst: string;
    missingGuestFields: string;
    policyNote: string;
  };
  invitation: {
    eyebrow: string;
    formalTitle: string;
    confirmedBadge: string;
    bookingRef: string;
    issuedTo: string;
    dateAndWave: string;
    seatingAssignment: string;
    culinarySelection: string;
    dietaryNotes: string;
    financialSummary: string;
    depositPaidLabel: string;
    balanceLabel: string;
    checkInPassLabel: string;
    checkInPassHint: string;
    etiquetteTitle: string;
    etiquetteBody: string;
    addressLabel: string;
    printPdfBtn: string;
    downloadIcsBtn: string;
    downloadQrSvgBtn: string;
    closeBtn: string;
    vaultTitle: string;
    vaultEmpty: string;
    viewInvitationBtn: string;
    releaseSeatBtn: string;
  };
  footer: {
    address: string;
    hours: string;
    craftedBy: string;
  };
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  en: {
    brandSubtitle: 'Kyoto Craft · District 1, Saigon · v4.0',
    themeToggle: {
      sumiNight: 'Sumi',
      washiDay: 'Washi',
    },
    nav: {
      floorplan: 'Hinoki Counter',
      menus: 'Tasting Menus',
      provenanceLab: 'Provenance & Sommelier',
      pairingLab: 'Allergen Lab',
      checkout: 'Deposit & Reserve',
      invitations: 'Invitations',
    },
    hero: {
      sealPill: '14 SEATS ONLY · TOYOSU AIR-FLOWN DAILY',
      headline: 'Silence, Hinoki Cedar & The Fleeting Season',
      subcopy:
        'An intimate 10-seat single-slab Kiso Hinoki counter and 4-seat Private Tatami sanctuary. Reserve your exact sightline before Head Itamae Kenji Takahashi.',
      ctaPrimary: 'Reserve Your Hinoki Seat',
      ctaSecondary: 'Explore Seasonal Courses',
      statSeatsLabel: 'Total Capacity',
      statSeatsValue: '14 Seats',
      statWavesLabel: 'Nightly Waves',
      statWavesValue: '18:00 · 20:30',
      statSourceLabel: 'Fish Provenance',
      statSourceValue: 'Toyosu & Oma',
      statDepositLabel: 'Deposit Policy',
      statDepositValue: '30% Instant',
      captionTitle: '14-Day Dry-Aged Hon-Maguro Otoro',
      captionSub: 'Akazu red-vinegar shari on hand-thrown Bizen stoneware',
      liveTag: 'LIVE FLOORPLAN OPEN',
    },
    floorplan: {
      eyebrow: 'STEP 01 · ARCHITECTURAL SEATING',
      title: '14-Seat Hinoki Counter & Private Tatami Floorplan',
      subtitle:
        'Select your evening, service wave, and exact seat along the single-slab Kiso cypress counter — or claim the enclosed shoji Tatami room for 4–6 guests.',
      selectDate: 'Dining Evening',
      selectWave: 'Seating Wave',
      partySize: 'Party Size',
      guestsSuffix: 'Guests',
      autoSelectBtn: 'Auto-Pick Best Chef View',
      clearBtn: 'Clear',
      seatsOpen: 'seats open',
      tatamiOpen: 'Tatami Open',
      tatamiBooked: 'Tatami Reserved',
      legendAvailable: 'Available',
      legendSelected: 'Your Selection',
      legendOccupied: 'Reserved',
      legendItamae: 'Head Itamae Sightline',
      telemetryTitle: 'Seat Allocation Telemetry',
      selectedSeatsLabel: 'Assigned Seats',
      noneSelected: 'No seat selected yet',
      chefProximityLabel: 'Chef-View Proximity',
      sightlineLabel: 'Culinary Vantage',
      statusReady: 'Seat lock verified — ready for seasonal tasting selection.',
      orphanAdvisory:
        'Hospitality tip: This placement leaves one single orphan seat beside it; consider shifting one seat or clicking Auto-Pick.',
      proceedToMenu: 'Proceed to Seasonal Kaiseki',
      validation: {
        VALID: 'Allocation verified',
        NO_SEAT_SELECTED: 'Click available seats on the Hinoki counter or Private Tatami room.',
        SEAT_OCCUPIED: 'One or more selected seats are already reserved for this wave.',
        MIXED_ZONES: 'Counter seats and Private Tatami room cannot be combined in one booking.',
        PARTY_SEAT_MISMATCH: 'Please select exact counter seats matching your party size.',
        NON_CONTIGUOUS: 'Counter groups of 2+ guests must choose adjacent contiguous seats.',
        TATAMI_MIN_GUESTS: 'Private Tatami Sanctuary requires a minimum of 4 guests.',
        TATAMI_MAX_GUESTS: 'Private Tatami Sanctuary accommodates up to 6 guests maximum.',
      },
      svgLabels: {
        itamae: 'HEAD ITAMAE STAGE',
        itamaeName: 'Kenji Takahashi',
        hearth: 'BINCHOTAN HEARTH',
        sommelier: 'SAKE CELLAR',
        tokonoma: 'PINE TOKONOMA',
        hinokiSlab: 'SINGLE-SLAB KISO HINOKI COUNTER',
        shojiScreen: 'CEDAR SHOJI',
        tatamiTitle: 'PRIVATE TATAMI',
        tatamiCap: '4–6 PAX · T1–T4',
        entrance: 'NOREN ENTRANCE',
      },
    },
    menus: {
      eyebrow: 'STEP 02 · SHUN AUTUMN–WINTER PROGRESSION',
      title: 'Seasonal Kaiseki Tasting & Sommelier Matrix',
      subtitle:
        'Every tasting menu is prepared fresh from the morning Toyosu flight. Toggle dietary restrictions below to preview exact Chef substitutions in real time.',
      recommended: 'Chef Signature',
      perGuest: '/ guest',
      coursesWord: 'Courses',
      selectedCourse: 'Selected Course',
      selectCourse: 'Choose This Menu',
      dietaryTitle: 'Interactive Allergen & Dietary Accommodation',
      dietarySubtitle:
        'Our kitchen prepares bespoke substitutions without compromising Edomae craftsmanship.',
      dietaryReset: 'Clear Filters',
      accommodatedSummary: (safe, sub, total) =>
        `${total}/${total} courses accommodated · ${safe} original, ${sub} custom chef substitutions`,
      progressionTitle: 'Course-by-Course Progression',
      originalSafe: 'Original Course · Safe',
      chefSubBadge: 'Chef Substitution Active',
      replacesLabel: 'Replaces:',
      pairingTitle: 'Sommelier Sake, Burgundy & Tea Pairing',
      pairingSubtitle:
        'Precision glassware pairings curated by Head Sommelier Haruka Sato.',
      alcoholConflictTitle: 'Alcohol-Free Protocol Active',
      alcoholConflictBody:
        'Your current beverage pairing contains alcohol. Switch to our Kyoto Ceremonial Tea Pairing for 5 zero-proof single-origin infusions.',
      switchToTeaBtn: 'Switch to Kyoto Tea Pairing',
      zeroAlcoholTag: 'Zero Alcohol',
      alcoholTag: 'Vintage & Sake',
      complimentary: 'Complimentary',
    },
    pairingLab: {
      eyebrow: 'STEP 02B · SOMMELIER & 18-COURSE ALLERGEN LAB',
      title: 'Seasonal Sake/Tea Pairing Flight & Allergen Substitution Lab',
      subtitle:
        'Simulate exact Toyosu & Kyushu equivalent-value chef substitutions across our 18-course seasonal omakase, inspect the live umami-acidity-richness arc, and attach your dietary & pairing protocol directly to your Hinoki seat lock.',
      constraintsTitle: 'Dietary & Allergen Protocol Toggles',
      resetConstraints: 'Reset Protocols',
      tiersTitle: 'Select Pairing Flight Tier',
      safetyLockTitle: '0.0% ABV Sommelier Safety Lock Active',
      safetyLockBody:
        'Alcohol-Free Artisanal Tea protocol automatically switched your flight to the Kyoto Single-Estate Cold-Brew Tea Flight (strictly 0.0% ABV across all 6 infusions).',
      metricFlightTotal: 'Flight Pricing (Per Guest · Party)',
      metricAbvProfile: 'Alcohol & Pour Profile',
      metricCaffeineProfile: 'Tea Caffeine & L-Theanine',
      metricHarmonicBalance: '18-Course Flavor Arc Fidelity',
      zeroProofLabel: '0.0% ABV · Zero-Proof',
      standardDrinksUnit: 'std drinks / guest',
      caffeineUnit: 'mg caffeine / guest',
      noCaffeineLabel: '0 mg caffeine (Sake / Wine)',
      flavorArcTitle: 'Interactive 18-Course Umami · Acidity · Richness Arc',
      flavorArcHint: 'Click any course node (01–18) to inspect substitution & sommelier pour',
      legendUmami: 'Umami',
      legendAcidity: 'Acidity',
      legendRichness: 'Richness',
      legendSubstituted: 'Substituted Course',
      inspectorCourseLabel: 'Course Inspection',
      inspectorOriginalCatch: 'Original Toyosu / Kyushu Catch',
      inspectorChefSub: 'Chef Seasonal Substitution (100% Parity)',
      inspectorOriginalSafe: 'Original Course Preserved · Safe',
      inspectorPairedPour: 'Paired Sommelier Pour',
      inspectorParityLabel: 'Value Parity',
      ledgerAllTab: 'All 18 Courses',
      ledgerSubOnlyTab: 'Substituted Only',
      attachButton: 'Attach Dietary & Pairing Notes to Hinoki Reservation',
      attachedSuccess: 'Dietary protocol & pairing flight synced to your Hinoki Reservation Folio.',
      jumpToCheckout: 'Review in Deposit Checkout',
      attachPreviewLabel: 'Protocol Line Appended to Kitchen & Sommelier Notes',
    },
    provenanceLab: {
      eyebrow: 'STEP 02C · v4.0 COLD-CHAIN PROVENANCE & SOMMELIER STUDIO',
      title: 'Toyosu Cold-Chain Provenance, Jukusei Aging & Sommelier Lab',
      subtitle:
        'Trace morning Japanese coastal harvests from Toyosu Auction to our Saigon Hinoki aging cabinet, model real-time Jukusei inosinate umami curves, compute chemical Sake/Tea pairings, and configure exclusive Private Counter Buyouts.',
      mapTitle: 'Toyosu → Saigon Cold-Chain Catch Provenance Map',
      mapSubtitle: 'Select any seasonal harvest port or neta below to trace transit telemetry & wet-aging biochemistry',
      hoursSinceAuctionLabel: 'Hours Since Auction',
      coreTempLabel: 'Cold-Chain Core Temp',
      coldChainVerifiedLabel: '0.4°C–1.8°C Cold-Chain Verified',
      vesselMethodLabel: 'Harvest & Ikejime Method',
      jukuseiTitle: 'Interactive Wet-Aging (Jukusei 熟成) Umami Curve',
      jukuseiDayLabel: 'Aging Day',
      jukuseiPeakWindowLabel: 'Peak Serving Window',
      jukuseiUmamiLabel: 'Inosinate Umami (IMP)',
      jukuseiFirmnessLabel: 'Texture Firmness',
      statusEarly: 'Early Maturation · Crisp Rigor',
      statusPeak: 'Peak Shun Window · Serve Now',
      statusPastPeak: 'Past Peak · Beyond Itamae Limit',
      syncProfileBtn: 'Load Neta Profile into Sommelier Lab',
      sommelierTitle: 'Master Sake & Rare Japanese Tea Chemical Pairing Engine',
      sommelierSubtitle: 'Dial course chemistry or load a Toyosu neta to compute compatibility, exact serving temperature (5°C Yukibie → 50°C Atsukan), SMV, Acidity & Seimaibuai.',
      modeSake: 'Artisanal Sake Flight',
      modeTea: 'Rare Japanese Tea (0.0% ABV)',
      axisFat: 'Fat Richness',
      axisUmami: 'Umami Intensity',
      axisBrine: 'Brine / Delicacy',
      axisSmoke: 'Smoke / Binchotan Char',
      compatibilityLabel: 'Compatibility Score',
      servingTempLabel: 'Exact Serving Temp',
      smvLabel: 'Nihonshu-do (SMV)',
      acidityLabel: 'Acidity',
      seimaibuaiLabel: 'Seimaibuai (Polish)',
      teaCraftLabel: 'Tea Craft Protocol',
      rationaleLabel: 'Head Sommelier Rationale',
      alternativesTitle: 'Ranked Cellar Alternatives',
      buyoutTitle: 'Private Hinoki Counter Buyout & Cellar Allocation Calculator',
      buyoutSubtitle: 'Reserve the entire Kiso Hinoki sanctuary for 6–12 guests with bespoke seasonal courses, pairing flights, and rare vault bottles.',
      buyoutGuestsLabel: 'Private Counter Seats',
      buyoutSeatsUnit: 'Seats',
      buyoutMenuLabel: 'Seasonal Buyout Menu Tier',
      buyoutPairingLabel: 'Sake / Zero-Proof Tea Tier',
      buyoutCellarLabel: 'Rare Cellar Bottle Allocation',
      buyoutMenuSubtotal: 'Counter Menu Subtotal',
      buyoutPairingSubtotal: 'Pairing Flight Subtotal',
      buyoutCellarSubtotal: 'Cellar Vault Allocation',
      buyoutServiceCharge: 'Private Sanctuary Service Charge (10%)',
      buyoutVat: 'Value-Added Tax (8% VAT)',
      buyoutGrandTotal: 'Total Private Buyout Investment',
      buyoutDeposit30: '30% Instant Private Deposit',
      buyoutBalance70: '70% Balance Prior to Seating',
      buyoutPerGuest: 'Effective Total / Guest',
    },
    checkout: {
      eyebrow: 'STEP 03 · DEPOSIT & VIP ISSUANCE',
      title: 'Table Deposit Checkout & Instant VietQR',
      subtitle:
        'A 30% deposit secures your seats and morning Toyosu fish allocation. Remaining 70% is settled gracefully tableside.',
      guestSectionTitle: 'Guest Concierge Details',
      fullName: 'Full Name',
      fullNamePlaceholder: 'e.g., Tran Hoang Minh',
      email: 'Email Address',
      emailPlaceholder: 'guest@domain.com',
      phone: 'Mobile / WhatsApp',
      phonePlaceholder: '+84 909 123 456',
      occasion: 'Dining Occasion',
      occasions: {
        quiet_evening: 'Quiet Culinary Evening',
        anniversary: 'Anniversary Celebration',
        business_hosting: 'Executive / Private Hosting',
        birthday: 'Birthday Omakase',
      },
      notes: 'Special Notes for the Itamae',
      notesPlaceholder: 'Left-handed seating note, celebration calligraphy card, sake preference...',
      summaryTitle: 'Reservation Folio',
      diningDate: 'Date',
      seatingWave: 'Wave',
      assignedSeats: 'Seats',
      tastingTier: 'Tasting Course',
      beveragePairing: 'Pairing',
      dietaryProtocol: 'Dietary Protocol',
      noneDietary: 'No restrictions (Standard Shun)',
      courseSubtotal: 'Tasting Menu Subtotal',
      pairingSubtotal: 'Sommelier Pairing Subtotal',
      tatamiFee: 'Private Tatami Sanctuary Fee',
      tatamiWaived: 'Complimentary with Kuro Grand',
      serviceCharge: 'Service Charge (5%)',
      vat: 'Value-Added Tax (10% VAT)',
      grandTotal: 'Estimated Evening Total',
      depositDueNow: '30% Reservation Deposit Due Now',
      balanceAtTable: '70% Balance Settled at Table',
      vietQrTitle: 'Instant VietQR · Techcombank',
      vietQrSubtitle: 'Scan with any Vietnamese banking app (EMVCo NAPAS 247)',
      bankLabel: 'Bank',
      accountLabel: 'Account No.',
      holderLabel: 'Beneficiary',
      memoLabel: 'Transfer Reference',
      copyBtn: 'Copy',
      copiedBtn: 'Copied',
      confirmBtn: 'Confirm 30% Deposit & Issue VIP Invitation',
      fixSeatFirst: 'Complete a valid seat selection in Step 01 first.',
      missingGuestFields: 'Please enter guest full name, email, and mobile number.',
      policyNote:
        'Demo reservation checkout: confirming immediately locks your chosen seats in local storage and issues a printable A4 invitation & .ics calendar pass.',
    },
    invitation: {
      eyebrow: 'CONFIRMED VIP INVITATION · KURO SANCTUARY',
      formalTitle: 'Formal Counter Invitation',
      confirmedBadge: 'DEPOSIT VERIFIED · SEATS LOCKED',
      bookingRef: 'Reference Code',
      issuedTo: 'Prepared Exclusively For',
      dateAndWave: 'Evening & Seating Wave',
      seatingAssignment: 'Assigned Sanctuary Seats',
      culinarySelection: 'Kaiseki & Sommelier Folio',
      dietaryNotes: 'Kitchen Dietary Protocol',
      financialSummary: 'Settlement Ledger',
      depositPaidLabel: '30% Deposit Received',
      balanceLabel: 'Balance Due Tableside',
      checkInPassLabel: 'SVG QR Check-In Pass',
      checkInPassHint: 'Present at the wooden Noren entrance 10 minutes prior to seating.',
      etiquetteTitle: 'Sanctuary Etiquette',
      etiquetteBody:
        'To honor the delicate aroma of hand-planed Kiso Hinoki and freshly grated Shizuoka wasabi, kindly refrain from wearing heavy perfume or cologne.',
      addressLabel: '18A Ngo Van Nam, Ben Nghe, District 1, Ho Chi Minh City',
      printPdfBtn: 'Print / Save A4 PDF',
      downloadIcsBtn: 'Download .ics Calendar',
      downloadQrSvgBtn: 'Export QR Pass SVG',
      closeBtn: 'Return to Sanctuary',
      vaultTitle: 'Your Confirmed Invitations',
      vaultEmpty: 'No reservations issued in this browser yet. Complete a booking above to unlock your VIP pass.',
      viewInvitationBtn: 'Open A4 Invitation',
      releaseSeatBtn: 'Release Seats',
    },
    footer: {
      address: '18A Ngo Van Nam, Ben Nghe Ward, District 1, Ho Chi Minh City',
      hours: 'Tuesday – Sunday · First Seating 18:00 · Second Seating 20:30',
      craftedBy: 'Crafted by TVT Studio · Kuro Omakase v4.0 3D Kyoto Hinoki Counter & Cold-Chain Platform',
    },
  },
  vi: {
    brandSubtitle: 'Tinh Hoa Kyoto · Quận 1, Sài Gòn · v4.0',
    themeToggle: {
      sumiNight: 'Sumi',
      washiDay: 'Washi',
    },
    nav: {
      floorplan: 'Quầy Hinoki',
      menus: 'Thực Đơn Mùa',
      provenanceLab: 'Truy Xuất & Sommelier',
      pairingLab: 'Phòng Dị Ứng',
      checkout: 'Đặt Cọc 30%',
      invitations: 'Thiệp Mời VIP',
    },
    hero: {
      sealPill: 'DUY NHẤT 14 GHẾ · HẢI SẢN TOYOSU BAY TRONG NGÀY',
      headline: 'Tĩnh Lặng, Gỗ Hinoki & Mỹ Vị Bốn Mùa',
      subcopy:
        'Không gian nguyên bản với quầy gỗ tuyết tùng Kiso Hinoki nguyên khối 10 chỗ và Phòng Tatami 4–6 khách. Tự tay chọn đúng vị trí trước mặt Bếp Trưởng Kenji Takahashi.',
      ctaPrimary: 'Chọn Ghế Quầy Hinoki',
      ctaSecondary: 'Khám Phá Thực Đơn Kaiseki',
      statSeatsLabel: 'Quy Mô Phục Vụ',
      statSeatsValue: '14 Chỗ Ngồi',
      statWavesLabel: 'Hai Ca Phục Vụ',
      statWavesValue: '18:00 · 20:30',
      statSourceLabel: 'Nguồn Hải Sản',
      statSourceValue: 'Chợ Toyosu',
      statDepositLabel: 'Giữ Chỗ Nguyên Liệu',
      statDepositValue: 'Đặt Cọc 30%',
      captionTitle: 'Đại Bụng Cá Ngừ Hon-Maguro Ủ Khô 14 Ngày',
      captionSub: 'Cơm giấm đỏ Akazu ấm 37°C trên gốm đen Bizen thủ công',
      liveTag: 'SƠ ĐỒ GHẾ TRỰC TIẾP',
    },
    floorplan: {
      eyebrow: 'BƯỚC 01 · KIẾN TRÚC CHỖ NGỒI',
      title: 'Sơ Đồ 14 Ghế Quầy Hinoki & Phòng Tatami Riêng Tư',
      subtitle:
        'Chọn ngày dùng bữa, khung giờ phục vụ và chính xác vị trí trên quầy gỗ Hinoki — hoặc giữ trọn Phòng Tatami cửa trượt shoji cho nhóm 4–6 thực khách.',
      selectDate: 'Ngày Dùng Bữa',
      selectWave: 'Ca Phục Vụ',
      partySize: 'Số Thực Khách',
      guestsSuffix: 'Khách',
      autoSelectBtn: 'Tự Chọn Góc Bếp Trưởng Đẹp Nhất',
      clearBtn: 'Bỏ Chọn',
      seatsOpen: 'chỗ trống',
      tatamiOpen: 'Tatami Còn Trống',
      tatamiBooked: 'Tatami Đã Đặt',
      legendAvailable: 'Còn Trống',
      legendSelected: 'Đang Chọn',
      legendOccupied: 'Đã Khóa Chỗ',
      legendItamae: 'Tầm Nhìn Bếp Trưởng',
      telemetryTitle: 'Thông Số Vị Trí Đã Chọn',
      selectedSeatsLabel: 'Mã Ghế Giữ Chỗ',
      noneSelected: 'Chưa chọn ghế nào',
      chefProximityLabel: 'Độ Cận Cảnh Bếp Trưởng',
      sightlineLabel: 'Trải Nghiệm Tầm Nhìn',
      statusReady: 'Đã xác thực sơ đồ chỗ ngồi — sẵn sàng chọn thực đơn Kaiseki.',
      orphanAdvisory:
        'Gợi ý tinh tế: Vị trí này để trống lẻ 1 ghế kế bên; bạn có thể dịch sang 1 ghế hoặc bấm Tự Chọn Góc Đẹp.',
      proceedToMenu: 'Tiếp Tục Chọn Thực Đơn',
      validation: {
        VALID: 'Vị trí chỗ ngồi hợp lệ',
        NO_SEAT_SELECTED: 'Vui lòng chạm chọn ghế trống trên quầy Hinoki hoặc Phòng Tatami.',
        SEAT_OCCUPIED: 'Một hoặc nhiều ghế bạn chọn đã có khách đặt trước trong ca này.',
        MIXED_ZONES: 'Không thể kết hợp ghế Quầy Hinoki và Phòng Tatami trong cùng một đơn đặt.',
        PARTY_SEAT_MISMATCH: 'Vui lòng chọn đúng số ghế quầy khớp với số lượng thực khách.',
        NON_CONTIGUOUS: 'Nhóm từ 2 khách tại quầy vui lòng chọn các ghế liền kề nhau.',
        TATAMI_MIN_GUESTS: 'Phòng Tatami Riêng Tư yêu cầu tối thiểu 4 thực khách.',
        TATAMI_MAX_GUESTS: 'Phòng Tatami Riêng Tư phục vụ tối đa 6 thực khách.',
      },
      svgLabels: {
        itamae: 'KHU VỰC BẾP TRƯỞNG',
        itamaeName: 'Kenji Takahashi',
        hearth: 'BẾP THAN BINCHOTAN',
        sommelier: 'HẦM RƯỢU SAKE',
        tokonoma: 'TIỂU CẢNH BONSAI',
        hinokiSlab: 'QUẦY GỖ KISO HINOKI NGUYÊN KHỐI',
        shojiScreen: 'CỬA SHOJI',
        tatamiTitle: 'PHÒNG TATAMI',
        tatamiCap: '4–6 KHÁCH · T1–T4',
        entrance: 'LỐI VÀO RÈM NOREN',
      },
    },
    menus: {
      eyebrow: 'BƯỚC 02 · THỰC ĐƠN THU – ĐÔNG (SHUN)',
      title: 'Thực Đơn Kaiseki Theo Mùa & Ma Trận Ghép Cặp Rượu',
      subtitle:
        'Toàn bộ nguyên liệu được nhập trực tiếp từ phiên đấu giá sáng Toyosu. Bật bộ lọc dị ứng bên dưới để xem ngay món thay thế do Bếp Trưởng thiết kế.',
      recommended: 'Tuyệt Phẩm Đề Xuất',
      perGuest: '/ khách',
      coursesWord: 'Món',
      selectedCourse: 'Đang Chọn Thực Đơn Này',
      selectCourse: 'Chọn Thực Đơn Này',
      dietaryTitle: 'Bộ Lọc Dị Ứng & Chế Độ Ăn Tương Tác',
      dietarySubtitle:
        'Bếp Kuro tự động tinh chỉnh món thay thế chuẩn mực Edomae không làm giảm chất lượng trải nghiệm.',
      dietaryReset: 'Xóa Bộ Lọc',
      accommodatedSummary: (safe, sub, total) =>
        `Đáp ứng trọn vẹn ${total}/${total} món · ${safe} món nguyên bản, ${sub} món thay thế riêng`,
      progressionTitle: 'Trình Tự Từng Món Trong Thực Đơn',
      originalSafe: 'Nguyên Bản · An Toàn',
      chefSubBadge: 'Món Thay Thế Của Bếp Trưởng',
      replacesLabel: 'Thay cho:',
      pairingTitle: 'Ma Trận Ghép Cặp Sake, Burgundy & Trà Đạo',
      pairingSubtitle:
        'Tuyển chọn ly pha lê thủ công bởi Chuyên gia Sommelier Haruka Sato.',
      alcoholConflictTitle: 'Đang Bật Chế Độ Không Cồn',
      alcoholConflictBody:
        'Gói đồ uống hiện tại có chứa cồn. Chuyển sang Ghép Cặp Trà Đạo Kyoto với 5 phẩm trà ủ lạnh nguyên bản không cồn.',
      switchToTeaBtn: 'Chuyển Sang Trà Đạo Kyoto',
      zeroAlcoholTag: 'Không Cồn',
      alcoholTag: 'Sake & Rượu Vang',
      complimentary: 'Miễn Phí',
    },
    pairingLab: {
      eyebrow: 'BƯỚC 02B · PHÒNG THỬ RƯỢU & THAY THẾ 18 MÓN',
      title: 'Phòng Thử Sake / Trà Đạo & Chuyển Đổi Dị Ứng 18 Món',
      subtitle:
        'Mô phỏng chính xác món thay thế đồng giá trị từ đấu giá Toyosu & Kyushu qua hành trình 18 món theo mùa, theo dõi đường cong Umami – Độ Chua – Độ Béo trực quan và đính kèm ngay vào đơn đặt ghế Hinoki.',
      constraintsTitle: 'Bộ Lọc Chế Độ Ăn & Dị Ứng Nguyên Liệu',
      resetConstraints: 'Xóa Lựa Chọn',
      tiersTitle: 'Chọn Hạng Hành Trình Đồ Uống',
      safetyLockTitle: 'Đã Kích Hoạt Khóa An Toàn 0.0% Cồn',
      safetyLockBody:
        'Chế độ Không Cồn đã tự động chuyển gói đồ uống sang Hành Trình Trà Lạnh Đơn Vườn Kyoto (cam kết 0.0% ABV tuyệt đối trên cả 6 phẩm trà).',
      metricFlightTotal: 'Chi Phí Ghép Cặp (1 Khách · Cả Bàn)',
      metricAbvProfile: 'Nồng Độ Cồn & Định Lượng',
      metricCaffeineProfile: 'Hàm Lượng Caffeine & Trà Đạo',
      metricHarmonicBalance: 'Độ Cân Bằng Đường Cong 18 Món',
      zeroProofLabel: '0.0% ABV · Không Cồn',
      standardDrinksUnit: 'đơn vị cồn / khách',
      caffeineUnit: 'mg caffeine / khách',
      noCaffeineLabel: '0 mg caffeine (Sake / Vang)',
      flavorArcTitle: 'Biểu Đồ Đường Cong Hương Vị 18 Món (Umami · Chua · Béo)',
      flavorArcHint: 'Chạm vào bất kỳ nút món nào (01–18) để xem chi tiết thay thế & ly ghép cặp',
      legendUmami: 'Umami',
      legendAcidity: 'Độ Chua',
      legendRichness: 'Độ Béo',
      legendSubstituted: 'Món Đã Thay Thế',
      inspectorCourseLabel: 'Chi Tiết Món Đang Xem',
      inspectorOriginalCatch: 'Nguyên Liệu Gốc Toyosu / Kyushu',
      inspectorChefSub: 'Món Thay Thế Bếp Trưởng (Đồng Giá Trị 100%)',
      inspectorOriginalSafe: 'Giữ Nguyên Bản · An Toàn Tuyệt Đối',
      inspectorPairedPour: 'Ly Đồ Uống Ghép Cặp',
      inspectorParityLabel: 'Bảo Toàn Giá Trị',
      ledgerAllTab: 'Đủ 18 Món',
      ledgerSubOnlyTab: 'Chỉ Món Thay Thế',
      attachButton: 'Đính Kèm Ghi Chú Dị Ứng & Đồ Uống Vào Đơn Hinoki',
      attachedSuccess: 'Đã đồng bộ chế độ dị ứng và hành trình đồ uống vào Chi Tiết Đặt Chỗ Hinoki.',
      jumpToCheckout: 'Xem Tại Mục Đặt Cọc',
      attachPreviewLabel: 'Dòng Chỉ Định Bếp & Sommelier Sẽ Được Đính Kèm',
    },
    provenanceLab: {
      eyebrow: 'BƯỚC 02C · v4.0 TRUY XUẤT CHUỖI LẠNH TOYOSU & SOMMELIER',
      title: 'Phòng Thí Nghiệm Chuỗi Lạnh Toyosu, Ủ Jukusei & Master Sommelier',
      subtitle:
        'Truy vết hành trình hải sản từ các cảng đánh bắt Nhật Bản qua đấu giá Toyosu về tủ ủ Hinoki Sài Gòn, mô phỏng đường cong Umami Inosinate theo ngày ủ Jukusei, tính toán ghép cặp Sake/Trà đạo và báo giá Bao Trọn Quầy Hinoki.',
      mapTitle: 'Bản Đồ Chuỗi Lạnh Hải Sản Toyosu → Sài Gòn',
      mapSubtitle: 'Chọn bất kỳ cảng đánh bắt hoặc hải sản theo mùa để kiểm tra nhiệt độ lõi & quá trình ủ sinh học',
      hoursSinceAuctionLabel: 'Giờ Từ Phiên Đấu Giá',
      coreTempLabel: 'Nhiệt Độ Lõi Chuỗi Lạnh',
      coldChainVerifiedLabel: 'Chuẩn Chuỗi Lạnh 0.4°C–1.8°C',
      vesselMethodLabel: 'Phương Pháp Đánh Bắt & Ikejime',
      jukuseiTitle: 'Biểu Đồ Ủ Ẩm (Jukusei 熟成) — Đỉnh Umami & Độ Săn Chắc',
      jukuseiDayLabel: 'Ngày Ủ Jukusei',
      jukuseiPeakWindowLabel: 'Khung Vàng Phục Vụ',
      jukuseiUmamiLabel: 'Chỉ Số Umami (IMP)',
      jukuseiFirmnessLabel: 'Độ Săn Kết Cấu',
      statusEarly: 'Giai Đoạn Đầu · Thịt Còn Giòn Săn',
      statusPeak: 'Khung Vàng Shun · Đỉnh Mỹ Vị',
      statusPastPeak: 'Quá Đỉnh Ủ · Vượt Ngưỡng Bếp Trưởng',
      syncProfileBtn: 'Nạp Hồ Sơ Vị Vào Động Cơ Sommelier',
      sommelierTitle: 'Động Cơ Hóa Học Ghép Cặp Sake Thủ Công & Trà Nhật Quý Hiếm',
      sommelierSubtitle: 'Tinh chỉnh 4 trục hóa học món ăn để tính điểm tương thích, nhiệt độ phục vụ chính xác (5°C Yukibie → 50°C Atsukan), chỉ số SMV, Độ Chua & Tỷ Lệ Mài Gạo.',
      modeSake: 'Hành Trình Sake Thủ Công',
      modeTea: 'Trà Nhật Quý Hiếm (0.0% ABV)',
      axisFat: 'Độ Béo Ngậy',
      axisUmami: 'Cường Độ Umami',
      axisBrine: 'Vị Biển / Thanh Tao',
      axisSmoke: 'Hương Khói / Than Binchotan',
      compatibilityLabel: 'Độ Tương Thích',
      servingTempLabel: 'Nhiệt Độ Phục Vụ',
      smvLabel: 'Nihonshu-do (SMV)',
      acidityLabel: 'Độ Chua (Acidity)',
      seimaibuaiLabel: 'Seimaibuai (Mài Gạo)',
      teaCraftLabel: 'Kỹ Nghệ Phẩm Trà',
      rationaleLabel: 'Luận Giải Chuyên Gia Sommelier',
      alternativesTitle: 'Các Lựa Chọn Xếp Hạng Kế Tiếp',
      buyoutTitle: 'Tính Toán Bao Trọn Quầy Hinoki Riêng Tư & Phân Bổ Hầm Rượu',
      buyoutSubtitle: 'Bao trọn không gian gỗ Kiso Hinoki cho 6–12 thượng khách kèm thực đơn theo mùa, hành trình đồ uống và các chai quý hiếm từ hầm rượu.',
      buyoutGuestsLabel: 'Số Ghế Bao Quầy',
      buyoutSeatsUnit: 'Ghế',
      buyoutMenuLabel: 'Hạng Thực Đơn Bao Quầy',
      buyoutPairingLabel: 'Hạng Ghép Cặp Sake / Trà Đạo',
      buyoutCellarLabel: 'Phân Bổ Chai Quý Hầm Rượu',
      buyoutMenuSubtotal: 'Tạm Tính Thực Đơn Bao Quầy',
      buyoutPairingSubtotal: 'Tạm Tính Hành Trình Đồ Uống',
      buyoutCellarSubtotal: 'Phân Bổ Chai Hầm Rượu',
      buyoutServiceCharge: 'Phí Phục Vụ Không Gian Riêng (10%)',
      buyoutVat: 'Thuế GTGT (8% VAT)',
      buyoutGrandTotal: 'Tổng Ngân Sách Bao Quầy',
      buyoutDeposit30: 'Đặt Cọc Giữ Quầy Ngay (30%)',
      buyoutBalance70: '70% Thanh Toán Trước Giờ Dùng Bữa',
      buyoutPerGuest: 'Chi Phí Bình Quân / Khách',
    },
    checkout: {
      eyebrow: 'BƯỚC 03 · ĐẶT CỌC & PHÁT HÀNH THIỆP VIP',
      title: 'Thanh Toán Đặt Cọc 30% & VietQR Tức Thì',
      subtitle:
        'Khoản cọc 30% giữ chắc vị trí ghế Hinoki và định mức hải sản Toyosu đặt riêng cho bạn. 70% còn lại thanh toán nhẹ nhàng tại bàn.',
      guestSectionTitle: 'Thông Tin Thực Khách',
      fullName: 'Họ và Tên',
      fullNamePlaceholder: 'VD: Trần Hoàng Minh',
      email: 'Địa Chỉ Email',
      emailPlaceholder: 'khachhang@domain.com',
      phone: 'Số Điện Thoại / Zalo',
      phonePlaceholder: '0909 123 456',
      occasion: 'Dịp Đặc Biệt',
      occasions: {
        quiet_evening: 'Thưởng Thức Ẩm Thực Riêng Tư',
        anniversary: 'Kỷ Niệm Ngày Đặc Biệt',
        business_hosting: 'Tiếp Đãi Đối Tác Cấp Cao',
        birthday: 'Tiệc Sinh Nhật Omakase',
      },
      notes: 'Ghi Chú Riêng Cho Bếp Trưởng',
      notesPlaceholder: 'Thuận tay trái, thiệp chúc mừng thư pháp, sở thích rượu Sake...',
      summaryTitle: 'Chi Tiết Đặt Chỗ',
      diningDate: 'Ngày',
      seatingWave: 'Khung Giờ',
      assignedSeats: 'Vị Trí Ghế',
      tastingTier: 'Thực Đơn',
      beveragePairing: 'Ghép Cặp Đồ Uống',
      dietaryProtocol: 'Lưu Ý Dị Ứng',
      noneDietary: 'Không dị ứng (Nguyên bản theo mùa)',
      courseSubtotal: 'Tạm Tính Thực Đơn',
      pairingSubtotal: 'Tạm Tính Đồ Uống',
      tatamiFee: 'Phụ Thu Phòng Tatami Riêng Tư',
      tatamiWaived: 'Miễn phí khi chọn Kuro Grand',
      serviceCharge: 'Phí Phục Vụ (5%)',
      vat: 'Thuế GTGT (10% VAT)',
      grandTotal: 'Tổng Chi Phí Dự Kiến',
      depositDueNow: 'Đặt Cọc 30% Ngay Bây Giờ',
      balanceAtTable: '70% Còn Lại Thanh Toán Tại Bàn',
      vietQrTitle: 'Quét VietQR · Techcombank',
      vietQrSubtitle: 'Chuẩn EMVCo NAPAS 247 — quét trực tiếp bằng mọi app ngân hàng',
      bankLabel: 'Ngân Hàng',
      accountLabel: 'Số Tài Khoản',
      holderLabel: 'Chủ Tài Khoản',
      memoLabel: 'Nội Dung Chuyển Khoản',
      copyBtn: 'Sao Chép',
      copiedBtn: 'Đã Chép',
      confirmBtn: 'Xác Nhận Cọc 30% & Xuất Thiệp Mời VIP',
      fixSeatFirst: 'Vui lòng hoàn tất chọn ghế hợp lệ ở Bước 01 trước.',
      missingGuestFields: 'Vui lòng điền đầy đủ Họ tên, Email và Số điện thoại.',
      policyNote:
        'Chế độ đặt bàn demo thực tế: bấm xác nhận sẽ khóa ghế ngay lập tức trong bộ nhớ trình duyệt và xuất Thiệp Mời A4 cùng lịch .ics.',
    },
    invitation: {
      eyebrow: 'THIỆP MỜI VIP ĐÃ XÁC NHẬN · KURO SANCTUARY',
      formalTitle: 'Thiệp Mời Quầy Hinoki Chính Thức',
      confirmedBadge: 'ĐÃ XÁC THỰC ĐẶT CỌC · ĐÃ KHÓA GHẾ',
      bookingRef: 'Mã Đặt Chỗ',
      issuedTo: 'Trân Trọng Kính Mời',
      dateAndWave: 'Ngày & Khung Giờ Phục Vụ',
      seatingAssignment: 'Vị Trí Chỗ Ngồi Chỉ Định',
      culinarySelection: 'Thực Đơn Kaiseki & Đồ Uống',
      dietaryNotes: 'Chỉ Định Bếp Về Dị Ứng',
      financialSummary: 'Đối Soát Thanh Toán',
      depositPaidLabel: 'Đã Nhận Cọc 30%',
      balanceLabel: 'Còn Lại Thanh Toán Tại Bàn',
      checkInPassLabel: 'Thẻ Check-In SVG QR',
      checkInPassHint: 'Xuất trình tại lối vào rèm gỗ Noren trước giờ phục vụ 10 phút.',
      etiquetteTitle: 'Nghi Thức Không Gian Hinoki',
      etiquetteBody:
        'Để giữ trọn hương gỗ tuyết tùng Kiso Hinoki thanh khiết và mùi wasabi tươi Shizuoka, kính mong quý khách hạn chế dùng nước hoa mùi đậm.',
      addressLabel: '18A Ngô Văn Năm, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
      printPdfBtn: 'In / Lưu Thiệp A4 PDF',
      downloadIcsBtn: 'Tải Lịch .ics',
      downloadQrSvgBtn: 'Tải Thẻ QR SVG',
      closeBtn: 'Quay Lại Trang Chính',
      vaultTitle: 'Danh Sách Thiệp Mời Đã Đặt',
      vaultEmpty: 'Chưa có đặt chỗ nào được lưu trên trình duyệt này. Hoàn tất đặt chỗ ở trên để nhận thiệp VIP.',
      viewInvitationBtn: 'Mở Thiệp A4',
      releaseSeatBtn: 'Hủy & Nhả Ghế',
    },
    footer: {
      address: '18A Ngô Văn Năm, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
      hours: 'Thứ Ba – Chủ Nhật · Ca Một 18:00 · Ca Hai 20:30',
      craftedBy: 'Thiết kế bởi TVT Studio · Nền Tảng Kuro Omakase v4.0 Quầy Hinoki 3D & Chuỗi Lạnh Toyosu',
    },
  },
};
