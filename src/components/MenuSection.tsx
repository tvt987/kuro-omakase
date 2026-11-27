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
      className="no-print border-b py-14 sm:py-16"
      style={{ borderColor: 'var(--border-hairline)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="mb-8 max-w-3xl space-y-2">
          <div
            className="font-mono-num text-[11px] font-semibold tracking-[0.2em] uppercase"
            style={{ color: 'var(--accent-gold)' }}
          >
            {t.menus.eyebrow}
          </div>
          <h2
            className="font-serif-display text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            {t.menus.title}
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {t.menus.subtitle}
          </p>
        </div>

        {/* 3 Seasonal Tasting Course Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {TASTING_COURSES.map((course) => {
            const active = course.id === selectedCourseId;
            return (
              <div
                key={course.id}
                className="flex flex-col overflow-hidden rounded-2xl border transition-all"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: active ? 'var(--accent-gold)' : 'var(--border-hairline)',
                  boxShadow: active ? '0 0 0 1px var(--accent-gold), var(--shadow-elevated)' : 'none',
                }}
              >
                {/* Photo Header */}
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={course.image}
                    alt={lang === 'vi' ? course.nameVi : course.nameEn}
                    className="h-full w-full object-cover"
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(11,10,9,0.88) 0%, rgba(11,10,9,0.22) 55%, rgba(11,10,9,0.08) 100%)',
                    }}
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span
                      className="font-serif-display flex h-9 w-9 items-center justify-center rounded-lg border text-lg font-semibold backdrop-blur-md"
                      style={{
                        backgroundColor: 'rgba(11,10,9,0.72)',
                        borderColor: 'rgba(200,162,101,0.55)',
                        color: '#e0bf87',
                      }}
                    >
                      {course.kanji}
                    </span>
                    {course.featured && (
                      <span
                        className="rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase"
                        style={{
                          backgroundColor: 'var(--accent-vermilion)',
                          color: '#ffffff',
                        }}
                      >
                        {t.menus.recommended}
                      </span>
                    )}
                  </div>
                  <div className="absolute right-3 bottom-3 left-3 flex items-end justify-between gap-2">
                    <span
                      className="font-mono-num rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'rgba(11,10,9,0.78)',
                        color: '#f4efe6',
                      }}
                    >
                      {course.courseCount} {t.menus.coursesWord}
                    </span>
                    <div className="text-right">
                      <span
                        className="font-mono-num text-lg font-bold"
                        style={{ color: '#f4efe6' }}
                      >
                        {formatMoney(course.priceVnd, currency)}
                      </span>
                      <span className="ml-1 text-[11px]" style={{ color: '#d8b888' }}>
                        {t.menus.perGuest}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Course Content */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3
                      className="font-serif-display text-2xl font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {lang === 'vi' ? course.nameVi : course.nameEn}
                    </h3>
                    <p
                      className="mt-1.5 text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {lang === 'vi' ? course.subtitleVi : course.subtitleEn}
                    </p>
                    <p
                      className="mt-3 border-t pt-3 text-[11px]"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {lang === 'vi' ? course.seasonNoteVi : course.seasonNoteEn}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectCourse(course.id)}
                    aria-pressed={active}
                    className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold tracking-[0.08em] uppercase transition-colors"
                    style={
                      active
                        ? {
                            borderColor: 'var(--accent-gold)',
                            backgroundColor: 'var(--accent-gold)',
                            color: 'var(--text-on-accent)',
                          }
                        : {
                            borderColor: 'var(--border-strong)',
                            backgroundColor: 'var(--bg-elevated)',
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

        {/* Interactive Allergen & Dietary Accommodation Panel */}
        <div className="kuro-surface mt-8 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2">
                <ShieldLeafIcon className="h-4 w-4" />
                <h3
                  className="font-serif-display text-2xl font-semibold"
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
                className="font-mono-num rounded-full border px-3 py-1 text-[11px] font-medium"
                style={{
                  borderColor: 'var(--accent-jade)',
                  backgroundColor: 'var(--accent-jade-soft)',
                  color: 'var(--accent-jade)',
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
                  className="cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-card)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {t.menus.dietaryReset}
                </button>
              )}
            </div>
          </div>

          {/* 4 Allergen Toggle Buttons */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {DIETARY_FILTER_META.map((item) => {
              const active = dietaryFilters.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleDietary(item.id)}
                  aria-pressed={active}
                  className="flex cursor-pointer flex-col items-start rounded-xl border p-3.5 text-left transition-colors"
                  style={
                    active
                      ? {
                          borderColor: 'var(--accent-gold)',
                          backgroundColor: 'var(--accent-gold-soft)',
                        }
                      : {
                          borderColor: 'var(--border-hairline)',
                          backgroundColor: 'var(--bg-card)',
                        }
                  }
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className="text-xs font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {lang === 'vi' ? item.labelVi : item.labelEn}
                    </span>
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full border"
                      style={
                        active
                          ? {
                              borderColor: 'var(--accent-gold)',
                              backgroundColor: 'var(--accent-gold)',
                              color: 'var(--text-on-accent)',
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
              className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
              style={{
                borderColor: 'var(--accent-vermilion)',
                backgroundColor: 'var(--accent-vermilion-soft)',
              }}
            >
              <div className="flex items-start gap-2.5">
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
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
                className="shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--accent-gold)',
                  color: 'var(--text-on-accent)',
                }}
              >
                {t.menus.switchToTeaBtn}
              </button>
            </div>
          )}

          {/* Course-by-Course Progression List */}
          <div className="mt-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4
                className="font-mono-num text-xs font-semibold tracking-[0.14em] uppercase"
                style={{ color: 'var(--accent-gold)' }}
              >
                {t.menus.progressionTitle} · {lang === 'vi' ? activeCourse.nameVi : activeCourse.nameEn}
              </h4>
              <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                {dietaryEvaluation.totalCount} {t.menus.coursesWord}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {dietaryEvaluation.dishes.map((entry) => {
                const isSub = entry.status === 'substituted' && entry.activeSubstitution !== null;
                return (
                  <div
                    key={entry.dish.id}
                    className="rounded-xl border p-3.5 transition-colors"
                    style={
                      isSub
                        ? {
                            borderColor: 'var(--accent-gold)',
                            backgroundColor: 'var(--accent-gold-soft)',
                          }
                        : {
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-card)',
                          }
                    }
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono-num inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--accent-gold-bright)',
                          }}
                        >
                          {String(entry.dish.order).padStart(2, '0')}
                        </span>
                        <span
                          className="text-[10px] font-semibold tracking-[0.12em] uppercase"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {entry.dish.category}
                        </span>
                        <span
                          className="font-serif-display text-xs"
                          style={{ color: 'var(--accent-hinoki)' }}
                        >
                          {entry.dish.nameJp}
                        </span>
                      </div>
                      {isSub ? (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: 'var(--accent-gold)',
                            color: 'var(--text-on-accent)',
                          }}
                        >
                          {t.menus.chefSubBadge}
                        </span>
                      ) : dietaryFilters.length > 0 ? (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                          style={{
                            backgroundColor: 'var(--accent-jade-soft)',
                            color: 'var(--accent-jade)',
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
                          className="text-sm font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {lang === 'vi'
                            ? entry.activeSubstitution.nameVi
                            : entry.activeSubstitution.nameEn}
                        </div>
                        <p className="text-xs leading-snug" style={{ color: 'var(--text-secondary)' }}>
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
                          className="text-sm font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {lang === 'vi' ? entry.dish.nameVi : entry.dish.nameEn}
                        </div>
                        <p className="text-xs leading-snug" style={{ color: 'var(--text-secondary)' }}>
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

        {/* Sommelier Pairing Matrix */}
        <div className="mt-10">
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <div
                className="inline-flex items-center gap-2 font-serif-display text-2xl font-semibold sm:text-3xl"
                style={{ color: 'var(--text-primary)' }}
              >
                <WineSakeIcon className="h-5 w-5" />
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
                  className="flex cursor-pointer flex-col justify-between rounded-2xl border p-5 text-left transition-all"
                  style={
                    active
                      ? {
                          borderColor: 'var(--accent-gold)',
                          backgroundColor: 'var(--accent-gold-soft)',
                          boxShadow: '0 0 0 1px var(--accent-gold)',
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
                        className="font-serif-display flex h-9 w-9 items-center justify-center rounded-lg border text-sm font-semibold"
                        style={{
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--bg-elevated)',
                          color: 'var(--accent-gold-bright)',
                        }}
                      >
                        {option.kanji}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                        style={
                          option.containsAlcohol
                            ? {
                                backgroundColor: 'var(--bg-elevated)',
                                color: 'var(--text-secondary)',
                              }
                            : {
                                backgroundColor: 'var(--accent-jade-soft)',
                                color: 'var(--accent-jade)',
                              }
                        }
                      >
                        {option.containsAlcohol ? t.menus.alcoholTag : t.menus.zeroAlcoholTag}
                      </span>
                    </div>

                    <h4
                      className="mt-3 font-serif-display text-xl font-semibold leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {lang === 'vi' ? option.nameVi : option.nameEn}
                    </h4>

                    <div
                      className="mt-1 text-[11px] font-medium"
                      style={{ color: 'var(--accent-gold-bright)' }}
                    >
                      {lang === 'vi' ? option.poursLabelVi : option.poursLabelEn}
                    </div>

                    <ul className="mt-3 space-y-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {highlights.map((line) => (
                        <li key={line} className="flex items-start gap-1.5">
                          <span
                            className="mt-1.5 h-1 w-1 shrink-0 rounded-full"
                            style={{ backgroundColor: 'var(--accent-gold)' }}
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className="mt-5 flex items-center justify-between border-t pt-3"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <span
                      className="font-mono-num text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {option.priceVnd === 0
                        ? t.menus.complimentary
                        : `${formatMoney(option.priceVnd, currency)} ${t.menus.perGuest}`}
                    </span>
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full border"
                      style={
                        active
                          ? {
                              borderColor: 'var(--accent-gold)',
                              backgroundColor: 'var(--accent-gold)',
                              color: 'var(--text-on-accent)',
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
