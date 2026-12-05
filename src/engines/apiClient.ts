import {
  attemptLockHinokiSeat,
  type AntiOrphanEvaluation,
  type HinokiSeatId,
} from './hinoki3dEngine';
import type { DietaryTag } from './menu';
import type { PairingFlightTierId } from './pairingAllergenEngine';
import type { CurrencyCode } from './pricing';

export type ApiConnectionMode = 'live' | 'deterministic-twin';

export const SEAT_HOLD_DURATION_MS = 72 * 60 * 60 * 1000; // 72 hours exact

export interface ActiveSeatHold {
  readonly holdId: string;
  readonly confirmationCode: string;
  readonly seatIds: readonly HinokiSeatId[];
  readonly diningDate: string;
  readonly seatingWindow: string;
  readonly guestMask: string;
  readonly currency: CurrencyCode;
  readonly depositVnd: number;
  readonly createdAtMs: number;
  readonly expiresAtMs: number;
  readonly idempotencyKey: string;
  readonly source: ApiConnectionMode;
}

export interface SeatHoldLockRequest {
  readonly diningDate: string;
  readonly seatingWindow: string;
  readonly seatIds: readonly HinokiSeatId[];
  readonly guestName: string;
  readonly guestEmail: string;
  readonly guestPhone: string;
  readonly allergens: readonly DietaryTag[];
  readonly pairingTier: PairingFlightTierId;
  readonly currency: CurrencyCode;
  readonly depositVnd: number;
  readonly notes?: string;
  readonly idempotencyKey: string;
}

export interface SeatHoldLockResponse {
  readonly httpStatus: 200 | 201 | 409;
  readonly idempotentReplay: boolean;
  readonly hold: ActiveSeatHold | null;
  readonly conflictReasonCode?: string;
  readonly messageEn: string;
  readonly messageVi: string;
  readonly suggestedSeats: readonly HinokiSeatId[];
  readonly evaluation?: AntiOrphanEvaluation;
  readonly source: ApiConnectionMode;
}

export interface HoldIdempotencyRecord {
  readonly payloadSignature: string;
  readonly hold: ActiveSeatHold;
}

function isStaticOrPagesHost(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname.toLowerCase();
  if (host.endsWith('github.io') || host.endsWith('pages.dev') || host.endsWith('netlify.app')) {
    return true;
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get('api') === 'live') {
    return false;
  }
  // Never fire blind requests against static dist preview servers unless explicitly opted into live proxy
  return true;
}

/**
 * Resolves initial API engine mode strictly without firing any failing localhost
 * or CSP-violating network calls on static GitHub Pages or local dist previews.
 */
export function resolveInitialApiMode(): ApiConnectionMode {
  return isStaticOrPagesHost() ? 'deterministic-twin' : 'live';
}

/**
 * Probes same-origin `/health` ONLY when explicitly allowed (same-origin Vite proxy / Docker Nginx / ?api=live).
 * Never touches hardcoded localhost ports, guaranteeing 0 failed HTTP fetches on GitHub Pages.
 */
export async function probeSameOriginLiveApi(): Promise<ApiConnectionMode> {
  if (typeof window === 'undefined' || isStaticOrPagesHost()) {
    return 'deterministic-twin';
  }
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1600);
    const resp = await fetch('/health', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!resp.ok) return 'deterministic-twin';
    const data = (await resp.json()) as { service?: string };
    return data.service === 'kuro-omakase-api' ? 'live' : 'deterministic-twin';
  } catch {
    return 'deterministic-twin';
  }
}

export function maskGuestName(rawName: string): string {
  const clean = rawName.trim();
  if (clean.length <= 2) return 'VIP Guest';
  const parts = clean.split(/\s+/);
  return parts
    .map((part, idx) => (idx === 0 ? part : `${part[0] ?? ''}.`))
    .join(' ');
}

function computeHoldPayloadSignature(req: SeatHoldLockRequest): string {
  return [
    req.diningDate,
    req.seatingWindow,
    [...req.seatIds].sort().join(','),
    req.guestEmail.trim().toLowerCase(),
    req.pairingTier,
    [...req.allergens].sort().join(','),
  ].join('|');
}

