import React from 'react';
import type { CurrencyCode } from '../engines/pricing';
import type { Lang, Translations } from '../i18n/translations';
import { HankoSealIcon, MoonIcon, SunIcon } from './Icons';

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
  return (
    <header
      className="no-print sticky top-0 z-40 border-b backdrop-blur-md transition-colors"
      style={{
        backgroundColor: 'var(--bg-glass)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand mark */}
        <a
          href="#top"
          className="flex min-w-0 items-center gap-2 focus:outline-none focus-visible:ring-2 sm:gap-2.5"
          style={{ color: 'var(--text-primary)' }}
        >
          <HankoSealIcon className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
          <div className="min-w-0 leading-none">
            <div className="font-serif-display text-sm font-semibold tracking-[0.2em] sm:hidden">
              KURO
            </div>
            <div
              className="mt-0.5 text-[9px] font-medium tracking-[0.24em] uppercase sm:hidden"
              style={{ color: 'var(--accent-gold)' }}
            >
              OMAKASE
            </div>
            <div className="font-serif-display hidden truncate text-lg font-semibold tracking-[0.18em] sm:block sm:text-xl">
              KURO OMAKASE
            </div>
            <div
              className="mt-0.5 hidden truncate text-[11px] tracking-[0.14em] uppercase sm:block"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.brandSubtitle}
            </div>
          </div>
        </a>

        {/* Primary desktop navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
          <a
            href="#floorplan"
            className="text-xs font-medium tracking-[0.12em] uppercase transition-colors hover:opacity-100"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t.nav.floorplan}
          </a>
          <a
            href="#menus"
            className="text-xs font-medium tracking-[0.12em] uppercase transition-colors hover:opacity-100"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t.nav.menus}
          </a>
          <a
            href="#checkout"
            className="text-xs font-medium tracking-[0.12em] uppercase transition-colors hover:opacity-100"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t.nav.checkout}
          </a>
          <a
            href="#invitations"
            className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.12em] uppercase transition-colors hover:opacity-100"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span>{t.nav.invitations}</span>
            {reservationCount > 0 && (
              <span
                className="font-mono-num inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--accent-vermilion)',
                  color: '#ffffff',
                }}
              >
                {reservationCount}
              </span>
            )}
          </a>
        </nav>

        {/* Controls: Language, Currency, Theme */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* VI / EN Toggle */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex rounded-full border p-0.5 text-[11px] font-semibold"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            <button
              type="button"
              onClick={() => onLangChange('en')}
              aria-pressed={lang === 'en'}
              className="cursor-pointer rounded-full px-2 py-1 transition-colors sm:px-2.5"
              style={
                lang === 'en'
                  ? { backgroundColor: 'var(--accent-gold)', color: 'var(--text-on-accent)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLangChange('vi')}
              aria-pressed={lang === 'vi'}
              className="cursor-pointer rounded-full px-2 py-1 transition-colors sm:px-2.5"
              style={
                lang === 'vi'
                  ? { backgroundColor: 'var(--accent-gold)', color: 'var(--text-on-accent)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              VI
            </button>
          </div>

          {/* VND / USD Toggle */}
          <div
            role="group"
            aria-label="Currency"
            className="inline-flex rounded-full border p-0.5 text-[11px] font-semibold"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            <button
              type="button"
              onClick={() => onCurrencyChange('VND')}
              aria-pressed={currency === 'VND'}
              className="cursor-pointer rounded-full px-2 py-1 transition-colors sm:px-2.5"
              style={
                currency === 'VND'
                  ? { backgroundColor: 'var(--accent-gold)', color: 'var(--text-on-accent)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              VNĐ
            </button>
            <button
              type="button"
              onClick={() => onCurrencyChange('USD')}
              aria-pressed={currency === 'USD'}
              className="cursor-pointer rounded-full px-2 py-1 transition-colors sm:px-2.5"
              style={
                currency === 'USD'
                  ? { backgroundColor: 'var(--accent-gold)', color: 'var(--text-on-accent)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              USD
            </button>
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-colors"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--accent-gold)',
            }}
          >
            {theme === 'dark' ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
