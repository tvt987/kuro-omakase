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
      className="no-print relative overflow-hidden border-b"
      style={{ borderColor: 'var(--border-hairline)' }}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 md:py-14 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-16">
        {/* Left editorial column */}
        <div className="space-y-6 lg:col-span-6">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.16em] uppercase"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--accent-gold-soft)',
              color: 'var(--accent-gold-bright)',
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: 'var(--accent-vermilion)' }}
            />
            <span>{t.hero.sealPill}</span>
          </div>

          <h1
            className="font-serif-display text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl xl:text-[3.65rem]"
            style={{ color: 'var(--text-primary)' }}
          >
            {t.hero.headline}
          </h1>

          <p
            className="max-w-xl text-sm leading-relaxed sm:text-base"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t.hero.subcopy}
          </p>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#floorplan"
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-transform hover:-translate-y-0.5"
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-on-accent)',
              }}
            >
              <span>{t.hero.ctaPrimary}</span>
              <ArrowRightIcon className="h-4 w-4" />
            </a>
            <a
              href="#menus"
              className="inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-medium transition-colors"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              <KnifeCraftIcon className="h-4 w-4" />
              <span>{t.hero.ctaSecondary}</span>
            </a>
          </div>

          {/* Architectural telemetry strip */}
          <div
            className="grid grid-cols-2 gap-3 border-t pt-6 sm:grid-cols-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div>
              <div
                className="text-[10px] font-medium tracking-[0.14em] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.hero.statSeatsLabel}
              </div>
              <div
                className="font-mono-num mt-1 text-sm font-semibold sm:text-base"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.hero.statSeatsValue}
              </div>
            </div>
            <div>
              <div
                className="text-[10px] font-medium tracking-[0.14em] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.hero.statWavesLabel}
              </div>
              <div
                className="font-mono-num mt-1 text-sm font-semibold sm:text-base"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.hero.statWavesValue}
              </div>
            </div>
            <div>
              <div
                className="text-[10px] font-medium tracking-[0.14em] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.hero.statSourceLabel}
              </div>
              <div
                className="mt-1 text-sm font-semibold sm:text-base"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.hero.statSourceValue}
              </div>
            </div>
            <div>
              <div
                className="text-[10px] font-medium tracking-[0.14em] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.hero.statDepositLabel}
              </div>
              <div
                className="font-mono-num mt-1 text-sm font-semibold sm:text-base"
                style={{ color: 'var(--accent-gold-bright)' }}
              >
                {t.hero.statDepositValue}
              </div>
            </div>
          </div>
        </div>

        {/* Right visual gallery frame */}
        <div className="lg:col-span-6">
          <div
            className="relative overflow-hidden rounded-2xl border"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-card)',
              boxShadow: 'var(--shadow-elevated)',
            }}
          >
            {/* Top live badge overlay */}
            <div className="pointer-events-none absolute top-3.5 left-3.5 z-10 flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-semibold tracking-[0.14em] uppercase backdrop-blur-md"
                style={{
                  backgroundColor: 'rgba(11, 10, 9, 0.78)',
                  borderColor: 'rgba(200, 162, 101, 0.45)',
                  color: '#f4efe6',
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: '#6fa382' }}
                />
                <span>{t.hero.liveTag}</span>
                <span className="font-mono-num" style={{ color: '#e0bf87' }}>
                  {liveSeatsAvailable}/14
                </span>
              </span>
            </div>

            {/* Secondary kanban pill */}
            <div className="pointer-events-none absolute top-3.5 right-3.5 z-10 hidden sm:block">
              <span
                className="font-mono-num inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-medium backdrop-blur-md"
                style={{
                  backgroundColor: 'rgba(11, 10, 9, 0.76)',
                  borderColor: 'rgba(200, 162, 101, 0.35)',
                  color: '#d8b888',
                }}
              >
                {selectedWaveLabel}
              </span>
            </div>

            <div className="aspect-[16/10] w-full overflow-hidden">
              <img
                src="./images/hero-hinoki.webp"
                alt={t.hero.captionTitle}
                className="h-full w-full object-cover object-center"
              />
            </div>

            {/* Editorial caption bar */}
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              <div>
                <div
                  className="font-serif-display text-lg font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.hero.captionTitle}
                </div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {t.hero.captionSub}
                </div>
              </div>
              <div
                className="font-serif-display flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border text-lg font-semibold"
                style={{
                  borderColor: 'var(--accent-vermilion)',
                  color: 'var(--accent-vermilion)',
                  backgroundColor: 'var(--accent-vermilion-soft)',
                }}
                aria-hidden="true"
              >
                旬
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