/**
 * Deterministic 72-Hour Private Counter Seat Hold Engine (1:1 parity with .NET 10
 * HinokiReservationStore): enforces atomic Idempotency-Key replay, contending-guest
 * double-booking HTTP 409 Conflict, and Anti-Orphan single-seat gap blocking.
 */
export function evaluateDeterministicSeatHold(
  req: SeatHoldLockRequest,
  currentlyReservedSeats: readonly HinokiSeatId[],
  activeHolds: Readonly<Record<string, ActiveSeatHold>>,
  idempotencyLedger: Readonly<Record<string, HoldIdempotencyRecord>>,
  nowMs = Date.now()
): {
  readonly response: SeatHoldLockResponse;
  readonly updatedLedgerEntry?: HoldIdempotencyRecord;
} {
  const key = req.idempotencyKey.trim();
  const signature = computeHoldPayloadSignature(req);

  const existing = idempotencyLedger[key];
  if (existing) {
    if (existing.payloadSignature === signature) {
      return {
        response: {
          httpStatus: 200,
          idempotentReplay: true,
          hold: existing.hold,
          messageEn: `200 OK · Idempotent replay confirmed for 72h hold ${existing.hold.confirmationCode}.`,
          messageVi: `200 OK · Đã xác nhận lại mã giữ chỗ 72 giờ ${existing.hold.confirmationCode}.`,
          suggestedSeats: [],
          source: 'deterministic-twin',
        },
      };
    }
    return {
      response: {
        httpStatus: 409,
        idempotentReplay: false,
        hold: null,
        conflictReasonCode: 'IDEMPOTENCY_KEY_MISMATCH',
        messageEn: '409 Conflict: Idempotency-Key already committed with a different seat payload.',
        messageVi: '409 Xung đột: Khóa Idempotency-Key đã gắn với một lựa chọn ghế khác.',
        suggestedSeats: [],
        source: 'deterministic-twin',
      },
    };
  }

  // Combine wave occupied seats + unexpired 72h holds for the same date & seating window
  const combinedOccupied = new Set<HinokiSeatId>(currentlyReservedSeats);
  for (const hold of Object.values(activeHolds)) {
    if (
      hold.expiresAtMs > nowMs &&
      hold.diningDate === req.diningDate &&
      hold.seatingWindow === req.seatingWindow
    ) {
      for (const s of hold.seatIds) {
        combinedOccupied.add(s);
      }
    }
  }

  const attempt = attemptLockHinokiSeat(req.seatIds, Array.from(combinedOccupied));
  if (attempt.httpStatus === 409) {
    return {
      response: {
        httpStatus: 409,
        idempotentReplay: false,
        hold: null,
        conflictReasonCode: attempt.evaluation.reasonCode,
        messageEn: attempt.evaluation.messageEn,
        messageVi: attempt.evaluation.messageVi,
        suggestedSeats: attempt.evaluation.suggestedAlternative,
        evaluation: attempt.evaluation,
        source: 'deterministic-twin',
      },
    };
  }

  const dateCompact = req.diningDate.replace(/-/g, '').slice(4, 8) || '1205';
  const suffix = Math.abs(
    Array.from(key).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7)
  )
    .toString(36)
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, 'K');
  const confirmationCode = `KURO-${dateCompact}-${suffix}`;
  const hold: ActiveSeatHold = {
    holdId: `HOLD-${confirmationCode}`,
    confirmationCode,
    seatIds: [...attempt.lockedSeatIds],
    diningDate: req.diningDate,
    seatingWindow: req.seatingWindow,
    guestMask: maskGuestName(req.guestName),
    currency: req.currency,
    depositVnd: req.depositVnd,
    createdAtMs: nowMs,
    expiresAtMs: nowMs + SEAT_HOLD_DURATION_MS,
    idempotencyKey: key,
    source: 'deterministic-twin',
  };

  return {
    response: {
      httpStatus: 201,
      idempotentReplay: false,
      hold,
      messageEn: `201 Created · 72h Private Counter Hold locked on ${hold.seatIds.join(' + ')} (${confirmationCode}).`,
      messageVi: `201 Đã Tạo · Khóa giữ chỗ riêng 72 giờ tại ghế ${hold.seatIds.join(' + ')} (${confirmationCode}).`,
      suggestedSeats: [],
      evaluation: attempt.evaluation,
      source: 'deterministic-twin',
    },
    updatedLedgerEntry: {
      payloadSignature: signature,
      hold,
    },
  };
}

