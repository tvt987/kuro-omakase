import React from 'react';
import { getCourseById } from '../engines/menu';
import { formatMoney, type CurrencyCode } from '../engines/pricing';
import type { ReservationRecord } from '../engines/reservation';
import { SEATING_WAVES, TATAMI_SEAT_ID } from '../engines/seating';
import type { Lang, Translations } from '../i18n/translations';
import { CalendarIcon, PrinterIcon } from './Icons';

interface InvitationsVaultSectionProps {
  t: Translations;
  lang: Lang;
  currency: CurrencyCode;
  reservations: ReservationRecord[];
  onOpenInvitation: (reservation: ReservationRecord) => void;
  onReleaseReservation: (bookingCode: string) => void;
}

export const InvitationsVaultSection: React.FC<InvitationsVaultSectionProps> = ({
  t,
  lang,
  currency,
  reservations,
  onOpenInvitation,
  onReleaseReservation,
}) => {
  return (
    <section id="invitations" className="no-print py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div
              className="font-mono-num text-[11px] font-semibold tracking-[0.2em] uppercase"
              style={{ color: 'var(--accent-gold)' }}
            >
              {t.nav.invitations}
            </div>
            <h2
              className="font-serif-display mt-1 text-3xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.invitation.vaultTitle}
            </h2>
          </div>
          <span
            className="font-mono-num rounded-full border px-3 py-1 text-xs font-semibold"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            {reservations.length}
          </span>
        </div>

        {reservations.length === 0 ? (
          <div className="kuro-surface rounded-2xl p-8 text-center">
            <CalendarIcon className="mx-auto h-7 w-7 opacity-60" />
            <p className="mx-auto mt-3 max-w-md text-sm" style={{ color: 'var(--text-secondary)' }}>
              {t.invitation.vaultEmpty}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {reservations.map((res) => {
              const course = getCourseById(res.courseId);
              const wave = SEATING_WAVES.find((w) => w.id === res.waveId) ?? SEATING_WAVES[0]!;
              const isTatami = res.seatIds.includes(TATAMI_SEAT_ID);

              return (
                <div
                  key={res.bookingCode}
                  className="kuro-card flex flex-col justify-between rounded-2xl p-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-mono-num text-sm font-bold"
                        style={{ color: 'var(--accent-gold-bright)' }}
                      >
                        {res.bookingCode}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase"
                        style={{
                          backgroundColor: 'var(--accent-jade-soft)',
                          color: 'var(--accent-jade)',
                        }}
                      >
                        {res.dateStr} · {wave.startTime}
                      </span>
                    </div>

                    <div>
                      <div
                        className="font-serif-display text-xl font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {res.guest.fullName}
                      </div>
                      <div className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {lang === 'vi' ? course.nameVi : course.nameEn}
                      </div>
                    </div>

                    <div
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-elevated)',
                      }}
                    >
                      <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {isTatami ? 'Tatami (T1–T4)' : res.seatIds.join(', ')} · {res.partySize} pax
                      </span>
                      <span
                        className="font-mono-num font-semibold"
                        style={{ color: 'var(--accent-gold-bright)' }}
                      >
                        {formatMoney(res.pricing.depositVnd, currency)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2 pt-3">
                    <button
                      type="button"
                      onClick={() => onOpenInvitation(res)}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--accent-gold)',
                        color: 'var(--text-on-accent)',
                      }}
                    >
                      <PrinterIcon className="h-3.5 w-3.5" />
                      <span>{t.invitation.viewInvitationBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onReleaseReservation(res.bookingCode)}
                      className="cursor-pointer rounded-full border px-3.5 py-2 text-xs font-medium"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {t.invitation.releaseSeatBtn}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
