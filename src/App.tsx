import React, {
  Suspense,
  lazy,
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createGinzaOmakaseAudioEngine,
  type GinzaOmakaseAudioEngine,
} from './engines/binchotanAudio';
import {
  getOmakaseTourStop,
  type OmakaseTourStopId,
} from './engines/omakaseGuidedTour';
import {
  probeSameOriginLiveApi,
  resolveInitialApiMode,
  submitPrivateSeatHold,
  type ActiveSeatHold,
  type ApiConnectionMode,
  type HoldIdempotencyRecord,
  type SeatHoldLockResponse,
} from './engines/apiClient';
import {
  computeJukuseiCourseState,
  deriveReservedHinokiSeats,
  getHinokiSeatStatuses,
  selectSeatPairForAnchor,
  type HinokiSeatId,
} from './engines/hinoki3dEngine';
import type { DietaryTag } from './engines/menu';
import {
  computeSupplementsPerGuestVnd,
  evaluateCourseSommelierRadar,
  getCourseTelemetryByOrder,
  getSeasonalMenuById,
  type CourseSupplementId,
  type GinzaCameraMode,
  type GinzaLightingMood,
  type SeasonalMenuId,
} from './engines/omakaseWorkbenchEngine';
import {
  createInitialOmakaseDirectorState,
  selectOmakasePhase,
  toggleOmakaseAutoCycle,
  type OmakaseActivityPhaseId,
  type OmakaseDirectorState,
} from './engines/omakaseActivityDirector';
import {
  evaluatePairingAndAllergens,
  type PairingFlightTierId,
} from './engines/pairingAllergenEngine';
import {
  SUPPORTED_CURRENCIES,
  calculateReservationPricing,
  type CurrencyCode,
} from './engines/pricing';
import type { BeveragePairingMode } from './engines/provenanceSommelierEngine';
import {
  generateBookingCode,
  loadReservations,
  type GuestDetails,
  type ReservationRecord,
} from './engines/reservation';
import {
  COUNTER_SEATS,
  SEATING_WAVES,
  TATAMI_MIN_GUESTS,
  TATAMI_SEAT_ID,
  getOccupiedSeatIds,
  getUpcomingDates,
  getWaveAvailabilityCount,
  suggestOptimalSeats,
  validateSeatSelection,
  type SeatingWaveId,
} from './engines/seating';
import {
  dispatchWave9StageControl,
  extractShortcutEventLike,
  resolveStudioShortcut,
} from './engines/wave9Studio';
import { TRANSLATIONS, type Lang } from './i18n/translations';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import {
  StudioShortcutLegend,
  type StudioShortcutItem,
} from './components/StudioShortcutLegend';

// Strictly lazy-loaded deep workbench studios (keeps initial entry JS lean <= 65 kB!)
const FloorplanSection = lazy(() =>
  import('./components/FloorplanSection').then((m) => ({ default: m.FloorplanSection }))
);
const SeasonalKaisekiBuilder = lazy(() =>
  import('./components/SeasonalKaisekiBuilder').then((m) => ({
    default: m.SeasonalKaisekiBuilder,
  }))
);
const KikisakeSommelierStudio = lazy(() =>
  import('./components/KikisakeSommelierStudio').then((m) => ({
    default: m.KikisakeSommelierStudio,
  }))
);
const OmakaseComparatorDrawer = lazy(() =>
  import('./components/OmakaseComparatorDrawer').then((m) => ({
    default: m.OmakaseComparatorDrawer,
  }))
);
const SeatHoldAndDossierStudio = lazy(() =>
  import('./components/SeatHoldAndDossierStudio').then((m) => ({
    default: m.SeatHoldAndDossierStudio,
  }))
);
const PrintableCalligraphyDossier = lazy(() =>
  import('./components/PrintableCalligraphyDossier').then((m) => ({
    default: m.PrintableCalligraphyDossier,
  }))
);
const ProjectDocsDrawer = lazy(() =>
  import('./components/ProjectDocsDrawer').then((m) => ({
    default: m.ProjectDocsDrawer,
  }))
);

const THEME_STORAGE_KEY = 'kuro_omakase_theme_v5';
const LANG_STORAGE_KEY = 'kuro_omakase_lang_v1';
const CURRENCY_STORAGE_KEY = 'kuro_omakase_currency_v5';
const HOLDS_STORAGE_KEY = 'kuro_omakase_holds_v5';

const KURO_SECTION_IDS = [
  'top',
  'floorplan',
  'kaiseki-builder',
  'sommelier-studio',
  'comparator-band',
  'hold-dossier',
] as const;

const KURO_SHORTCUT_ITEMS: readonly StudioShortcutItem[] = [
  { keys: '1-6', labelEn: 'Jump 6 Workbench Studios', labelVi: 'Chuyển nhanh 6 phân khu' },
  { keys: 'Space', labelEn: 'Play / Pause 3D Counter', labelVi: 'Chạy / Tạm dừng Quầy 3D' },
  { keys: 'R', labelEn: 'Reset 3D Camera', labelVi: 'Đặt lại góc nhìn 3D' },
  { keys: 'L', labelEn: 'Toggle EN / VI', labelVi: 'Đổi ngôn ngữ EN / VI' },
  { keys: '?', labelEn: 'Shortcut Legend', labelVi: 'Bảng phím tắt' },
];

