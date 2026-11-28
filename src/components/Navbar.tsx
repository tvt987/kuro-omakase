import React from 'react';
import type { CurrencyCode } from '../engines/pricing';
import type { Lang, Translations } from '../i18n/translations';
import { HankoSealIcon, KyotoCrestDivider, MoonIcon, SunIcon } from './Icons';

interface NavbarProps {
  t: Translations;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  reservationCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  t,
  lang,
  onLangChange,
  currency,
  onCurrencyChange,
  theme,
  onToggleTheme,
  reservationCount,
}) => {
  const controlsBlock = (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
      {/* EN / VI Toggle */}
      <div
        role="group"
        aria-label="Language"
        className="inline-flex border p-0.5 text-[10px] font-semibold tracking-[0.1em]"
        style={{
          borderColor: 'var(--border-hairline)',
          backgroundColor: 'var(--bg-card)',
        }}
      >
        <button
          type="button"
          onClick={() => onLangChange('en')}
          aria-pressed={lang === 'en'}
          className="cursor-pointer px-2 py-1 transition-colors"
          style={
            lang === 'en'
              ? { backgroundColor: 'var(--accent-sumi)', color: 'var(--text-on-sumi)' }
              : { color: 'var(--text-muted)' }
          }
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => onLangChange('vi')}
          aria-pressed={lang === 'vi'}
          className="cursor-pointer px-2 py-1 transition-colors"
          style={
            lang === 'vi'
              ? { backgroundColor: 'var(--accent-sumi)', color: 'var(--text-on-sumi)' }
              : { color: 'var(--text-muted)' }
          }
        >
          VI
        </button>
      </div>

      {/* VNĐ / USD Toggle */}
      <div
        role="group"
        aria-label="Currency"
        className="inline-flex border p-0.5 text-[10px] font-semibold tracking-[0.06em]"
        style={{
          borderColor: 'var(--border-hairline)',
          backgroundColor: 'var(--bg-card)',
        }}
      >
        <button
          type="button"
          onClick={() => onCurrencyChange('VND')}
          aria-pressed={currency === 'VND'}
          className="cursor-pointer px-2 py-1 transition-colors"
          style={
            currency === 'VND'
              ? { backgroundColor: 'var(--accent-sumi)', color: 'var(--text-on-sumi)' }
              : { color: 'var(--text-muted)' }
          }
        >
          VNĐ
        </button>
        <button
          type="button"
          onClick={() => onCurrencyChange('USD')}
          aria-pressed={currency === 'USD'}
          className="cursor-pointer px-2 py-1 transition-colors"
          style={
            currency === 'USD'
              ? { backgroundColor: 'var(--accent-sumi)', color: 'var(--text-on-sumi)' }
              : { color: 'var(--text-muted)' }
          }
        >
          USD
        </button>
      </div>

      {/* Sumi Evening / Warm Washi Paper Daylight Toggle */}
      <button
        type="button"
        data-testid="theme-toggle"
        onClick={onToggleTheme}
        aria-label={
          theme === 'dark'
            ? 'Switch to Warm Washi Paper Daylight Mode'
            : 'Switch to Evening Sumi Counter Mode'
        }
        title={
          theme === 'dark'
            ? 'Warm Washi Paper Daylight Mode (#F6F1E7)'
            : 'Evening Sumi Counter Mode (#0D0C0B)'
        }
        className="inline-flex h-[29px] cursor-pointer items-center gap-1.5 border px-2 text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors"
        style={{
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-card)',
          color: 'var(--accent-hinoki-deep)',
        }}
      >
        {theme === 'dark' ? (
          <>
            <SunIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{t.themeToggle.washiDay}</span>
          </>
        ) : (
          <>
            <MoonIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{t.themeToggle.sumiNight}</span>
          </>
        )}
      </button>
    </div>
  );

  return (
    <>
      {/* Serene Kyoto Michelin Editorial Masthead */}
      <header
        className="no-print border-b transition-colors"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {/* Mobile compact utility strip */}
        <div
          className="flex items-center justify-between gap-2 border-b px-4 py-2 md:hidden"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <span
            className="font-mono-num text-[10px] tracking-[0.14em] uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            14 SEATS · v4.0
          </span>
          {controlsBlock}
        </div>

        {/* Centered Fine-Dining Crest Masthead */}
        <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 md:py-3 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-2.5 md:grid-cols-12">
            {/* Left Monograph Colophon (Desktop) */}
            <div className="hidden md:col-span-3 md:flex md:items-center md:gap-3">
              <span
                className="font-jp-serif text-xs tracking-[0.2em]"
                style={{ color: 'var(--accent-vermilion-ink)' }}
                aria-hidden="true"
              >
                京都懐石
              </span>
              <span
                className="h-6 w-px"
                style={{ backgroundColor: 'var(--border-hairline)' }}
                aria-hidden="true"
              />
              <div className="leading-snug">
                <div
                  className="font-mono-num text-[10px] font-medium tracking-[0.16em] uppercase"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  14 SEATS ONLY
                </div>
                <div
                  className="font-mono-num text-[10px] tracking-[0.1em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  18:00 · 20:30
                </div>
              </div>
            </div>

            {/* Center Michelin Fine-Dining Crest */}
            <div className="flex flex-col items-center text-center md:col-span-6">
              <a
                href="#top"
                className="group inline-flex flex-col items-center focus:outline-none focus-visible:ring-2"
                style={{ color: 'var(--text-primary)' }}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className="hidden h-px w-8 sm:block"
                    style={{ backgroundColor: 'var(--border-strong)' }}
                    aria-hidden="true"
                  />
                  <HankoSealIcon className="h-8 w-8 shrink-0 transition-transform duration-300 group-hover:scale-[1.03] sm:h-9 sm:w-9" />
                  <span
                    className="hidden h-px w-8 sm:block"
                    style={{ backgroundColor: 'var(--border-strong)' }}
                    aria-hidden="true"
                  />
                </div>
                <div className="font-serif-display mt-1.5 text-xl font-semibold tracking-[0.26em] sm:text-2xl">
                  KURO OMAKASE
                </div>
                <div className="mt-0.5 flex items-center justify-center">
                  <KyotoCrestDivider className="h-3 w-20" />
                </div>
                <div
                  className="mt-0.5 text-[9px] font-medium tracking-[0.22em] uppercase sm:text-[10px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t.brandSubtitle}
                </div>
              </a>
            </div>

            {/* Right Editorial Controls (Desktop) */}
            <div className="hidden md:col-span-3 md:flex md:justify-end">
              {controlsBlock}
            </div>
          </div>
        </div>
      </header>

      {/* Sticky Hairline Tatami Navigation Rail */}
      <div
        className="no-print tatami-rule sticky top-0 z-40 backdrop-blur-md transition-colors"
        style={{
          backgroundColor: 'var(--bg-glass)',
        }}
      >
        <nav
          aria-label="Primary"
          className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-4 py-2.5 sm:gap-x-5 sm:px-6 lg:gap-x-6 lg:px-8"
        >
          <a
            href="#floorplan"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors hover:opacity-75"
            style={{ color: 'var(--text-primary)' }}
          >
            <span className="font-mono-num text-[10px]" style={{ color: 'var(--accent-hinoki)' }}>
              01
            </span>
            <span>{t.nav.floorplan}</span>
          </a>

          <span
            className="hidden h-3 w-px sm:inline-block"
            style={{ backgroundColor: 'var(--border-hairline)' }}
            aria-hidden="true"
          />

          <a
            href="#menus"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors hover:opacity-75"
            style={{ color: 'var(--text-primary)' }}
          >
            <span className="font-mono-num text-[10px]" style={{ color: 'var(--accent-hinoki)' }}>
              02
            </span>
            <span>{t.nav.menus}</span>
          </a>

          <span
            className="hidden h-3 w-px sm:inline-block"
            style={{ backgroundColor: 'var(--border-hairline)' }}
            aria-hidden="true"
          />

          <a
            href="#provenance-lab"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors hover:opacity-75"
            style={{ color: 'var(--text-primary)' }}
          >
            <span className="font-mono-num text-[10px]" style={{ color: 'var(--accent-vermilion-ink)' }}>
              03
            </span>
            <span>{t.nav.provenanceLab}</span>
          </a>

          <span
            className="hidden h-3 w-px sm:inline-block"
            style={{ backgroundColor: 'var(--border-hairline)' }}
            aria-hidden="true"
          />

          <a
            href="#pairing-lab"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors hover:opacity-75"
            style={{ color: 'var(--text-primary)' }}
          >
            <span className="font-mono-num text-[10px]" style={{ color: 'var(--accent-hinoki)' }}>
              04
            </span>
            <span>{t.nav.pairingLab}</span>
          </a>

          <span
            className="hidden h-3 w-px sm:inline-block"
            style={{ backgroundColor: 'var(--border-hairline)' }}
            aria-hidden="true"
          />

          <a
            href="#checkout"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors hover:opacity-75"
            style={{ color: 'var(--text-primary)' }}
          >
            <span className="font-mono-num text-[10px]" style={{ color: 'var(--accent-hinoki)' }}>
              05
            </span>
            <span>{t.nav.checkout}</span>
          </a>

          <span
            className="hidden h-3 w-px sm:inline-block"
            style={{ backgroundColor: 'var(--border-hairline)' }}
            aria-hidden="true"
          />

          <a
            href="#invitations"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors hover:opacity-75"
            style={{ color: 'var(--text-primary)' }}
          >
            <span className="font-mono-num text-[10px]" style={{ color: 'var(--accent-hinoki)' }}>
              06
            </span>
            <span>{t.nav.invitations}</span>
            {reservationCount > 0 && (
              <span
                className="font-mono-num inline-flex h-4 min-w-4 items-center justify-center px-1 text-[10px] font-semibold"
                style={{
                  backgroundColor: 'var(--accent-vermilion)',
                  color: 'var(--text-on-vermilion)',
                }}
              >
                {reservationCount}
              </span>
            )}
          </a>
        </nav>
      </div>
    </>
  );
};
