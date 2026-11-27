import React, { useEffect, useMemo, useState } from 'react';
import {
  evaluateCourseForDietary,
  type CourseId,
  type DietaryTag,
  type PairingId,
} from './engines/menu';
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
import { CheckoutSection } from './components/CheckoutSection';
import { FloorplanSection } from './components/FloorplanSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { InvitationModal } from './components/InvitationModal';
import { InvitationsVaultSection } from './components/InvitationsVaultSection';
import { MenuSection } from './components/MenuSection';
import { Navbar } from './components/Navbar';

const THEME_STORAGE_KEY = 'kuro_omakase_theme_v2';
const LANG_STORAGE_KEY = 'kuro_omakase_lang_v1';
const CURRENCY_STORAGE_KEY = 'kuro_omakase_currency_v1';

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

export const App: React.FC = () => {
  const upcomingDates = useMemo(() => getUpcomingDates(14), []);
  const initialDate = upcomingDates[0] ?? '2026-11-27';

  const [lang, setLang] = useState<Lang>(() => readStoredValue(LANG_STORAGE_KEY, ['en', 'vi'], 'en'));
  const [currency, setCurrency] = useState<CurrencyCode>(() =>
    readStoredValue(CURRENCY_STORAGE_KEY, ['VND', 'USD'], 'VND')
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    readStoredValue(THEME_STORAGE_KEY, ['light', 'dark'], 'light')
  );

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
      // Sort counter seats sequentially by order for clean display
      const orderMap = new Map(COUNTER_SEATS.map((s) => [s.id, s.order]));
      next.sort((a, b) => (orderMap.get(a) ?? 99) - (orderMap.get(b) ?? 99));

      // If user already had partySize seats selected, shift selection cleanly to start fresh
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

    // Immediately re-evaluate remaining open seats for the current wave
    syncSeatsForSlot(selectedDate, selectedWave, partySize, false, updated);
  };

  const handleReleaseReservation = (bookingCode: string) => {
    const updated = deleteReservation(bookingCode);
    setReservations(updated);
    if (activeInvitation?.bookingCode === bookingCode) {
      setActiveInvitation(null);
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
          liveSeatsAvailable={liveWaveAvail.totalSeatsAvailable}
          selectedWaveLabel={`${selectedDate} · ${activeWave.startTime}`}
        />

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

        <InvitationsVaultSection
          t={t}
          lang={lang}
          currency={currency}
          reservations={reservations}
          onOpenInvitation={setActiveInvitation}
          onReleaseReservation={handleReleaseReservation}
        />
      </main>

      <Footer t={t} />

      {activeInvitation && (
        <InvitationModal
          reservation={activeInvitation}
          t={t}
          lang={lang}
          currency={currency}
          onClose={() => setActiveInvitation(null)}
        />
      )}
    </div>
  );
};

export default App;