const StudioBandFallback: React.FC<{ id: string; label: string; minHeightClass?: string }> = ({
  id,
  label,
  minHeightClass = 'min-h-[480px]',
}) => (
  <section id={id} aria-busy="true" className={`no-print tatami-rule py-12 ${minHeightClass}`}>
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
      <div className="washi-card flex items-center justify-between p-6">
        <span
          className="font-mono-num text-[11px] font-semibold tracking-[0.16em] uppercase"
          style={{ color: 'var(--accent-hinoki-deep)' }}
        >
          {label}
        </span>
        <span className="font-jp-serif text-xs" style={{ color: 'var(--text-muted)' }}>
          準備中
        </span>
      </div>
    </div>
  </section>
);

const DeferredStudioBand: React.FC<{
  id: string;
  label: string;
  forceMount: boolean;
  children: React.ReactNode;
}> = ({ id, label, forceMount, children }) => {
  const [mounted, setMounted] = useState(forceMount);
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (forceMount && !mounted) {
      setMounted(true);
    }
  }, [forceMount, mounted]);

  useEffect(() => {
    if (mounted) return undefined;
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          startTransition(() => setMounted(true));
        }
      },
      { rootMargin: '80px 0px' }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [mounted]);

  if (!mounted) {
    return (
      <div ref={hostRef}>
        <StudioBandFallback id={id} label={label} minHeightClass="min-h-[440px]" />
      </div>
    );
  }

  return (
    <Suspense fallback={<StudioBandFallback id={id} label={label} minHeightClass="min-h-[480px]" />}>
      {children}
    </Suspense>
  );
};

function readStoredValue<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw && (allowed as readonly string[]).includes(raw)) {
      return raw as T;
    }
  } catch {
    // Ignore storage read failures
  }
  return fallback;
}

