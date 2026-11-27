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
    <section id="invitations" className="no-print py-16 sm:py-22">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              aria-hidden="true"
              className="hanko-stamp font-jp-serif mt-1 hidden h-10 w-10 shrink-0 items-center justify-center text-base font-semibold sm:flex"
            >
              肆
            </div>
            <div>
              <div
                className="font-mono-num text-[10px] font-semibold tracking-[0.22em] uppercase"
                style={{ color: 'var(--accent-hinoki-deep)' }}
              >
                {t.nav.invitations}
              </div>
              <h2
                className="font-serif-display mt-1 text-3xl font-medium sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.invitation.vaultTitle}
              </h2>
            </div>
          </div>

          <span
            className="font-mono-num border px-3 py-1 text-xs font-semibold"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-card)',
              color: 'var(--accent-hinoki-deep)',
            }}
          >
            {String(reservations.length).padStart(2, '0')}
          </span>
        </div>

        {reservations.length === 0 ? (
          <div className="washi-card p-10 text-center">
            <div className="mx-auto inline-flex h-10 w-10 items-center justify-center border" style={{ borderColor: 'var(--border-hairline)', color: 'var(--accent-hinoki)' }}>
              <CalendarIcon className="h-5 w-5" />
            </div>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {t.invitation.vaultEmpty}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reservations.map((res) => {
              const course = getCourseById(res.courseId);
              const wave = SEATING_WAVES.find((w) => w.id === res.waveId) ?? SEATING_WAVES[0]!;
              const isTatami = res.seatIds.includes(TATAMI_SEAT_ID);

              return (
                <div
                  key={res.bookingCode}
                  className="washi-card flex flex-col justify-between p-5"
                >
                  <div className="space-y-3.5">
                    <div
                      className="flex items-center justify-between gap-2 border-b pb-3"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <span className="hanko-stamp font-mono-num px-2 py-0.5 text-xs font-bold">
                        {res.bookingCode}
                      </span>
                      <span
                        className="font-mono-num border px-2 py-0.5 text-[10px] font-semibold uppercase"
                        style={{
                          borderColor: 'var(--accent-moss)',
                          backgroundColor: 'var(--accent-moss-soft)',
                          color: 'var(--accent-moss)',
                        }}
                      >
                        {res.dateStr} · {wave.startTime}
                      </span>
                    </div>

                    <div>
                      <div
                        className="font-serif-display text-2xl font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {res.guest.fullName}
                      </div>
                      <div className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {lang === 'vi' ? course.nameVi : course.nameEn}
                      </div>
                    </div>

                    <div
                      className="flex flex-wrap items-center justify-between gap-2 border px-3 py-2 text-xs"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-canvas)',
                      }}
                    >
                      <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {isTatami ? 'Tatami (T1–T4)' : res.seatIds.join(', ')} · {res.partySize} pax
                      </span>
                      <span
                        className="font-mono-num font-bold"
                        style={{ color: 'var(--accent-vermilion)' }}
                      >
                        {formatMoney(res.pricing.depositVnd, currency)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2 border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
                    <button
                      type="button"
                      onClick={() => onOpenInvitation(res)}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 border px-3.5 py-2.5 text-[11px] font-semibold tracking-[0.08em] uppercase"
                      style={{
                        borderColor: 'var(--accent-sumi)',
                        backgroundColor: 'var(--accent-sumi)',
                        color: 'var(--text-on-sumi)',
                      }}
                    >
                      <PrinterIcon className="h-3.5 w-3.5" />
                      <span>{t.invitation.viewInvitationBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onReleaseReservation(res.bookingCode)}
                      className="cursor-pointer border px-3.5 py-2.5 text-[11px] font-medium uppercase"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-canvas)',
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
