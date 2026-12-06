import React, { useState } from 'react';
import type { ApiConnectionMode } from '../engines/apiClient';
import { SUPPORTED_CURRENCIES, type CurrencyCode } from '../engines/pricing';
import type { Lang } from '../i18n/translations';
import { CloseIcon, HankoSealIcon, MoonIcon, SunIcon } from './Icons';

export interface NavbarProps {
  readonly lang: Lang;
  readonly onLangChange: (lang: Lang) => void;
  readonly currency: CurrencyCode;
  readonly onCurrencyChange: (currency: CurrencyCode) => void;
  readonly theme: 'dark' | 'light';
  readonly onToggleTheme: () => void;
  readonly apiMode: ApiConnectionMode;
  readonly onProbeApiMode: () => void;
  readonly activeHoldCount: number;
  readonly reservationCount: number;
  readonly compareCount: number;
  readonly onOpenComparator: () => void;
  readonly onOpenDossier: () => void;
  readonly onOpenDocs: () => void;
  readonly onJumpSection: (id: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  lang,
  onLangChange,
  currency,
  onCurrencyChange,
  theme,
  onToggleTheme,
  apiMode,
  onProbeApiMode,
  activeHoldCount,
  reservationCount,
  compareCount,
  onOpenComparator,
  onOpenDossier,
  onOpenDocs,
  onJumpSection,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isVi = lang === 'vi';

  const navLinks = [
    { id: 'floorplan', label: isVi ? 'Quầy 10 Ghế' : 'Counter Plan' },
    { id: 'kaiseki-builder', label: isVi ? 'Thực Đơn 18 Món' : 'Kaiseki Arc' },
    { id: 'sommelier-studio', label: isVi ? 'Kikisake-shi Sake' : 'Sake Radar' },
    { id: 'comparator-band', label: isVi ? 'So Sánh 3×3' : 'Comparator' },
    { id: 'hold-dossier', label: isVi ? 'Giữ Chỗ 72h' : '72h Hold' },
  ] as const;

  const badgeTotal = activeHoldCount + reservationCount;

  return (
    <header
      className="no-print kuro-masthead sticky top-0 z-40 border-b"
      style={{ height: '56px' }}
    >
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-5">
        {/* Compact Ginza Monograph Brand + API Mode Badge */}
        <div className="flex min-w-0 items-center gap-2">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onJumpSection('top');
            }}
            className="flex shrink-0 items-center gap-2 focus:outline-none"
          >
            <HankoSealIcon className="h-7 w-7 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="font-serif-display text-sm font-semibold tracking-[0.16em] text-[#F6F1E7] sm:text-lg sm:tracking-[0.2em]">
                KURO<span className="hidden sm:inline"> OMAKASE</span>
              </span>
              <span className="font-mono-num text-[8px] font-medium tracking-[0.14em] text-[#D4B483] uppercase sm:text-[8.5px] sm:tracking-[0.18em]">
                GINZA · HINOKI
              </span>
            </div>
          </a>

          <button
            type="button"
            onClick={onProbeApiMode}
            data-testid="api-mode-badge"
            className="font-mono-num hidden cursor-pointer items-center gap-1.5 border px-2 py-0.5 text-[9px] font-semibold tracking-[0.1em] uppercase transition-colors hover:border-[#D4B483] xl:inline-flex"
            style={{
              borderColor:
                apiMode === 'live'
                  ? 'rgba(122, 184, 150, 0.55)'
                  : 'rgba(212, 180, 131, 0.4)',
              backgroundColor:
                apiMode === 'live'
                  ? 'rgba(122, 184, 150, 0.16)'
                  : 'rgba(212, 180, 131, 0.12)',
              color: apiMode === 'live' ? '#9EE2BE' : '#EED3A7',
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: apiMode === 'live' ? '#7AB896' : '#D4B483' }}
            />
            <span>{apiMode === 'live' ? 'LIVE API' : 'DETERMINISTIC TWIN'}</span>
          </button>
        </div>

        {/* 5 Concise Workbench Anchors (Desktop) */}
        <nav
          aria-label="Primary workbench navigation"
          className="hidden items-center gap-3.5 lg:flex xl:gap-5"
        >
          {navLinks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onJumpSection(item.id)}
              className="cursor-pointer whitespace-nowrap border-b border-transparent py-1 text-[10.5px] font-semibold tracking-[0.11em] text-[#DED4C5] uppercase transition-colors hover:border-[#D4B483] hover:text-[#F6F1E7]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right Controls: 4 Currencies (JPY/USD/VND/SGD), EN/VI, Theme, Compare, Dossier */}
        <div className="flex shrink-0 items-center gap-1.5">
          {/* 4-Currency Switcher */}
          <div
            role="group"
            aria-label="Currency"
            className="hidden items-center border p-0.5 md:flex"
            style={{
              borderColor: 'rgba(212, 180, 131, 0.28)',
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
            }}
          >
            {SUPPORTED_CURRENCIES.map((cur) => (
              <button
                key={cur}
                type="button"
                data-testid={`currency-${cur}`}
                onClick={() => onCurrencyChange(cur)}
                aria-pressed={currency === cur}
                className="font-mono-num cursor-pointer px-1.5 py-0.5 text-[9.5px] font-semibold transition-colors"
                style={
                  currency === cur
                    ? { backgroundColor: '#D4B483', color: '#14100C' }
                    : { color: '#CFC4B4' }
                }
              >
                {cur}
              </button>
            ))}
          </div>

          {/* EN / VI Toggle */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex border p-0.5"
            style={{
              borderColor: 'rgba(212, 180, 131, 0.28)',
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
            }}
          >
            {(['en', 'vi'] as const).map((code) => (
              <button
                key={code}
                type="button"
                data-testid={`lang-${code}`}
                onClick={() => onLangChange(code)}
                aria-pressed={lang === code}
                className="font-mono-num cursor-pointer px-1.5 py-0.5 text-[9.5px] font-semibold uppercase transition-colors"
                style={
                  lang === code
                    ? { backgroundColor: '#F6F1E7', color: '#14100C' }
                    : { color: '#CFC4B4' }
                }
              >
                {code}
              </button>
            ))}
          </div>

          {/* Sumi / Washi Theme Toggle */}
          <button
            type="button"
            data-testid="theme-toggle"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Washi Daylight Theme' : 'Switch to Sumi Evening Theme'}
            className="inline-flex h-7 cursor-pointer items-center gap-1 border px-2 text-[9.5px] font-semibold tracking-[0.08em] uppercase transition-colors hover:border-[#D4B483]"
            style={{
              borderColor: 'rgba(212, 180, 131, 0.35)',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              color: '#E6CCA2',
            }}
          >
            {theme === 'dark' ? (
              <>
                <SunIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Washi</span>
              </>
            ) : (
              <>
                <MoonIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sumi</span>
              </>
            )}
          </button>

          {/* Compare Slide-Over Trigger */}
          <button
            type="button"
            data-testid="open-comparator-btn"
            onClick={onOpenComparator}
            className="font-mono-num hidden h-7 cursor-pointer items-center gap-1 border px-2 text-[9.5px] font-semibold tracking-[0.08em] uppercase transition-colors hover:border-[#D4B483] sm:inline-flex"
            style={{
              borderColor: 'rgba(212, 180, 131, 0.38)',
              backgroundColor: 'rgba(212, 180, 131, 0.12)',
              color: '#F6F1E7',
            }}
          >
            <span>{isVi ? 'So Sánh' : 'Compare'}</span>
            <span className="text-[#D4B483]">{compareCount}</span>
          </button>

          {/* Project Technical Documentation Dossier Launcher */}
          <button
            type="button"
            data-testid="project-docs-launcher"
            onClick={onOpenDocs}
            aria-label={isVi ? 'Mở Tài Liệu Kỹ Thuật Dự Án' : 'Open Project Technical Docs'}
            className="font-mono-num inline-flex h-7 cursor-pointer items-center gap-1 border px-2 text-[9.5px] font-semibold tracking-[0.08em] uppercase transition-colors hover:border-[#F6F1E7]"
            style={{
              borderColor: 'rgba(212, 180, 131, 0.52)',
              backgroundColor: 'rgba(212, 180, 131, 0.16)',
              color: '#F6F1E7',
            }}
          >
            <span
              className="hidden h-1.5 w-1.5 rounded-full bg-[#D4B483] sm:inline-block"
              aria-hidden="true"
            />
            <span className="sm:hidden">Docs</span>
            <span className="hidden sm:inline">{isVi ? 'Tài Liệu' : 'Docs'}</span>
          </button>

          {/* A4 Calligraphy Dossier / Hold Vault Trigger */}
          <button
            type="button"
            data-testid="open-dossier-btn"
            onClick={onOpenDossier}
            className="font-mono-num inline-flex h-7 cursor-pointer items-center gap-1.5 border px-2.5 text-[9.5px] font-semibold tracking-[0.08em] uppercase transition-opacity hover:opacity-90"
            style={{
              borderColor: '#B83B2A',
              backgroundColor: '#B83B2A',
              color: '#F6F1E7',
            }}
          >
            <span>{isVi ? 'Hồ Sơ A4' : 'Dossier'}</span>
            {badgeTotal > 0 && (
              <span className="bg-[#14100C]/60 px-1 text-[9px] text-[#F6F1E7]">{badgeTotal}</span>
            )}
          </button>

          {/* Mobile Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border text-xs text-[#F6F1E7] lg:hidden"
            style={{ borderColor: 'rgba(212, 180, 131, 0.35)' }}
          >
            {mobileMenuOpen ? <CloseIcon className="h-3.5 w-3.5" /> : '≡'}
          </button>
        </div>
      </div>

      {/* Compact Mobile Slide-Down Bar */}
      {mobileMenuOpen && (
        <div
          className="border-b px-4 py-3 lg:hidden"
          style={{
            backgroundColor: '#12100E',
            borderColor: 'rgba(212, 180, 131, 0.28)',
          }}
        >
          <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
            {SUPPORTED_CURRENCIES.map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => onCurrencyChange(cur)}
                className="font-mono-num cursor-pointer border px-2 py-1 text-[10px] font-semibold"
                style={
                  currency === cur
                    ? { borderColor: '#D4B483', backgroundColor: '#D4B483', color: '#14100C' }
                    : { borderColor: 'rgba(212, 180, 131, 0.3)', color: '#E6DDD0' }
                }
              >
                {cur}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {navLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onJumpSection(item.id);
                }}
                className="cursor-pointer border px-2.5 py-2 text-left text-[10.5px] font-semibold tracking-[0.08em] text-[#F6F1E7] uppercase"
                style={{ borderColor: 'rgba(212, 180, 131, 0.24)' }}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenComparator();
              }}
              className="cursor-pointer border px-2.5 py-2 text-left text-[10.5px] font-semibold tracking-[0.08em] text-[#D4B483] uppercase"
              style={{ borderColor: 'rgba(212, 180, 131, 0.35)' }}
            >
              {isVi ? 'So Sánh 3×3' : '3-Way Compare'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