function loadActiveHolds(): Record<string, ActiveSeatHold> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(HOLDS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ActiveSeatHold>;
    const now = Date.now();
    const cleaned: Record<string, ActiveSeatHold> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v.holdId === 'string' && typeof v.expiresAtMs === 'number' && v.expiresAtMs > now) {
        cleaned[k] = v;
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

function legacyToHinokiSeat(legacyId: string): HinokiSeatId | null {
  if (!legacyId.startsWith('C')) return null;
  const num = Number(legacyId.slice(1));
  if (num >= 1 && num <= 10) {
    return `S${String(num).padStart(2, '0')}` as HinokiSeatId;
  }
  return null;
}

export const App: React.FC = () => {
  const upcomingDates = useMemo(() => getUpcomingDates(14), []);
  const initialDate = upcomingDates[0] ?? '2026-12-05';

  // Core Localization, Multi-Currency (JPY/USD/VND/SGD) & Theme
  const [lang, setLang] = useState<Lang>(() => readStoredValue(LANG_STORAGE_KEY, ['en', 'vi'], 'en'));
  const [currency, setCurrency] = useState<CurrencyCode>(() =>
    readStoredValue(CURRENCY_STORAGE_KEY, SUPPORTED_CURRENCIES, 'JPY')
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    readStoredValue(THEME_STORAGE_KEY, ['dark', 'light'], 'dark')
  );
  const [apiMode, setApiMode] = useState<ApiConnectionMode>(resolveInitialApiMode);
  const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false);

  // Persistent 3D Sanctuary Camera, Lighting & Sculpted Course State
  const [cameraMode, setCameraMode] = useState<GinzaCameraMode>('master-wide');
  const [lightingMood, setLightingMood] = useState<GinzaLightingMood>('ginza-service');
  const [activeSeatId, setActiveSeatId] = useState<HinokiSeatId>('S06');
  const [hoveredSeatId, setHoveredSeatId] = useState<HinokiSeatId | null>(null);
  const [activeCourseOrder, setActiveCourseOrder] = useState<number>(11); // Course 11: Kishu Charcoal-Kissed Otoro
  const [agingDay, setAgingDay] = useState<number>(10);
  const [searProgress, setSearProgress] = useState<number>(0.18);
  const [emberBurstNonce, setEmberBurstNonce] = useState<number>(0);
  const [sakeTempC, setSakeTempC] = useState<number>(10);
  const [livingDirector, setLivingDirector] = useState<OmakaseDirectorState>(() =>
    createInitialOmakaseDirectorState(true, 'welcome-tea')
  );
  const [tourActive, setTourActive] = useState(false);
  const [tourStopIndex, setTourStopIndex] = useState(0);
  const [tourCommandNonce, setTourCommandNonce] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioEngineRef = useRef<GinzaOmakaseAudioEngine | null>(null);

  useEffect(() => {
    // Instantiated muted by default: allocates ZERO AudioContext until explicit user click!
    const engine = createGinzaOmakaseAudioEngine();
    audioEngineRef.current = engine;
    return () => {
      engine.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  // Seating & Floorplan 2D <-> 3D Synchronized State
  const [reservations] = useState<ReservationRecord[]>(() => loadReservations());
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedWave, setSelectedWave] = useState<SeatingWaveId>('wave-1800');
  const [partySize, setPartySize] = useState<number>(2);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>(() => {
    const initialOccupied = getOccupiedSeatIds(initialDate, 'wave-1800', loadReservations());
    return suggestOptimalSeats(2, initialOccupied, false);
  });

  // 4 Seasonal Menus, Supplements, Allergens & Kikisake-shi Pairing State
  const [seasonalMenuId, setSeasonalMenuId] = useState<SeasonalMenuId>('winter-hon-maguro');
  const [comparedMenuIds, setComparedMenuIds] = useState<SeasonalMenuId[]>([
    'autumn-matsutake',
    'winter-hon-maguro',
    'executive-bespoke',
  ]);
  const [supplementIds, setSupplementIds] = useState<CourseSupplementId[]>([]);
  const [dietaryFilters, setDietaryFilters] = useState<DietaryTag[]>([]);
  const [pairingTierId, setPairingTierId] = useState<PairingFlightTierId>('junmai_daiginjo');
  const [beverageMode, setBeverageMode] = useState<BeveragePairingMode>('artisanal_sake');

  // 72h Private Counter Seat Hold + 409 Conflict Ledger + Drawers (NEVER unmount 3D stage!)
  const [activeHolds, setActiveHolds] = useState<Record<string, ActiveSeatHold>>(loadActiveHolds);
  const [idempotencyLedger, setIdempotencyLedger] = useState<Record<string, HoldIdempotencyRecord>>(
    {}
  );
  const [lastLockResponse, setLastLockResponse] = useState<SeatHoldLockResponse | null>(null);
  const [holdNonce, setHoldNonce] = useState<number>(1);
  const [draftBookingCode, setDraftBookingCode] = useState<string>(() =>
    generateBookingCode(initialDate)
  );
  const [guest, setGuest] = useState<GuestDetails>({
    fullName: '',
    email: '',
    phone: '',
    occasion: 'quiet_evening',
    notes: '',
  });
  const [comparatorDrawerOpen, setComparatorDrawerOpen] = useState(false);
  const [calligraphyDossierOpen, setCalligraphyDossierOpen] = useState(false);
  const [docsDrawerOpen, setDocsDrawerOpen] = useState(false);

  // Sync theme, lang, currency & active holds cleanly
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    } catch {
      // Ignore
    }
  }, [currency]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HOLDS_STORAGE_KEY, JSON.stringify(activeHolds));
    } catch {
      // Ignore
    }
  }, [activeHolds]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (calligraphyDossierOpen || comparatorDrawerOpen || docsDrawerOpen) return;
      const action = resolveStudioShortcut(
        extractShortcutEventLike(e),
        KURO_SECTION_IDS.length,
        shortcutHelpOpen
      );
      if (!action) return;
      if (action.type === 'toggle-pause') {
        e.preventDefault();
        dispatchWave9StageControl('toggle-pause');
      } else if (action.type === 'reset-camera') {
        dispatchWave9StageControl('reset-camera');
      } else if (action.type === 'toggle-lang') {
        setLang((prev) => (prev === 'en' ? 'vi' : 'en'));
      } else if (action.type === 'toggle-help') {
        e.preventDefault();
        setShortcutHelpOpen((prev) => !prev);
      } else if (action.type === 'close-help') {
        setShortcutHelpOpen(false);
      } else if (action.type === 'section') {
        const targetId = KURO_SECTION_IDS[action.index - 1];
        if (targetId) {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcutHelpOpen, calligraphyDossierOpen, comparatorDrawerOpen, docsDrawerOpen]);

  const t = TRANSLATIONS[lang];

  // Derived 2D + 3D Synchronized Seat State
  const currentHoldList = useMemo(
    () =>
      Object.values(activeHolds).filter(
        (h) => h.diningDate === selectedDate && h.seatingWindow === selectedWave
      ),
    [activeHolds, selectedDate, selectedWave]
  );

  const currentHoldSeatIds = useMemo(
    () => currentHoldList.flatMap((h) => h.seatIds),
    [currentHoldList]
  );

  const occupiedSeatIds = useMemo(
    () => getOccupiedSeatIds(selectedDate, selectedWave, reservations),
    [selectedDate, selectedWave, reservations]
  );

  const reservedHinokiSeats = useMemo(
    () => deriveReservedHinokiSeats(occupiedSeatIds, currentHoldSeatIds),
    [occupiedSeatIds, currentHoldSeatIds]
  );

  const selectedHinokiSeats = useMemo<HinokiSeatId[]>(() => {
    const mapped = selectedSeatIds
      .map(legacyToHinokiSeat)
      .filter((s): s is HinokiSeatId => s !== null);
    if (mapped.length > 0) return mapped;
    return selectSeatPairForAnchor(activeSeatId, partySize >= 2 ? 2 : 1, reservedHinokiSeats);
  }, [selectedSeatIds, activeSeatId, partySize, reservedHinokiSeats]);

  const seatSnapshots = useMemo(
    () => getHinokiSeatStatuses(reservedHinokiSeats, selectedHinokiSeats),
    [reservedHinokiSeats, selectedHinokiSeats]
  );

  const seatValidation = useMemo(
    () => validateSeatSelection(selectedSeatIds, partySize, occupiedSeatIds),
    [selectedSeatIds, partySize, occupiedSeatIds]
  );

  const liveWaveAvail = useMemo(
    () => getWaveAvailabilityCount(selectedDate, selectedWave, reservations),
    [selectedDate, selectedWave, reservations]
  );

  const activeWave = SEATING_WAVES.find((w) => w.id === selectedWave) ?? SEATING_WAVES[0]!;
  const isPrivateTatami = selectedSeatIds.includes(TATAMI_SEAT_ID);

  // Deferred non-urgent workbench inputs so course/pairing/slider/preset interactions stay <16ms INP
  const deferredSeasonalMenuId = useDeferredValue(seasonalMenuId);
  const deferredSupplementIds = useDeferredValue(supplementIds);
  const deferredDietaryFilters = useDeferredValue(dietaryFilters);
  const deferredPairingTierId = useDeferredValue(pairingTierId);
  const deferredBeverageMode = useDeferredValue(beverageMode);
  const deferredCourseOrder = useDeferredValue(activeCourseOrder);
  const deferredAgingDay = useDeferredValue(agingDay);
  const deferredSearProgress = useDeferredValue(searProgress);

  // Derived Culinary, Sommelier & Multi-Currency Pricing State
  const activeMenu = getSeasonalMenuById(deferredSeasonalMenuId);
  const supplementsPerGuestVnd = useMemo(
    () => computeSupplementsPerGuestVnd(deferredSupplementIds),
    [deferredSupplementIds]
  );
  const labEval = useMemo(
    () =>
      evaluatePairingAndAllergens({
        constraints: deferredDietaryFilters,
        pairingTierId: deferredPairingTierId,
        guestCount: partySize,
      }),
    [deferredDietaryFilters, deferredPairingTierId, partySize]
  );
  const pricing = useMemo(
    () =>
      calculateReservationPricing({
        courseId: activeMenu.checkoutCourseId,
        pairingId: labEval.effectiveTier.checkoutPairingId,
        guestCount: partySize,
        isPrivateTatami,
        supplementsPerGuestVnd,
        overrideCourseUnitVnd: activeMenu.pricePerGuestVnd,
      }),
    [activeMenu, labEval.effectiveTier.checkoutPairingId, partySize, isPrivateTatami, supplementsPerGuestVnd]
  );

  const activeCourseTelemetry = getCourseTelemetryByOrder(deferredCourseOrder);
  const jukuseiCourseState = useMemo(
    () =>
      computeJukuseiCourseState(
        activeCourseTelemetry.linked3dCourseId,
        deferredAgingDay,
        deferredSearProgress
      ),
    [activeCourseTelemetry.linked3dCourseId, deferredAgingDay, deferredSearProgress]
  );
  const courseRadar = useMemo(
    () => evaluateCourseSommelierRadar(deferredCourseOrder, deferredBeverageMode),
    [deferredCourseOrder, deferredBeverageMode]
  );

  const primaryHold = currentHoldList[0] ?? Object.values(activeHolds)[0] ?? null;

  const [forceMountBands, setForceMountBands] = useState(false);

  const handleJumpSection = useCallback((id: string) => {
    if (id !== 'top') {
      setForceMountBands(true);
    }
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
  }, []);

  const handleProbeApi = useCallback(async () => {
    const resolved = await probeSameOriginLiveApi();
    setApiMode(resolved);
  }, []);

  const handleSelect3dSeat = useCallback(
    (seatId: HinokiSeatId) => {
      setActiveSeatId(seatId);
      setLastLockResponse(null);
      const seatNum = Number(seatId.slice(1));
      if (seatNum >= 1 && seatNum <= 10) {
        const legacyId = `C${seatNum}`;
        if (!occupiedSeatIds.includes(legacyId)) {
          if (partySize === 2) {
            const pair = selectSeatPairForAnchor(seatId, 2, reservedHinokiSeats)
              .map((s) => Number(s.slice(1)))
              .filter((n) => n >= 1 && n <= 10)
              .map((n) => `C${n}`);
            if (pair.length > 0) {
              setSelectedSeatIds(pair);
              return;
            }
          }
          setSelectedSeatIds([legacyId]);
        }
      }
    },
    [occupiedSeatIds, partySize, reservedHinokiSeats]
  );

  const handleSelectCourseOrder = useCallback(
    (order: number) => {
      startTransition(() => {
        setActiveCourseOrder(order);
        const tel = getCourseTelemetryByOrder(order);
        setAgingDay(tel.optimalAgingDay);
        const radar = evaluateCourseSommelierRadar(order, beverageMode);
        setSakeTempC(radar.radarAxes.servingTempC);
      });
      audioEngineRef.current?.playCourseChange(order);
    },
    [beverageMode]
  );

  const handleChangeCameraMode = useCallback((mode: GinzaCameraMode) => {
    setTourActive(false);
    startTransition(() => setCameraMode(mode));
  }, []);

  const handleChangeLightingMood = useCallback((mood: GinzaLightingMood) => {
    startTransition(() => setLightingMood(mood));
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      setLightingMood(next === 'light' ? 'washi-daylight' : 'ginza-service');
      return next;
    });
  }, []);

  const handleTriggerSear = useCallback(() => {
    setSearProgress((prev) => (prev >= 0.95 ? 0.25 : Math.min(1, prev + 0.32)));
    setEmberBurstNonce((n) => n + 1);
    audioEngineRef.current?.playBinchotanSear(1.35);
  }, []);

  const handleSelectActivityPhase = useCallback((phase: OmakaseActivityPhaseId) => {
    startTransition(() => {
      setLivingDirector((prev) => selectOmakasePhase(prev, phase, true));
      if (phase === 'binchotan-aburi') {
        setSearProgress((prev) => Math.max(prev, 0.72));
        setEmberBurstNonce((n) => n + 1);
      } else if (phase === 'otoro-slice') {
        setActiveCourseOrder(11);
      }
    });
    audioEngineRef.current?.playPhaseTransition(phase);
  }, []);

  const handleToggleActivityAutoCycle = useCallback(() => {
    setLivingDirector((prev) => toggleOmakaseAutoCycle(prev));
  }, []);

  const handleAutoAdvanceActivityPhase = useCallback((phase: OmakaseActivityPhaseId) => {
    setLivingDirector((prev) =>
      prev.activePhase === phase ? prev : { ...prev, activePhase: phase, phaseElapsedSec: 0 }
    );
    audioEngineRef.current?.playPhaseTransition(phase);
  }, []);

  const handleToggleTour = useCallback(() => {
    setTourActive((prev) => {
      const next = !prev;
      if (next) {
        setTourStopIndex(0);
        setTourCommandNonce((n) => n + 1);
        const firstStop = getOmakaseTourStop(0);
        startTransition(() => {
          setLivingDirector((d) => selectOmakasePhase(d, firstStop.linkedPhase, false));
        });
        audioEngineRef.current?.playPhaseTransition(firstStop.linkedPhase);
      }
      return next;
    });
  }, []);

  const handleSelectTourStop = useCallback((stopIndex: number) => {
    const stop = getOmakaseTourStop(stopIndex);
    setTourActive(true);
    setTourStopIndex(stop.order - 1);
    setTourCommandNonce((n) => n + 1);
    startTransition(() => {
      setLivingDirector((d) => selectOmakasePhase(d, stop.linkedPhase, false));
      if (stop.linkedPhase === 'binchotan-aburi') {
        setSearProgress((prev) => Math.max(prev, 0.72));
        setEmberBurstNonce((n) => n + 1);
      }
    });
    audioEngineRef.current?.playPhaseTransition(stop.linkedPhase);
  }, []);

  const handleTourStopAutoChange = useCallback((stopIndex: number, _stopId: OmakaseTourStopId) => {
    const stop = getOmakaseTourStop(stopIndex);
    setTourStopIndex(stop.order - 1);
    startTransition(() => {
      setLivingDirector((d) =>
        d.activePhase === stop.linkedPhase
          ? d
          : { ...d, activePhase: stop.linkedPhase, phaseElapsedSec: 0 }
      );
      if (stop.linkedPhase === 'binchotan-aburi') {
        setSearProgress((prev) => Math.max(prev, 0.72));
        setEmberBurstNonce((n) => n + 1);
      }
    });
    audioEngineRef.current?.playPhaseTransition(stop.linkedPhase);
  }, []);

  const handleTourCancel = useCallback(() => {
    setTourActive(false);
  }, []);

  const handleToggleSound = useCallback(() => {
    const engine = audioEngineRef.current;
    if (!engine) {
      setSoundEnabled(false);
      return;
    }
    const next = engine.toggle();
    setSoundEnabled(next);
  }, []);

  const handleLockPrivateHold72h = useCallback(async () => {
    const targetSeats: HinokiSeatId[] =
      selectedHinokiSeats.length > 0 ? selectedHinokiSeats : [activeSeatId];
    const idempotencyKey = `KURO-HOLD-${selectedDate}-${selectedWave}-${targetSeats.join('_')}-${holdNonce}`;

    const { response, updatedLedgerEntry } = await submitPrivateSeatHold(
      apiMode,
      {
        diningDate: selectedDate,
        seatingWindow: selectedWave,
        seatIds: targetSeats,
        guestName: guest.fullName || 'Kenji Watanabe',
        guestEmail: guest.email || 'guest@ginza-atelier.jp',
        guestPhone: guest.phone || '+81 3-6264-8810',
        allergens: dietaryFilters,
        pairingTier: pairingTierId,
        currency,
        depositVnd: pricing.depositVnd,
        notes: guest.notes,
        idempotencyKey,
      },
      reservedHinokiSeats,
      activeHolds,
      idempotencyLedger
    );

    setLastLockResponse(response);
    if (updatedLedgerEntry && response.hold) {
      setIdempotencyLedger((prev) => ({
        ...prev,
        [idempotencyKey]: updatedLedgerEntry,
      }));
      setActiveHolds((prev) => ({
        ...prev,
        [response.hold!.holdId]: response.hold!,
      }));
      setHoldNonce((n) => n + 1);
      setDraftBookingCode(response.hold.confirmationCode);
    }
  }, [
    selectedHinokiSeats,
    activeSeatId,
    selectedDate,
    selectedWave,
    holdNonce,
    apiMode,
    guest,
    dietaryFilters,
    pairingTierId,
    currency,
    pricing.depositVnd,
    reservedHinokiSeats,
    activeHolds,
    idempotencyLedger,
  ]);

  const handleSimulate409Conflict = useCallback(async () => {
    // Contending guest attempts to double-book an already-reserved seat or create an illegal orphan gap
    const contendedSeat: HinokiSeatId =
      primaryHold?.seatIds[0] ?? reservedHinokiSeats[0] ?? 'S02';
    const contendingSeats: HinokiSeatId[] =
      contendedSeat === 'S02' ? ['S02', 'S03'] : [contendedSeat];

    const { response } = await submitPrivateSeatHold(
      apiMode,
      {
        diningDate: selectedDate,
        seatingWindow: selectedWave,
        seatIds: contendingSeats,
        guestName: 'Contending Guest',
        guestEmail: 'contender@example.com',
        guestPhone: '+81 3-0000-4090',
        allergens: [],
        pairingTier: 'junmai_daiginjo',
        currency,
        depositVnd: pricing.depositVnd,
        idempotencyKey: `CONTEND-409-${Date.now()}`,
      },
      reservedHinokiSeats,
      activeHolds,
      idempotencyLedger
    );
    setLastLockResponse(response);
  }, [
    primaryHold,
    reservedHinokiSeats,
    apiMode,
    selectedDate,
    selectedWave,
    currency,
    pricing.depositVnd,
    activeHolds,
    idempotencyLedger,
  ]);

  const syncSeatsForSlot = (
    nextDate: string,
    nextWave: SeatingWaveId,
    nextParty: number,
    preferTatami = false
  ) => {
    const nextOccupied = getOccupiedSeatIds(nextDate, nextWave, reservations);
    const suggested = suggestOptimalSeats(nextParty, nextOccupied, preferTatami);
    setSelectedSeatIds(suggested);
    const firstMapped = suggested[0] ? legacyToHinokiSeat(suggested[0]) : null;
    if (firstMapped) setActiveSeatId(firstMapped);
  };

  const handleToggleFloorplanSeat = (seatId: string) => {
    if (occupiedSeatIds.includes(seatId)) return;
    const mapped = legacyToHinokiSeat(seatId);
    if (mapped) setActiveSeatId(mapped);

    if (seatId === TATAMI_SEAT_ID) {
      setSelectedSeatIds((prev) => (prev.includes(TATAMI_SEAT_ID) ? [] : [TATAMI_SEAT_ID]));
      return;
    }

    setSelectedSeatIds((prev) => {
      const cleaned = prev.filter((id) => id !== TATAMI_SEAT_ID);
      if (cleaned.includes(seatId)) {
        return cleaned.filter((id) => id !== seatId);
      }
      const next = [...cleaned, seatId];
      const orderMap = new Map(COUNTER_SEATS.map((s) => [s.id, s.order]));
      next.sort((a, b) => (orderMap.get(a) ?? 99) - (orderMap.get(b) ?? 99));
      if (cleaned.length >= partySize) {
        return [seatId];
      }
      return next;
    });
  };

  useEffect(() => {
    const modalPaused = comparatorDrawerOpen || calligraphyDossierOpen || docsDrawerOpen;
    audioEngineRef.current?.setExternalPaused(modalPaused);
    window.dispatchEvent(
      new CustomEvent('tvt:pause-bg-webgl', {
        detail: { paused: modalPaused },
      })
    );
  }, [comparatorDrawerOpen, calligraphyDossierOpen, docsDrawerOpen]);

  return (
    <div className="min-h-screen overflow-x-clip">
      <Navbar
        lang={lang}
        onLangChange={setLang}
        currency={currency}
        onCurrencyChange={setCurrency}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        apiMode={apiMode}
        onProbeApiMode={handleProbeApi}
        activeHoldCount={Object.keys(activeHolds).length}
        reservationCount={reservations.length}
        compareCount={comparedMenuIds.length}
        onOpenComparator={() => setComparatorDrawerOpen(true)}
        onOpenDossier={() => setCalligraphyDossierOpen(true)}
        onOpenDocs={() => setDocsDrawerOpen(true)}
        onJumpSection={handleJumpSection}
      />

      <main>
        {/* MODULE 1: FULL-BLEED PERSISTENT 3D GINZA HINOKI COUNTER SANCTUARY (NEVER UNMOUNTS!) */}
        <HeroSection
          lang={lang}
          currency={currency}
          cameraMode={cameraMode}
          lightingMood={lightingMood}
          activeSeatId={activeSeatId}
          hoveredSeatId={hoveredSeatId}
          seatSnapshots={seatSnapshots}
          activeCourseOrder={activeCourseOrder}
          agingDay={agingDay}
          searProgress={searProgress}
          courseState={jukuseiCourseState}
          sakeTempC={sakeTempC}
          isZeroProofTea={beverageMode === 'rare_japanese_tea' || labEval.isZeroProof}
          emberBurstNonce={emberBurstNonce}
          activityPhase={livingDirector.activePhase}
          activityAutoCycle={livingDirector.autoCycle}
          tourActive={tourActive}
          tourStopIndex={tourStopIndex}
          tourCommandNonce={tourCommandNonce}
          soundEnabled={soundEnabled}
          selectedWaveLabel={`${selectedDate} · ${activeWave.startTime}`}
          liveSeatsAvailable={liveWaveAvail.totalSeatsAvailable}
          partyTotalVnd={pricing.grandTotalVnd}
          activeHold={primaryHold}
          onChangeCameraMode={handleChangeCameraMode}
          onChangeLightingMood={handleChangeLightingMood}
          onSelectActivityPhase={handleSelectActivityPhase}
          onToggleActivityAutoCycle={handleToggleActivityAutoCycle}
          onAutoAdvanceActivityPhase={handleAutoAdvanceActivityPhase}
          onToggleTour={handleToggleTour}
          onSelectTourStop={handleSelectTourStop}
          onTourStopAutoChange={handleTourStopAutoChange}
          onTourCancel={handleTourCancel}
          onToggleSound={handleToggleSound}
          onSelectSeat={handleSelect3dSeat}
          onHoverSeat={setHoveredSeatId}
          onSelectCourseOrder={handleSelectCourseOrder}
          onChangeAgingDay={setAgingDay}
          onTriggerSear={handleTriggerSear}
          onResetSear={() => setSearProgress(0)}
          onQuickLock72h={() => {
            void handleLockPrivateHold72h();
            handleJumpSection('hold-dossier');
          }}
          onOpenComparator={() => setComparatorDrawerOpen(true)}
          onOpenDossier={() => setCalligraphyDossierOpen(true)}
          onJumpSection={handleJumpSection}
        />

        {/* MODULE 2: 2D/3D COUNTER FLOORPLAN & SIGHTLINE/ACOUSTIC SEATING STUDIO */}
        <DeferredStudioBand id="floorplan" label={t.nav.floorplan} forceMount={forceMountBands}>
          <FloorplanSection
            t={t}
            lang={lang}
            upcomingDates={upcomingDates}
            selectedDate={selectedDate}
            onSelectDate={(d) => {
              setSelectedDate(d);
              setDraftBookingCode(generateBookingCode(d));
              syncSeatsForSlot(d, selectedWave, partySize, isPrivateTatami);
            }}
            selectedWave={selectedWave}
            onSelectWave={(w) => {
              setSelectedWave(w);
              syncSeatsForSlot(selectedDate, w, partySize, isPrivateTatami);
            }}
            partySize={partySize}
            onPartySizeChange={(n) => {
              setPartySize(n);
              if (isPrivateTatami && n >= TATAMI_MIN_GUESTS) return;
              syncSeatsForSlot(selectedDate, selectedWave, n, false);
            }}
            selectedSeatIds={selectedSeatIds}
            occupiedSeatIds={occupiedSeatIds}
            validation={seatValidation}
            savedReservations={reservations}
            onToggleSeat={handleToggleFloorplanSeat}
            onAutoPick={() => {
              const suggested = suggestOptimalSeats(partySize, occupiedSeatIds, false);
              setSelectedSeatIds(suggested);
              const first = suggested[0] ? legacyToHinokiSeat(suggested[0]) : null;
              if (first) setActiveSeatId(first);
            }}
            onClearSeats={() => setSelectedSeatIds([])}
            onQuickAdjustPartyForTatami={() => {
              setPartySize(TATAMI_MIN_GUESTS);
              if (!occupiedSeatIds.includes(TATAMI_SEAT_ID)) {
                setSelectedSeatIds([TATAMI_SEAT_ID]);
              }
            }}
            active3dSeatId={activeSeatId}
            onJumpTo3dSeatPov={(sid) => {
              setActiveSeatId(sid);
              setCameraMode('seat-pov');
              handleJumpSection('top');
            }}
          />
        </DeferredStudioBand>

        {/* MODULE 3: 4-SEASON KAISEKI & ALLERGEN PROGRESSION BUILDER */}
        <DeferredStudioBand id="kaiseki-builder" label="Kaiseki Builder" forceMount={forceMountBands}>
          <SeasonalKaisekiBuilder
            lang={lang}
            currency={currency}
            partySize={partySize}
            seasonalMenuId={seasonalMenuId}
            onSelectSeasonalMenu={(id) => startTransition(() => setSeasonalMenuId(id))}
            activeCourseOrder={activeCourseOrder}
            onSelectCourseOrder={handleSelectCourseOrder}
            dietaryFilters={dietaryFilters}
            onToggleDietary={(tag) =>
              startTransition(() =>
                setDietaryFilters((prev) =>
                  prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
                )
              )
            }
            onClearDietary={() => startTransition(() => setDietaryFilters([]))}
            supplementIds={supplementIds}
            onToggleSupplement={(id) =>
              startTransition(() =>
                setSupplementIds((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                )
              )
            }
            pairingTierId={pairingTierId}
            isPrivateTatami={isPrivateTatami}
            onInspectCourseIn3D={(order) => {
              handleSelectCourseOrder(order);
              handleChangeCameraMode('macro-plate');
              handleJumpSection('top');
            }}
          />
        </DeferredStudioBand>

        {/* MODULE 4: MASTER KIKISAKE-SHI SAKE & BURGUNDY PAIRING STUDIO */}
        <DeferredStudioBand id="sommelier-studio" label="Kikisake-shi Studio" forceMount={forceMountBands}>
          <KikisakeSommelierStudio
            lang={lang}
            currency={currency}
            activeCourseOrder={activeCourseOrder}
            onSelectCourseOrder={handleSelectCourseOrder}
            beverageMode={beverageMode}
            onChangeBeverageMode={(mode) => startTransition(() => setBeverageMode(mode))}
            pairingTierId={pairingTierId}
            onSelectPairingTier={(tier) => {
              startTransition(() => {
                setPairingTierId(tier);
                if (tier === 'kyoto_tea_flight') setBeverageMode('rare_japanese_tea');
                else setBeverageMode('artisanal_sake');
              });
            }}
            agingDay={agingDay}
            onChangeAgingDay={(day) => startTransition(() => setAgingDay(day))}
            onSyncSakeTempTo3D={(temp) => {
              startTransition(() => setSakeTempC(temp));
              handleChangeCameraMode('sake-cellar');
              handleJumpSection('top');
            }}
          />
        </DeferredStudioBand>

        {/* MODULE 5: 3-MENU / 3-PAIRING SIDE-BY-SIDE COMPARATOR */}
        <DeferredStudioBand id="comparator-band" label="3x3 Comparator" forceMount={forceMountBands}>
          <OmakaseComparatorDrawer
            lang={lang}
            currency={currency}
            partySize={partySize}
            dietaryFilters={dietaryFilters}
            supplementsPerGuestVnd={supplementsPerGuestVnd}
            activeMenuId={seasonalMenuId}
            activePairingTierId={pairingTierId}
            comparedMenuIds={comparedMenuIds}
            onToggleComparedMenu={(id) =>
              setComparedMenuIds((prev) => {
                if (prev.includes(id)) {
                  return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
                }
                return [...prev.slice(-2), id];
              })
            }
            onApplyMenu={setSeasonalMenuId}
            onApplyPairingTier={setPairingTierId}
            mode="band"
          />
        </DeferredStudioBand>

        {/* MODULE 6: MULTI-CURRENCY 72H SEAT HOLD (409 GUARD) & A4 CALLIGRAPHY DOSSIER */}
        <DeferredStudioBand id="hold-dossier" label="72h Seat Hold & Dossier" forceMount={forceMountBands}>
          <SeatHoldAndDossierStudio
            lang={lang}
            currency={currency}
            onCurrencyChange={setCurrency}
            apiMode={apiMode}
            selectedDate={selectedDate}
            waveLabel={`${activeWave.startTime} – ${activeWave.endTime}`}
            selectedSeatIds={selectedSeatIds}
            activeSeatId={activeSeatId}
            partySize={partySize}
            seasonalMenuId={seasonalMenuId}
            pairingTierId={pairingTierId}
            supplementIds={supplementIds}
            dietaryFilters={dietaryFilters}
            pricing={pricing}
            guest={guest}
            onGuestChange={setGuest}
            draftBookingCode={draftBookingCode}
            activeHold={primaryHold}
            lastLockResponse={lastLockResponse}
            onLockPrivateHold72h={() => {
              void handleLockPrivateHold72h();
            }}
            onSimulate409Conflict={() => {
              void handleSimulate409Conflict();
            }}
            onOpenCalligraphyDossier={() => setCalligraphyDossierOpen(true)}
          />
        </DeferredStudioBand>
      </main>

      <Footer t={t} />

      <StudioShortcutLegend
        lang={lang}
        open={shortcutHelpOpen}
        onToggle={() => setShortcutHelpOpen((prev) => !prev)}
        onClose={() => setShortcutHelpOpen(false)}
        items={KURO_SHORTCUT_ITEMS}
      />

      {/* Slide-Over 3-Menu / 3-Pairing Comparator Drawer (3D Stage stays mounted!) */}
      {comparatorDrawerOpen && (
        <Suspense fallback={null}>
          <OmakaseComparatorDrawer
            lang={lang}
            currency={currency}
            partySize={partySize}
            dietaryFilters={dietaryFilters}
            supplementsPerGuestVnd={supplementsPerGuestVnd}
            activeMenuId={seasonalMenuId}
            activePairingTierId={pairingTierId}
            comparedMenuIds={comparedMenuIds}
            onToggleComparedMenu={(id) =>
              setComparedMenuIds((prev) => {
                if (prev.includes(id)) {
                  return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
                }
                return [...prev.slice(-2), id];
              })
            }
            onApplyMenu={(id) => {
              setSeasonalMenuId(id);
              setComparatorDrawerOpen(false);
            }}
            onApplyPairingTier={(tier) => {
              setPairingTierId(tier);
              setComparatorDrawerOpen(false);
            }}
            mode="drawer"
            onClose={() => setComparatorDrawerOpen(false)}
          />
        </Suspense>
      )}

      {/* Branded A4 Calligraphy Tasting Menu & Reservation Dossier PDF Modal */}
      {calligraphyDossierOpen && (
        <Suspense fallback={null}>
          <PrintableCalligraphyDossier
            lang={lang}
            currency={currency}
            apiMode={apiMode}
            bookingCode={primaryHold?.confirmationCode ?? draftBookingCode}
            dateStr={selectedDate}
            waveLabel={`${activeWave.startTime} – ${activeWave.endTime}`}
            seatIds={selectedSeatIds.length > 0 ? selectedSeatIds : [activeSeatId]}
            activeSeatId={activeSeatId}
            partySize={partySize}
            seasonalMenuId={seasonalMenuId}
            pairingTierId={pairingTierId}
            supplementIds={supplementIds}
            dietaryFilters={dietaryFilters}
            pricing={pricing}
            guestName={guest.fullName}
            guestEmail={guest.email}
            activeHold={primaryHold}
            onClose={() => setCalligraphyDossierOpen(false)}
          />
        </Suspense>
      )}

      {/* Interactive 4-Tab Engineering & Project Documentation Dossier Reader */}
      {docsDrawerOpen && (
        <Suspense fallback={null}>
          <ProjectDocsDrawer
            lang={lang}
            open={docsDrawerOpen}
            onClose={() => setDocsDrawerOpen(false)}
            hideLauncher
          />
        </Suspense>
      )}

      {/* Hidden live sommelier sync info for accessibility */}
      <span className="sr-only">
        {courseRadar.topMatch.bottle.name} {courseRadar.topMatch.servingTempC}C
      </span>
    </div>
  );
};

export default App;
