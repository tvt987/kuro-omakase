import React from 'react';
import {
  DIETARY_FILTER_META,
  PAIRING_OPTIONS,
  TASTING_COURSES,
  type CourseId,
  type DietaryEvaluationResult,
  type DietaryTag,
  type PairingId,
} from '../engines/menu';
import { formatMoney, type CurrencyCode } from '../engines/pricing';
import type { Lang, Translations } from '../i18n/translations';
import { AlertIcon, CheckIcon, ShieldLeafIcon, WineSakeIcon } from './Icons';

interface MenuSectionProps {
  t: Translations;
  lang: Lang;
  currency: CurrencyCode;
  selectedCourseId: CourseId;
  onSelectCourse: (courseId: CourseId) => void;
  selectedPairingId: PairingId;
  onSelectPairing: (pairingId: PairingId) => void;
  dietaryFilters: DietaryTag[];
  onToggleDietary: (tag: DietaryTag) => void;
  onClearDietary: () => void;
  dietaryEvaluation: DietaryEvaluationResult;
}

export const MenuSection: React.FC<MenuSectionProps> = ({
  t,
  lang,
  currency,
  selectedCourseId,
  onSelectCourse,
  selectedPairingId,
  onSelectPairing,
  dietaryFilters,
  onToggleDietary,
  onClearDietary,
  dietaryEvaluation,
}) => {
  const activeCourse =
    TASTING_COURSES.find((c) => c.id === selectedCourseId) ?? TASTING_COURSES[1]!;

  return (
    <section
      id="menus"
      className="no-print tatami-rule py-16 sm:py-22"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Chapter Heading */}
        <div className="mb-10 flex items-start gap-4">
          <div
            aria-hidden="true"
            className="hanko-stamp font-jp-serif mt-1 hidden h-10 w-10 shrink-0 items-center justify-center text-base font-semibold sm:flex"
          >
            弐
          </div>
          <div className="max-w-3xl space-y-2">
            <div
              className="font-mono-num text-[10px] font-semibold tracking-[0.22em] uppercase"
              style={{ color: 'var(--accent-hinoki-deep)' }}
            >
              {t.menus.eyebrow}
            </div>
            <h2
              className="font-serif-display text-3xl font-medium tracking-tight sm:text-4xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.menus.title}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {t.menus.subtitle}
            </p>
          </div>
        </div>

        {/* 3 Seasonal Tasting Course Gallery Folios */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TASTING_COURSES.map((course) => {
            const active = course.id === selectedCourseId;
            return (
              <div
                key={course.id}
                className="flex flex-col border transition-all"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: active ? 'var(--accent-hinoki)' : 'var(--border-hairline)',
                  boxShadow: active
                    ? '0 0 0 1px var(--accent-hinoki), var(--shadow-elevated)'
                    : 'var(--shadow-paper)',
                }}
              >
                {/* Clean Folio Plate Header Strip */}
                <div
                  className="flex items-center justify-between gap-2 border-b px-4 py-3"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="font-jp-serif flex h-8 w-8 items-center justify-center border text-base font-semibold"
                      style={
                        active
                          ? {
                              borderColor: 'var(--accent-vermilion)',
                              backgroundColor: 'var(--accent-vermilion-soft)',
                              color: 'var(--accent-vermilion)',
                            }
                          : {
                              borderColor: 'var(--border-strong)',
                              backgroundColor: 'var(--bg-canvas)',
                              color: 'var(--accent-hinoki-deep)',
                            }
                      }
                    >
                      {course.kanji}
                    </span>
                    <span
                      className="font-mono-num text-[11px] font-semibold tracking-[0.12em] uppercase"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {course.courseCount} {t.menus.coursesWord}
                    </span>
                  </div>

                  {course.featured ? (
                    <span
                      className="hanko-stamp px-2 py-0.5 text-[9px] font-semibold tracking-[0.14em] uppercase"
                    >
                      {t.menus.recommended}
                    </span>
                  ) : (
                    <span
                      className="font-mono-num text-[10px] tracking-[0.12em] uppercase"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      SHUN
                    </span>
                  )}
                </div>

                {/* Matted Photograph (Clean gallery print, zero muddying scrim) */}
                <div className="p-3 pb-0">
                  <div
                    className="aspect-[16/10] w-full overflow-hidden border"
                    style={{ borderColor: 'var(--border-ink)' }}
                  >
                    <img
                      src={course.image}
                      alt={lang === 'vi' ? course.nameVi : course.nameEn}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>

                {/* Course Editorial Copy & Pricing */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3
                        className="font-serif-display text-2xl font-semibold leading-snug"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {lang === 'vi' ? course.nameVi : course.nameEn}
                      </h3>
                    </div>

                    <div
                      className="mt-2 flex items-baseline gap-1.5 border-b pb-3"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <span
                        className="font-mono-num text-lg font-bold"
                        style={{ color: 'var(--accent-vermilion)' }}
                      >
                        {formatMoney(course.priceVnd, currency)}
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {t.menus.perGuest}
                      </span>
                    </div>

                    <p
                      className="mt-3 text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {lang === 'vi' ? course.subtitleVi : course.subtitleEn}
                    </p>
                    <p
                      className="mt-3 text-[11px] leading-relaxed italic"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {lang === 'vi' ? course.seasonNoteVi : course.seasonNoteEn}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectCourse(course.id)}
                    aria-pressed={active}
                    className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 border px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors"
                    style={
                      active
                        ? {
                            borderColor: 'var(--accent-sumi)',
                            backgroundColor: 'var(--accent-sumi)',
                            color: 'var(--text-on-sumi)',
                          }
                        : {
                            borderColor: 'var(--border-strong)',
                            backgroundColor: 'var(--bg-canvas)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    {active && <CheckIcon className="h-3.5 w-3.5" />}
                    <span>{active ? t.menus.selectedCourse : t.menus.selectCourse}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive Allergen & Kaiseki Oshinagaki Progression Folio */}
        <div className="washi-card mt-10 p-5 sm:p-8">
          <div
            className="flex flex-col justify-between gap-4 border-b pb-5 md:flex-row md:items-center"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2">
                <span style={{ color: 'var(--accent-hinoki-deep)' }}>
                  <ShieldLeafIcon className="h-4 w-4" />
                </span>
                <h3
                  className="font-serif-display text-2xl font-medium sm:text-3xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.menus.dietaryTitle}
                </h3>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t.menus.dietarySubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-mono-num border px-3 py-1.5 text-[11px] font-medium"
                style={{
                  borderColor: 'var(--accent-moss)',
                  backgroundColor: 'var(--accent-moss-soft)',
                  color: 'var(--accent-moss)',
                }}
              >
                {t.menus.accommodatedSummary(
                  dietaryEvaluation.safeCount,
                  dietaryEvaluation.substitutedCount,
                  dietaryEvaluation.totalCount
                )}
              </span>
              {dietaryFilters.length > 0 && (
                <button
                  type="button"
                  onClick={onClearDietary}
                  className="cursor-pointer border px-3 py-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {t.menus.dietaryReset}
                </button>
              )}
            </div>
          </div>

          {/* 4 Allergen Protocol Toggles */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DIETARY_FILTER_META.map((item) => {
              const active = dietaryFilters.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleDietary(item.id)}
                  aria-pressed={active}
                  className="flex cursor-pointer flex-col items-start border p-4 text-left transition-colors"
                  style={
                    active
                      ? {
                          borderColor: 'var(--accent-vermilion)',
                          backgroundColor: 'var(--accent-vermilion-soft)',
                        }
                      : {
                          borderColor: 'var(--border-hairline)',
                          backgroundColor: 'var(--bg-canvas)',
                        }
                  }
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className="text-xs font-semibold tracking-[0.04em]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {lang === 'vi' ? item.labelVi : item.labelEn}
                    </span>
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center border"
                      style={
                        active
                          ? {
                              borderColor: 'var(--accent-vermilion)',
                              backgroundColor: 'var(--accent-vermilion)',
                              color: 'var(--text-on-vermilion)',
                            }
                          : {
                              borderColor: 'var(--border-strong)',
                              color: 'transparent',
                            }
                      }
                    >
                      <CheckIcon className="h-3 w-3" />
                    </span>
                  </div>
                  <span
                    className="mt-1.5 text-[11px] leading-snug"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {lang === 'vi' ? item.detailVi : item.detailEn}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Alcohol-Free Beverage Conflict Banner */}
          {dietaryEvaluation.pairingAlcoholConflict && (
            <div
              className="mt-5 flex flex-col items-start justify-between gap-3 border p-4 sm:flex-row sm:items-center"
              style={{
                borderColor: 'var(--accent-vermilion)',
                backgroundColor: 'var(--accent-vermilion-soft)',
              }}
            >
              <div className="flex items-start gap-2.5">
                <span style={{ color: 'var(--accent-vermilion)' }}>
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                </span>
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {t.menus.alcoholConflictTitle}
                  </div>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {t.menus.alcoholConflictBody}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectPairing('artisan-tea')}
                className="shrink-0 cursor-pointer border px-4 py-2 text-[11px] font-semibold tracking-[0.08em] uppercase"
                style={{
                  borderColor: 'var(--accent-sumi)',
                  backgroundColor: 'var(--accent-sumi)',
                  color: 'var(--text-on-sumi)',
                }}
              >
                {t.menus.switchToTeaBtn}
              </button>
            </div>
          )}

          {/* Course-by-Course Oshinagaki Progression Ledger */}
          <div className="mt-8">
            <div
              className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <div className="flex items-center gap-3">
                <span
                  className="font-jp-serif text-sm"
                  style={{ color: 'var(--accent-vermilion)' }}
                  aria-hidden="true"
                >
                  お品書き
                </span>
                <h4
                  className="font-mono-num text-[11px] font-semibold tracking-[0.16em] uppercase"
                  style={{ color: 'var(--accent-hinoki-deep)' }}
                >
                  {t.menus.progressionTitle} ·{' '}
                  {lang === 'vi' ? activeCourse.nameVi : activeCourse.nameEn}
                </h4>
              </div>
              <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                {dietaryEvaluation.totalCount} {t.menus.coursesWord}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
              {dietaryEvaluation.dishes.map((entry) => {
                const isSub = entry.status === 'substituted' && entry.activeSubstitution !== null;
                return (
                  <div
                    key={entry.dish.id}
                    className="border-b py-4 transition-colors"
                    style={
                      isSub
                        ? {
                            borderColor: 'var(--border-hairline)',
                            borderLeft: '2.5px solid var(--accent-vermilion)',
                            backgroundColor: 'var(--accent-vermilion-soft)',
                            paddingLeft: '0.875rem',
                            paddingRight: '0.75rem',
                          }
                        : {
                            borderColor: 'var(--border-hairline)',
                          }
                    }
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono-num text-[11px] font-semibold"
                          style={{ color: 'var(--accent-hinoki-deep)' }}
                        >
                          {String(entry.dish.order).padStart(2, '0')}
                        </span>
                        <span
                          className="h-3 w-px"
                          style={{ backgroundColor: 'var(--border-hairline)' }}
                          aria-hidden="true"
                        />
                        <span
                          className="text-[10px] font-semibold tracking-[0.14em] uppercase"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {entry.dish.category}
                        </span>
                        <span
                          className="font-jp-serif text-xs"
                          style={{ color: 'var(--accent-hinoki-deep)' }}
                        >
                          {entry.dish.nameJp}
                        </span>
                      </div>

                      {isSub ? (
                        <span
                          className="px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] uppercase"
                          style={{
                            backgroundColor: 'var(--accent-vermilion)',
                            color: 'var(--text-on-vermilion)',
                          }}
                        >
                          {t.menus.chefSubBadge}
                        </span>
                      ) : dietaryFilters.length > 0 ? (
                        <span
                          className="border px-2 py-0.5 text-[10px] font-medium"
                          style={{
                            borderColor: 'var(--accent-moss)',
                            backgroundColor: 'var(--accent-moss-soft)',
                            color: 'var(--accent-moss)',
                          }}
                        >
                          {t.menus.originalSafe}
                        </span>
                      ) : (
                        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {entry.dish.origin}
                        </span>
                      )}
                    </div>

                    {isSub && entry.activeSubstitution ? (
                      <div className="mt-2 space-y-1">
                        <div
                          className="font-serif-display text-lg font-semibold leading-snug"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {lang === 'vi'
                            ? entry.activeSubstitution.nameVi
                            : entry.activeSubstitution.nameEn}
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          {lang === 'vi'
                            ? entry.activeSubstitution.noteVi
                            : entry.activeSubstitution.noteEn}
                        </p>
                        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          <span>{t.menus.replacesLabel} </span>
                          <span className="line-through">
                            {lang === 'vi' ? entry.dish.nameVi : entry.dish.nameEn}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 space-y-1">
                        <div
                          className="font-serif-display text-lg font-semibold leading-snug"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {lang === 'vi' ? entry.dish.nameVi : entry.dish.nameEn}
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          {lang === 'vi' ? entry.dish.descriptionVi : entry.dish.descriptionEn}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sommelier Pairing Cellar Matrix */}
        <div className="mt-14">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <div
                className="inline-flex items-center gap-2.5 font-serif-display text-2xl font-medium sm:text-3xl"
                style={{ color: 'var(--text-primary)' }}
              >
                <span style={{ color: 'var(--accent-hinoki-deep)' }}>
                  <WineSakeIcon className="h-5 w-5" />
                </span>
                <h3>{t.menus.pairingTitle}</h3>
              </div>
              <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                {t.menus.pairingSubtitle}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PAIRING_OPTIONS.map((option) => {
              const active = option.id === selectedPairingId;
              const highlights = lang === 'vi' ? option.highlightsVi : option.highlightsEn;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onSelectPairing(option.id)}
                  aria-pressed={active}
                  className="flex cursor-pointer flex-col justify-between border p-5 text-left transition-all"
                  style={
                    active
                      ? {
                          borderColor: 'var(--accent-hinoki)',
                          backgroundColor: 'var(--accent-hinoki-soft)',
                          boxShadow: '0 0 0 1px var(--accent-hinoki)',
                        }
                      : {
                          borderColor: 'var(--border-hairline)',
                          backgroundColor: 'var(--bg-card)',
                        }
                  }
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-jp-serif flex h-9 min-w-9 items-center justify-center border px-1.5 text-sm font-semibold"
                        style={
                          active
                            ? {
                                borderColor: 'var(--accent-vermilion)',
                                backgroundColor: 'var(--accent-vermilion-soft)',
                                color: 'var(--accent-vermilion)',
                              }
                            : {
                                borderColor: 'var(--border-strong)',
                                backgroundColor: 'var(--bg-canvas)',
                                color: 'var(--accent-hinoki-deep)',
                              }
                        }
                      >
                        {option.kanji}
                      </span>
                      <span
                        className="border px-2 py-0.5 text-[10px] font-semibold"
                        style={
                          option.containsAlcohol
                            ? {
                                borderColor: 'var(--border-hairline)',
                                backgroundColor: 'var(--bg-canvas)',
                                color: 'var(--text-secondary)',
                              }
                            : {
                                borderColor: 'var(--accent-moss)',
                                backgroundColor: 'var(--accent-moss-soft)',
                                color: 'var(--accent-moss)',
                              }
                        }
                      >
                        {option.containsAlcohol ? t.menus.alcoholTag : t.menus.zeroAlcoholTag}
                      </span>
                    </div>

                    <h4
                      className="mt-4 font-serif-display text-xl font-semibold leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {lang === 'vi' ? option.nameVi : option.nameEn}
                    </h4>

                    <div
                      className="font-mono-num mt-1 text-[11px] font-medium"
                      style={{ color: 'var(--accent-hinoki-deep)' }}
                    >
                      {lang === 'vi' ? option.poursLabelVi : option.poursLabelEn}
                    </div>

                    <ul className="mt-3.5 space-y-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {highlights.map((line) => (
                        <li key={line} className="flex items-start gap-2">
                          <span
                            className="mt-1.5 h-1 w-1 shrink-0"
                            style={{ backgroundColor: 'var(--accent-hinoki)' }}
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className="mt-5 flex items-center justify-between border-t pt-3.5"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <span
                      className="font-mono-num text-xs font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {option.priceVnd === 0
                        ? t.menus.complimentary
                        : `${formatMoney(option.priceVnd, currency)} ${t.menus.perGuest}`}
                    </span>
                    <span
                      className="flex h-5 w-5 items-center justify-center border"
                      style={
                        active
                          ? {
                              borderColor: 'var(--accent-sumi)',
                              backgroundColor: 'var(--accent-sumi)',
                              color: 'var(--text-on-sumi)',
                            }
                          : {
                              borderColor: 'var(--border-strong)',
                              color: 'transparent',
                            }
                      }
                    >
                      <CheckIcon className="h-3 w-3" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
