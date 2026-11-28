import React, { Suspense, lazy } from 'react';
import type { HinokiSeatId } from '../engines/hinoki3dEngine';
import type { Lang, Translations } from '../i18n/translations';
import { ArrowRightIcon, KnifeCraftIcon } from './Icons';

const HinokiCounter3DStage = lazy(() =>
  import('./HinokiCounter3DStage').then((mod) => ({ default: mod.HinokiCounter3DStage }))
);

interface HeroSectionProps {
  t: Translations;
  lang: Lang;
  theme: 'dark' | 'light';
  liveSeatsAvailable: number;
  selectedWaveLabel: string;
  occupiedLegacySeatIds: readonly string[];
  selectedLegacySeatIds: readonly string[];
  partySize: number;
  onSyncLockToReservation: (lockedSeatIds: HinokiSeatId[]) => void;
}

const StageLoadingFallback: React.FC<{ isVi: boolean }> = ({ isVi }) => (
  <div
    aria-busy="true"
    className="gallery-frame flex h-[480px] flex-col items-center justify-center gap-3 p-6 text-center sm:h-[540px] lg:h-[580px]"
  >
    <span
      className="font-jp-serif text-lg tracking-[0.28em]"
      style={{ color: 'var(--accent-hinoki-deep)' }}
    >
      木曽檜・十四席
    </span>
    <span
      className="font-mono-num text-[11px] font-semibold tracking-[0.18em] uppercase"
      style={{ color: 'var(--text-secondary)' }}
    >
      {isVi
        ? 'Đang khởi tạo không gian 3D Quầy Gỗ Hinoki...'
        : 'Initializing 60fps 3D Kyoto Hinoki Counter...'}
    </span>
  </div>
);

export const HeroSection: React.FC<HeroSectionProps> = ({
  t,
  lang,
  theme,
  liveSeatsAvailable,
  selectedWaveLabel,
  occupiedLegacySeatIds,
  selectedLegacySeatIds,
  partySize,
  onSyncLockToReservation,
}) => {
  const isVi = lang === 'vi';

  return (
    <section id="top" className="no-print tatami-rule relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6 md:py-4 lg:px-8">
        {/* Compact Michelin Monograph Editorial Masthead Strip Above the 3D Stage */}
        <div className="mb-3 flex flex-col justify-between gap-2.5 lg:flex-row lg:items-end lg:gap-4">
          <div className="min-w-0 space-y-1">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span
                className="inline-block h-1.5 w-1.5 shrink-0"
                style={{ backgroundColor: 'var(--accent-vermilion)' }}
                aria-hidden="true"
              />
              <span
                className="font-mono-num text-[9px] font-semibold tracking-[0.18em] uppercase sm:text-[10px]"
                style={{ color: 'var(--accent-vermilion-ink)' }}
              >
                {t.hero.sealPill}
              </span>
              <span
                className="font-mono-num hidden border px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.12em] uppercase sm:inline-block"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--accent-hinoki-deep)',
                }}
              >
                v4.0 · THREE.JS PBR · {liveSeatsAvailable}/14 LIVE
              </span>
            </div>

            <h1
              className="font-serif-display text-2xl leading-[1.08] font-medium tracking-[-0.01em] sm:text-3xl lg:text-[2rem]"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.hero.headline}
            </h1>
          </div>

          {/* Architectural Editorial CTAs */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <a
              href="#floorplan"
              className="inline-flex items-center gap-1.5 border px-3.5 py-2 text-[10px] font-semibold tracking-[0.12em] uppercase transition-all hover:opacity-90"
              style={{
                borderColor: 'var(--accent-sumi)',
                backgroundColor: 'var(--accent-sumi)',
                color: 'var(--text-on-sumi)',
              }}
            >
              <span>{t.hero.ctaPrimary}</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </a>

            <a
              href="#menus"
              className="inline-flex items-center gap-1.5 border px-3 py-2 text-[10px] font-semibold tracking-[0.1em] uppercase transition-colors"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
              }}
            >
              <KnifeCraftIcon className="h-3.5 w-3.5" />
              <span>{t.hero.ctaSecondary}</span>
            </a>
          </div>
        </div>

        {/* PRIMARY ABOVE-THE-FOLD 60FPS 3D KYOTO HINOKI COUNTER & EDOMAE COURSE THEATER */}
        <Suspense fallback={<StageLoadingFallback isVi={isVi} />}>
          <HinokiCounter3DStage
            lang={lang}
            theme={theme}
            occupiedLegacySeatIds={occupiedLegacySeatIds}
            selectedLegacySeatIds={selectedLegacySeatIds}
            partySize={partySize}
            selectedWaveLabel={selectedWaveLabel}
            onSyncLockToReservation={onSyncLockToReservation}
          />
        </Suspense>

        {/* Architectural Tatami Ledger Strip (4 Key Provenance Pillars) */}
        <div
          className="mt-6 grid grid-cols-2 border-y sm:grid-cols-4 lg:mt-8"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          <div
            className="border-r border-b px-4 py-3.5 sm:border-b-0 sm:px-6 sm:py-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div
              className="font-mono-num text-[10px] font-medium tracking-[0.16em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.hero.statSeatsLabel}
            </div>
            <div
              className="font-serif-display mt-1 text-lg font-semibold sm:text-xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.hero.statSeatsValue}
            </div>
          </div>

          <div
            className="border-b px-4 py-3.5 sm:border-r sm:border-b-0 sm:px-6 sm:py-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div
              className="font-mono-num text-[10px] font-medium tracking-[0.16em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.hero.statWavesLabel}
            </div>
            <div
              className="font-mono-num mt-1.5 text-sm font-semibold sm:text-base"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.hero.statWavesValue}
            </div>
          </div>

          <div
            className="border-r px-4 py-3.5 sm:px-6 sm:py-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div
              className="font-mono-num text-[10px] font-medium tracking-[0.16em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.hero.statSourceLabel}
            </div>
            <div
              className="font-serif-display mt-1 text-lg font-semibold sm:text-xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.hero.statSourceValue}
            </div>
          </div>

          <div className="px-4 py-3.5 sm:px-6 sm:py-4">
            <div
              className="font-mono-num text-[10px] font-medium tracking-[0.16em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.hero.statDepositLabel}
            </div>
            <div
              className="font-serif-display mt-1 text-lg font-semibold sm:text-xl"
              style={{ color: 'var(--accent-vermilion-ink)' }}
            >
              {t.hero.statDepositValue}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
