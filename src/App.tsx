import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import type { HinokiSeatId } from './engines/hinoki3dEngine';
import {
  evaluateCourseForDietary,
  type CourseId,
  type DietaryTag,
  type PairingId,
} from './engines/menu';
import { mergeLabNoteIntoGuestNotes } from './engines/pairingAllergenEngine';
import { calculateReservationPricing, type CurrencyCode } from './engines/pricing';
import {
  deleteReservation,
  generateBookingCode,
  loadReservations,
  saveReservation,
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
import { TRANSLATIONS, type Lang } from './i18n/translations';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import {
  StudioShortcutLegend,
  type StudioShortcutItem,
} from './components/StudioShortcutLegend';
import {
  dispatchWave9StageControl,
  extractShortcutEventLike,
  resolveStudioShortcut,
} from './engines/wave9Studio';

const FloorplanSection = lazy(() =>
  import('./components/FloorplanSection').then((mod) => ({ default: mod.FloorplanSection }))
);
const MenuSection = lazy(() =>
  import('./components/MenuSection').then((mod) => ({ default: mod.MenuSection }))
);
const ProvenanceSommelierLab = lazy(() =>
  import('./components/ProvenanceSommelierLab').then((mod) => ({
    default: mod.ProvenanceSommelierLab,
  }))
);
const PairingAllergenLab = lazy(() =>
  import('./components/PairingAllergenLab').then((mod) => ({ default: mod.PairingAllergenLab }))
);
const CheckoutSection = lazy(() =>
  import('./components/CheckoutSection').then((mod) => ({ default: mod.CheckoutSection }))
);
const InvitationsVaultSection = lazy(() =>
  import('./components/InvitationsVaultSection').then((mod) => ({
    default: mod.InvitationsVaultSection,
  }))
);
const InvitationModal = lazy(() =>
  import('./components/InvitationModal').then((mod) => ({ default: mod.InvitationModal }))
);

const THEME_STORAGE_KEY = 'kuro_omakase_theme_v3';
const LANG_STORAGE_KEY = 'kuro_omakase_lang_v1';
const CURRENCY_STORAGE_KEY = 'kuro_omakase_currency_v1';

const WashiSectionFallback: React.FC<{ id: string; label: string }> = ({ id, label }) => (
  <section id={id} aria-busy="true" className="no-print tatami-rule py-14">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="washi-card flex items-center justify-between p-6">
        <span
          className="font-mono-num text-[11px] font-semibold tracking-[0.16em] uppercase"
          style={{ color: 'var(--accent-hinoki-deep)' }}
        >
          {label}
        </span>
        <span
          className="font-jp-serif text-xs"
          style={{ color: 'var(--text-muted)' }}
          aria-hidden="true"
        >
          準備中
        </span>
      </div>
    </div>
  </section>
);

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

const KURO_SECTION_IDS = ['top', 'floorplan', 'menus', 'checkout'] as const;

const KURO_SHORTCUT_ITEMS: readonly StudioShortcutItem[] = [
  { keys: '1-4', labelEn: 'Jump Core Sections', labelVi: 'Chuyển nhanh phân khu' },
  { keys: 'Space', labelEn: 'Play / Pause 3D Counter', labelVi: 'Chạy / Tạm dừng Quầy 3D' },
  { keys: 'R', labelEn: 'Reset 3D Camera', labelVi: 'Đặt lại góc nhìn 3D' },
  { keys: 'L', labelEn: 'Toggle EN / VI', labelVi: 'Đổi ngôn ngữ EN / VI' },
  { keys: '?', labelEn: 'Shortcut Legend', labelVi: 'Bảng phím tắt' },
];

export const App: React.FC = () => {
  const upcomingDates = useMemo(() => getUpcomingDates(14), []);
  const initialDate = upcomingDates[0] ?? '2026-11-27';

  const [lang, setLang] = useState<Lang>(() => readStoredValue(LANG_STORAGE_KEY, ['en', 'vi'], 'en'));
  const [currency, setCurrency] = useState<CurrencyCode>(() =>
    readStoredValue(CURRENCY_STORAGE_KEY, ['VND', 'USD'], 'VND')
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    readStoredValue(THEME_STORAGE_KEY, ['dark', 'light'], 'dark')
  );
  const [shortcutHelpOpen, setShortcutHelpOpen] = useState<boolean>(false);

  const [reservations, setReservations] = useState<ReservationRecord[]>(() => loadReservations());

  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedWave, setSelectedWave] = useState<SeatingWaveId>('wave-1800');
  const [partySize, setPartySize] = useState<number>(2);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>(() => {
    const initialOccupied = getOccupiedSeatIds(initialDate, 'wave-1800', loadReservations());
    return suggestOptimalSeats(2, initialOccupied, false);
  });

  const [courseId, setCourseId] = useState<CourseId>('kaze');
  const [pairingId, setPairingId] = useState<PairingId>('sake-curated');
  const [dietaryFilters, setDietaryFilters] = useState<DietaryTag[]>([]);

  const [guest, setGuest] = useState<GuestDetails>({
    fullName: '',
    email: '',
    phone: '',
    occasion: 'quiet_evening',
    notes: '',
  });

  const [draftBookingCode, setDraftBookingCode] = useState<string>(() =>
    generateBookingCode(initialDate)
  );
  const [activeInvitation, setActiveInvitation] = useState<ReservationRecord | null>(null);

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
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeInvitation) return;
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
  }, [shortcutHelpOpen, activeInvitation]);

  const t = TRANSLATIONS[lang];

  const occupiedSeatIds = useMemo(
    () => getOccupiedSeatIds(selectedDate, selectedWave, reservations),
    [selectedDate, selectedWave, reservations]
  );

  const seatValidation = useMemo(
    () => validateSeatSelection(selectedSeatIds, partySize, occupiedSeatIds),
    [selectedSeatIds, partySize, occupiedSeatIds]
  );

  const dietaryEvaluation = useMemo(
    () => evaluateCourseForDietary(courseId, dietaryFilters, pairingId),
    [courseId, dietaryFilters, pairingId]
  );

  const isPrivateTatami = selectedSeatIds.includes(TATAMI_SEAT_ID);

  const pricing = useMemo(
    () =>
      calculateReservationPricing({
        courseId,
        pairingId,
        guestCount: partySize,
        isPrivateTatami,
      }),
    [courseId, pairingId, partySize, isPrivateTatami]
  );

  const liveWaveAvail = useMemo(
    () => getWaveAvailabilityCount(selectedDate, selectedWave, reservations),
    [selectedDate, selectedWave, reservations]
  );

  const activeWave = SEATING_WAVES.find((w) => w.id === selectedWave) ?? SEATING_WAVES[0]!;

  const syncSeatsForSlot = (
    nextDate: string,
    nextWave: SeatingWaveId,
    nextParty: number,
    preferTatami = false,
    nextReservations: ReservationRecord[] = reservations
  ) => {
    const nextOccupied = getOccupiedSeatIds(nextDate, nextWave, nextReservations);
    const suggested = suggestOptimalSeats(nextParty, nextOccupied, preferTatami);
    setSelectedSeatIds(suggested);
  };

  const handleSelectDate = (nextDate: string) => {
    setSelectedDate(nextDate);
    setDraftBookingCode(generateBookingCode(nextDate));
    syncSeatsForSlot(nextDate, selectedWave, partySize, isPrivateTatami);
  };

  const handleSelectWave = (nextWave: SeatingWaveId) => {
    setSelectedWave(nextWave);
    syncSeatsForSlot(selectedDate, nextWave, partySize, isPrivateTatami);
  };

  const handlePartySizeChange = (nextSize: number) => {
    setPartySize(nextSize);
    if (isPrivateTatami && nextSize >= TATAMI_MIN_GUESTS) {
      return;
    }
    syncSeatsForSlot(selectedDate, selectedWave, nextSize, false);
  };

  const handleToggleSeat = (seatId: string) => {
    if (occupiedSeatIds.includes(seatId)) return;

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

  const handleAutoPick = () => {
    const suggested = suggestOptimalSeats(partySize, occupiedSeatIds, false);
    setSelectedSeatIds(suggested);
  };

  const handleQuickAdjustPartyForTatami = () => {
    setPartySize(TATAMI_MIN_GUESTS);
    if (!occupiedSeatIds.includes(TATAMI_SEAT_ID)) {
      setSelectedSeatIds([TATAMI_SEAT_ID]);
    }
  };

  const handleToggleDietary = (tag: DietaryTag) => {
    setDietaryFilters((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleAttachLabToReservation = (payload: {
    constraints: DietaryTag[];
    checkoutPairingId: PairingId;
    attachmentNote: string;
  }) => {
    setDietaryFilters(payload.constraints);
    setPairingId(payload.checkoutPairingId);
    setGuest((prev) => ({
      ...prev,
      notes: mergeLabNoteIntoGuestNotes(prev.notes, payload.attachmentNote),
    }));
  };

  const handleSubmitBooking = () => {
    if (!seatValidation.valid) return;

    const record: ReservationRecord = {
      bookingCode: draftBookingCode,
      createdAtIso: new Date().toISOString(),
      dateStr: selectedDate,
      waveId: selectedWave,
      seatIds: [...selectedSeatIds],
      partySize,
      courseId,
      pairingId,
      dietaryFilters: [...dietaryFilters],
      guest: {
        ...guest,
        fullName: guest.fullName.trim(),
        email: guest.email.trim(),
        phone: guest.phone.trim(),
        notes: guest.notes.trim(),
      },
      pricing,
      currencyAtBooking: currency,
      status: 'confirmed',
    };

    const updated = saveReservation(record);
    setReservations(updated);
    setActiveInvitation(record);
    setDraftBookingCode(generateBookingCode(selectedDate));

    syncSeatsForSlot(selectedDate, selectedWave, partySize, false, updated);
  };

  const handleReleaseReservation = (bookingCode: string) => {
    const updated = deleteReservation(bookingCode);
    setReservations(updated);
    if (activeInvitation?.bookingCode === bookingCode) {
      setActiveInvitation(null);
    }
  };

  const handleSyncLockFrom3D = (lockedSeatIds: HinokiSeatId[]) => {
    const mappedCounter = lockedSeatIds
      .map((id) => Number(id.slice(1)))
      .filter((num) => num >= 1 && num <= 10)
      .map((num) => `C${num}`);

    if (mappedCounter.length > 0) {
      setPartySize(mappedCounter.length);
      setSelectedSeatIds(mappedCounter);
      return;
    }

    if (lockedSeatIds.some((id) => Number(id.slice(1)) >= 11) && !occupiedSeatIds.includes(TATAMI_SEAT_ID)) {
      setPartySize((prev) => Math.max(prev, TATAMI_MIN_GUESTS));
      setSelectedSeatIds([TATAMI_SEAT_ID]);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar
        t={t}
        lang={lang}
        onLangChange={setLang}
        currency={currency}
        onCurrencyChange={setCurrency}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        reservationCount={reservations.length}
      />

      <main>
        <HeroSection
          t={t}
          lang={lang}
          theme={theme}
          liveSeatsAvailable={liveWaveAvail.totalSeatsAvailable}
          selectedWaveLabel={`${selectedDate} · ${activeWave.startTime}`}
          occupiedLegacySeatIds={occupiedSeatIds}
          selectedLegacySeatIds={selectedSeatIds}
          partySize={partySize}
          onSyncLockToReservation={handleSyncLockFrom3D}
        />

        <Suspense fallback={<WashiSectionFallback id="floorplan" label={t.nav.floorplan} />}>
          <FloorplanSection
            t={t}
            lang={lang}
            upcomingDates={upcomingDates}
            selectedDate={selectedDate}
            onSelectDate={handleSelectDate}
            selectedWave={selectedWave}
            onSelectWave={handleSelectWave}
            partySize={partySize}
            onPartySizeChange={handlePartySizeChange}
            selectedSeatIds={selectedSeatIds}
            occupiedSeatIds={occupiedSeatIds}
            validation={seatValidation}
            savedReservations={reservations}
            onToggleSeat={handleToggleSeat}
            onAutoPick={handleAutoPick}
            onClearSeats={() => setSelectedSeatIds([])}
            onQuickAdjustPartyForTatami={handleQuickAdjustPartyForTatami}
          />
        </Suspense>

        <Suspense fallback={<WashiSectionFallback id="menus" label={t.nav.menus} />}>
          <MenuSection
            t={t}
            lang={lang}
            currency={currency}
            selectedCourseId={courseId}
            onSelectCourse={setCourseId}
            selectedPairingId={pairingId}
            onSelectPairing={setPairingId}
            dietaryFilters={dietaryFilters}
            onToggleDietary={handleToggleDietary}
            onClearDietary={() => setDietaryFilters([])}
            dietaryEvaluation={dietaryEvaluation}
          />
        </Suspense>

        <Suspense fallback={<WashiSectionFallback id="provenance-lab" label={t.nav.provenanceLab} />}>
          <ProvenanceSommelierLab t={t} lang={lang} currency={currency} />
        </Suspense>

        <Suspense fallback={<WashiSectionFallback id="pairing-lab" label={t.nav.pairingLab} />}>
          <PairingAllergenLab
            t={t}
            lang={lang}
            currency={currency}
            partySize={partySize}
            dietaryFilters={dietaryFilters}
            onToggleDietary={handleToggleDietary}
            onClearDietary={() => setDietaryFilters([])}
            onAttachToReservation={handleAttachLabToReservation}
          />
        </Suspense>

        <Suspense fallback={<WashiSectionFallback id="checkout" label={t.nav.checkout} />}>
          <CheckoutSection
            t={t}
            lang={lang}
            currency={currency}
            selectedDate={selectedDate}
            selectedWave={selectedWave}
            selectedSeatIds={selectedSeatIds}
            partySize={partySize}
            seatValidation={seatValidation}
            courseId={courseId}
            pairingId={pairingId}
            dietaryFilters={dietaryFilters}
            pricing={pricing}
            draftBookingCode={draftBookingCode}
            guest={guest}
            onGuestChange={setGuest}
            onSubmitBooking={handleSubmitBooking}
          />
        </Suspense>

        <Suspense fallback={<WashiSectionFallback id="invitations" label={t.nav.invitations} />}>
          <InvitationsVaultSection
            t={t}
            lang={lang}
            currency={currency}
            reservations={reservations}
            onOpenInvitation={setActiveInvitation}
            onReleaseReservation={handleReleaseReservation}
          />
        </Suspense>
      </main>

      <Footer t={t} />

      <StudioShortcutLegend
        lang={lang}
        open={shortcutHelpOpen}
        onToggle={() => setShortcutHelpOpen((prev) => !prev)}
        onClose={() => setShortcutHelpOpen(false)}
        items={KURO_SHORTCUT_ITEMS}
      />

      {activeInvitation && (
        <Suspense fallback={null}>
          <InvitationModal
            reservation={activeInvitation}
            t={t}
            lang={lang}
            currency={currency}
            onClose={() => setActiveInvitation(null)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default App;
