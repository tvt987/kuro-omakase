import React from 'react';
import type { Translations } from '../i18n/translations';
import { ArrowRightIcon, KnifeCraftIcon } from './Icons';

interface HeroSectionProps {
  t: Translations;
  liveSeatsAvailable: number;
  selectedWaveLabel: string;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  t,
  liveSeatsAvailable,
  selectedWaveLabel,
}) => {
  return (
    <section
      id="top"
      className="no-print tatami-rule relative overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 items-center gap-9 lg:grid-cols-12 lg:gap-11">
          {/* Left Editorial Monograph Column */}
          <div className="space-y-6 lg:col-span-5">
            {/* Traditional Vermilion Eyebrow Stamp */}
            <div className="inline-flex items-center gap-2.5">
              <span
                className="inline-block h-2 w-2 shrink-0"
                style={{ backgroundColor: 'var(--accent-vermilion)' }}
                aria-hidden="true"
              />
              <span
                className="font-mono-num text-[10px] font-semibold tracking-[0.2em] uppercase sm:text-[11px]"
                style={{ color: 'var(--accent-vermilion-ink)' }}
              >
                {t.hero.sealPill}
              </span>
            </div>

            <h1
              className="font-serif-display text-4xl leading-[1.08] font-medium tracking-[-0.01em] sm:text-5xl xl:text-[3.5rem]"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.hero.headline}
            </h1>

            {/* Hinoki hairline flourish */}
            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px w-12" style={{ backgroundColor: 'var(--accent-hinoki)' }} />
              <span
                className="font-jp-serif text-xs tracking-[0.3em]"
                style={{ color: 'var(--accent-hinoki-deep)' }}
              >
                一期一会
              </span>
            </div>

            <p
              className="max-w-lg text-sm leading-[1.8] sm:text-[15px]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {t.hero.subcopy}
            </p>

            {/* Architectural Editorial CTAs */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="#floorplan"
                className="inline-flex items-center gap-2 border px-5 py-3 text-[11px] font-semibold tracking-[0.12em] uppercase transition-all hover:opacity-90"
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
                className="inline-flex items-center gap-2 border px-4 py-3 text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors"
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

          {/* Right Museum-Matted Culinary Plate + Vertical Japanese Tanzaku */}
          <div className="lg:col-span-7">
            <div className="flex items-stretch gap-3 sm:gap-4">
              {/* Pale Stone Museum Frame */}
              <div className="gallery-frame min-w-0 flex-1">
                {/* Clean Plate Header Strip (Zero overlays muddying photography) */}
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 sm:px-5"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-card)',
                  }}
                >
                  <div className="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.16em] uppercase">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--accent-moss)' }}
                    />
                    <span style={{ color: 'var(--text-secondary)' }}>{t.hero.liveTag}</span>
                    <span
                      className="font-mono-num font-bold"
                      style={{ color: 'var(--accent-vermilion-ink)' }}
                    >
                      {liveSeatsAvailable}/14
                    </span>
                  </div>
                  <span
                    className="font-mono-num text-[10px] tracking-[0.1em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {selectedWaveLabel}
                  </span>
                </div>

                {/* Matted Photograph */}
                <div className="p-3 sm:p-4" style={{ backgroundColor: 'var(--bg-card)' }}>
                  <div
                    className="aspect-[16/10] w-full overflow-hidden border"
                    style={{ borderColor: 'var(--border-ink)' }}
                  >
                    <img
                      src="./images/hero-hinoki.webp"
                      alt={t.hero.captionTitle}
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                </div>

                {/* Editorial Gallery Colophon Bar */}
                <div
                  className="flex items-center justify-between gap-4 border-t px-4 py-3.5 sm:px-5 sm:py-4"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-card)',
                  }}
                >
                  <div className="min-w-0">
                    <div
                      className="font-serif-display text-lg font-semibold leading-snug sm:text-xl"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {t.hero.captionTitle}
                    </div>
                    <div className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {t.hero.captionSub}
                    </div>
                  </div>
                  {/* Traditional Vermilion Hanko Stamp */}
                  <div
                    className="hanko-stamp font-jp-serif flex h-10 w-10 shrink-0 items-center justify-center text-lg font-semibold"
                    aria-hidden="true"
                  >
                    旬
                  </div>
                </div>
              </div>

              {/* Vertical Japanese Tanzaku Poetry Accent Slip (Desktop / Tablet) */}
              <aside
                aria-hidden="true"
                className="hidden shrink-0 flex-col items-center justify-between border py-4 sm:flex"
                style={{
                  width: '38px',
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-card)',
                }}
              >
                <span
                  className="h-1.5 w-1.5"
                  style={{ backgroundColor: 'var(--accent-vermilion)' }}
                />
                <span
                  className="writing-vertical-rl font-jp-serif text-xs tracking-[0.32em]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  木曽檜一木造り・十四席
                </span>
                <span
                  className="font-mono-num text-[9px] tracking-widest"
                  style={{ color: 'var(--accent-hinoki)' }}
                >
                  XIV
                </span>
              </aside>
            </div>
          </div>
        </div>

        {/* Architectural Tatami Ledger Strip (4 Key Provenance Pillars) */}
        <div
          className="mt-10 grid grid-cols-2 border-y sm:grid-cols-4 lg:mt-12"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          <div
            className="border-r border-b px-4 py-4 sm:border-b-0 sm:px-6 sm:py-5"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div
              className="font-mono-num text-[10px] font-medium tracking-[0.16em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.hero.statSeatsLabel}
            </div>
            <div
              className="font-serif-display mt-1 text-xl font-semibold sm:text-2xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.hero.statSeatsValue}
            </div>
          </div>

          <div
            className="border-b px-4 py-4 sm:border-r sm:border-b-0 sm:px-6 sm:py-5"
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
            className="border-r px-4 py-4 sm:px-6 sm:py-5"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div
              className="font-mono-num text-[10px] font-medium tracking-[0.16em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.hero.statSourceLabel}
            </div>
            <div
              className="font-serif-display mt-1 text-xl font-semibold sm:text-2xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.hero.statSourceValue}
            </div>
          </div>

          <div className="px-4 py-4 sm:px-6 sm:py-5">
            <div
              className="font-mono-num text-[10px] font-medium tracking-[0.16em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.hero.statDepositLabel}
            </div>
            <div
              className="font-serif-display mt-1 text-xl font-semibold sm:text-2xl"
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