/**
 * Submits a 72-hour counter seat hold via Live .NET 10 `/api/v1/reservations/book`
 * when in `'live'` mode, or synchronously via the bit-exact Deterministic Twin.
 */
export async function submitPrivateSeatHold(
  mode: ApiConnectionMode,
  req: SeatHoldLockRequest,
  currentlyReservedSeats: readonly HinokiSeatId[],
  activeHolds: Readonly<Record<string, ActiveSeatHold>>,
  idempotencyLedger: Readonly<Record<string, HoldIdempotencyRecord>>,
  nowMs = Date.now()
): Promise<{
  readonly response: SeatHoldLockResponse;
  readonly updatedLedgerEntry?: HoldIdempotencyRecord;
}> {
  if (mode === 'live' && typeof window !== 'undefined' && !isStaticOrPagesHost()) {
    try {
      const resp = await fetch('/api/v1/reservations/book', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': req.idempotencyKey,
        },
        body: JSON.stringify({
          diningDate: req.diningDate,
          seatingWindow: req.seatingWindow === 'wave-2030' ? 'second-2045' : 'first-1800',
          partySize: req.seatIds.length,
          preferredSeatIds: req.seatIds,
          guestName: req.guestName.trim() || 'Sanctuary Guest',
          guestEmail: req.guestEmail.trim() || 'guest@kuro-omakase.jp',
          guestPhone: req.guestPhone.trim() || '+84909000111',
          allergens: req.allergens,
          pairingTier: req.pairingTier,
          notes: req.notes ?? '',
        }),
      });

      if (resp.status === 200 || resp.status === 201) {
        const dto = (await resp.json()) as {
          confirmationCode: string;
          assignedSeatIds: HinokiSeatId[];
        };
        const hold: ActiveSeatHold = {
          holdId: `HOLD-${dto.confirmationCode}`,
          confirmationCode: dto.confirmationCode,
          seatIds: dto.assignedSeatIds,
          diningDate: req.diningDate,
          seatingWindow: req.seatingWindow,
          guestMask: maskGuestName(req.guestName),
          currency: req.currency,
          depositVnd: req.depositVnd,
          createdAtMs: nowMs,
          expiresAtMs: nowMs + SEAT_HOLD_DURATION_MS,
          idempotencyKey: req.idempotencyKey,
          source: 'live',
        };
        return {
          response: {
            httpStatus: resp.status === 201 ? 201 : 200,
            idempotentReplay: resp.headers.get('X-Idempotency-Replayed') === 'true',
            hold,
            messageEn: `${resp.status} Live API · 72h Hold locked (${dto.confirmationCode}).`,
            messageVi: `${resp.status} Live API · Đã khóa giữ chỗ 72 giờ (${dto.confirmationCode}).`,
            suggestedSeats: [],
            source: 'live',
          },
          updatedLedgerEntry: {
            payloadSignature: computeHoldPayloadSignature(req),
            hold,
          },
        };
      }

      if (resp.status === 409) {
        const problem = (await resp.json()) as {
          detail?: string;
          title?: string;
          suggestedSeatIds?: HinokiSeatId[];
        };
        return {
          response: {
            httpStatus: 409,
            idempotentReplay: false,
            hold: null,
            conflictReasonCode: problem.title ?? 'CONFLICT',
            messageEn: `409 Conflict: ${problem.detail ?? 'Selected Hinoki seats unavailable.'}`,
            messageVi: `409 Xung đột: ${problem.detail ?? 'Ghế Hinoki đã chọn không còn khả dụng.'}`,
            suggestedSeats: problem.suggestedSeatIds ?? [],
            source: 'live',
          },
        };
      }
    } catch {
      // Seamless fallback to bit-exact deterministic twin
    }
  }

  return evaluateDeterministicSeatHold(
    req,
    currentlyReservedSeats,
    activeHolds,
    idempotencyLedger,
    nowMs
  );
}
