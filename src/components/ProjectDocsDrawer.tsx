import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import overviewDoc from '../../docs/01-project-overview.md?raw';
import userGuideDoc from '../../docs/02-user-guide.md?raw';
import techArchDoc from '../../docs/03-tech-architecture.md?raw';
import skillsDoc from '../../docs/04-engineering-skills.md?raw';
import type { Lang } from '../i18n/translations';
import { CloseIcon } from './Icons';

export interface ProjectDocEntry {
  readonly id: 'overview' | 'user-guide' | 'tech-architecture' | 'engineering-skills';
  readonly index: string;
  readonly filename: string;
  readonly kanji: string;
  readonly tabLabelVi: string;
  readonly tabLabelEn: string;
  readonly subtitleVi: string;
  readonly subtitleEn: string;
  readonly content: string;
}

export const PROJECT_DOCS_CATALOG: readonly ProjectDocEntry[] = [
  {
    id: 'overview',
    index: '01',
    filename: 'docs/01-project-overview.md',
    kanji: '概',
    tabLabelVi: '01 Tổng Quan',
    tabLabelEn: '01 Overview',
    subtitleVi: 'Bài toán thực tế, 6 phân khu & Living World 3D',
    subtitleEn: 'Domain problem, 6 modules & Living World 3D',
    content: overviewDoc,
  },
  {
    id: 'user-guide',
    index: '02',
    filename: 'docs/02-user-guide.md',
    kanji: '導',
    tabLabelVi: '02 Hướng Dẫn',
    tabLabelEn: '02 User Guide',
    subtitleVi: 'Itamae Kenji Live Counter, 10 ghế POV & giữ chỗ 72h',
    subtitleEn: 'Itamae Kenji Live Counter, 10 stools POV & 72h hold',
    content: userGuideDoc,
  },
  {
    id: 'tech-architecture',
    index: '03',
    filename: 'docs/03-tech-architecture.md',
    kanji: '構',
    tabLabelVi: '03 Công Nghệ',
    tabLabelEn: '03 Tech Stack',
    subtitleVi: 'Three.js 0-PointLight, SwiftShader 60 FPS & .NET 10',
    subtitleEn: 'Three.js 0-PointLight, SwiftShader 60 FPS & .NET 10',
    content: techArchDoc,
  },
  {
    id: 'engineering-skills',
    index: '04',
    filename: 'docs/04-engineering-skills.md',
    kanji: '技',
    tabLabelVi: '04 Kỹ Năng',
    tabLabelEn: '04 Skills',
    subtitleVi: 'Ma trận năng lực Solution Architect & truy vết mã nguồn',
    subtitleEn: 'Solution Architect competency matrix & code traceability',
    content: skillsDoc,
  },
] as const;

export interface ProjectDocsDrawerProps {
  readonly lang?: Lang;
  readonly open?: boolean;
  readonly onClose?: () => void;
  readonly hideLauncher?: boolean;
  readonly initialTabIndex?: number;
}

interface HeadingAnchor {
  readonly id: string;
  readonly text: string;
  readonly level: number;
}

type MarkdownBlock =
  | { readonly type: 'heading'; readonly level: number; readonly text: string; readonly id: string }
  | { readonly type: 'paragraph'; readonly text: string }
  | { readonly type: 'blockquote'; readonly lines: readonly string[] }
  | { readonly type: 'code'; readonly language: string; readonly code: string }
  | { readonly type: 'ul'; readonly items: readonly string[] }
  | { readonly type: 'ol'; readonly items: readonly string[] }
  | { readonly type: 'table'; readonly headers: readonly string[]; readonly rows: readonly (readonly string[])[] }
  | { readonly type: 'hr' };

function slugifyHeading(text: string, ordinal: number): string {
  const base = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `doc-sec-${ordinal}-${base || 'section'}`;
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function parseMarkdownDocument(raw: string): {
  readonly blocks: readonly MarkdownBlock[];
  readonly headings: readonly HeadingAnchor[];
} {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  const headings: HeadingAnchor[] = [];
  let headingCounter = 0;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (trimmed.length === 0) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '');
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: 'code', language, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Headings (# .. ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = (headingMatch[1] ?? '#').length;
      const text = (headingMatch[2] ?? '').trim();
      headingCounter += 1;
      const id = slugifyHeading(text, headingCounter);
      blocks.push({ type: 'heading', level, text, id });
      if (level === 2) {
        const cleanJumpLabel = text.replace(/[`*_]/g, '').trim();
        headings.push({ id, text: cleanJumpLabel, level });
      }
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('>')) {
        quoteLines.push((lines[i] ?? '').trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // Pipe Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1] ?? '')) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length) {
        const rowLine = (lines[i] ?? '').trim();
        if (!rowLine || !rowLine.includes('|')) break;
        rows.push(splitTableRow(rowLine));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = (lines[i] ?? '').trim();
        if (/^[-*]\s+/.test(cur)) {
          items.push(cur.replace(/^[-*]\s+/, ''));
          i += 1;
        } else if (cur.length > 0 && /^\s{2,}/.test(lines[i] ?? '') && items.length > 0) {
          const lastIdx = items.length - 1;
          items[lastIdx] = `${items[lastIdx] ?? ''} ${cur}`;
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = (lines[i] ?? '').trim();
        if (/^\d+\.\s+/.test(cur)) {
          items.push(cur.replace(/^\d+\.\s+/, ''));
          i += 1;
        } else if (cur.length > 0 && /^\s{2,}/.test(lines[i] ?? '') && items.length > 0) {
          const lastIdx = items.length - 1;
          items[lastIdx] = `${items[lastIdx] ?? ''} ${cur}`;
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (coalesce consecutive non-block lines)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const nextRaw = lines[i] ?? '';
      const next = nextRaw.trim();
      if (
        next.length === 0 ||
        next.startsWith('#') ||
        next.startsWith('```') ||
        next.startsWith('>') ||
        /^[-*]\s+/.test(next) ||
        /^\d+\.\s+/.test(next) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(next) ||
        (next.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1] ?? ''))
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return { blocks, headings };
}

function isSafeHref(url: string): boolean {
  const clean = url.trim().toLowerCase();
  return clean.startsWith('https://') || clean.startsWith('http://') || clean.startsWith('#');
}

function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenPattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = tokenPattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${tokenIdx}`;
    tokenIdx += 1;

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="font-mono-num rounded-xs border px-1 py-0.5 text-[0.86em]"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--accent-hinoki-deep)',
          }}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold" style={{ color: 'var(--text-primary)' }}>
          {renderInlineMarkdown(token.slice(2, -2), `${key}-b`)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic" style={{ color: 'var(--text-primary)' }}>
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const label = linkMatch[1] ?? '';
        const href = linkMatch[2] ?? '';
        if (isSafeHref(href)) {
          nodes.push(
            <a
              key={key}
              href={href}
              target={href.startsWith('#') ? undefined : '_blank'}
              rel={href.startsWith('#') ? undefined : 'noopener noreferrer'}
              className="underline decoration-dotted underline-offset-4 transition-opacity hover:opacity-80"
              style={{ color: 'var(--accent-hinoki-deep)' }}
            >
              {label}
            </a>
          );
        } else {
          nodes.push(label);
        }
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export const ProjectDocsDrawer: React.FC<ProjectDocsDrawerProps> = ({
  lang = 'en',
  open,
  onClose,
  hideLauncher = false,
  initialTabIndex = 0,
}) => {
  const isControlled = typeof open === 'boolean';
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = isControlled ? open : internalOpen;

  const [activeTabIdx, setActiveTabIdx] = useState<number>(() =>
    Math.max(0, Math.min(PROJECT_DOCS_CATALOG.length - 1, initialTabIndex))
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const isVi = lang === 'vi';

  const activeDoc = PROJECT_DOCS_CATALOG[activeTabIdx] ?? PROJECT_DOCS_CATALOG[0]!;
  const parsed = useMemo(() => parseMarkdownDocument(activeDoc.content), [activeDoc.content]);
  const docKb = useMemo(
    () => (new TextEncoder().encode(activeDoc.content).length / 1024).toFixed(1),
    [activeDoc.content]
  );

  const handleClose = useCallback(() => {
    if (isControlled) {
      onClose?.();
    } else {
      setInternalOpen(false);
    }
  }, [isControlled, onClose]);

  const handleOpen = useCallback(() => {
    if (!isControlled) {
      setInternalOpen(true);
    }
  }, [isControlled]);

  // Pause background 3D WebGL (0% GPU) while reading docs, and restore cleanly on close/unmount
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('tvt:pause-bg-webgl', {
        detail: { paused: isOpen },
      })
    );
    return () => {
      if (isOpen) {
        window.dispatchEvent(
          new CustomEvent('tvt:pause-bg-webgl', {
            detail: { paused: false },
          })
        );
      }
    };
  }, [isOpen]);

  // Escape key closes drawer cleanly
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  // Scroll back to top of article when switching tabs
  useEffect(() => {
    if (bodyScrollRef.current) {
      bodyScrollRef.current.scrollTop = 0;
    }
  }, [activeTabIdx]);

  const handleCopyMarkdown = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(activeDoc.content);
      setCopiedId(activeDoc.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === activeDoc.id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  }, [activeDoc.content, activeDoc.id]);

  const handleJumpHeading = useCallback((headingId: string) => {
    const host = bodyScrollRef.current;
    if (!host) return;
    const target = host.querySelector<HTMLElement>(`#${CSS.escape(headingId)}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  return (
    <>
      {!hideLauncher && !isOpen && (
        <button
          type="button"
          data-testid="project-docs-launcher"
          onClick={handleOpen}
          aria-label={isVi ? 'Mở Tài Liệu Kỹ Thuật Dự Án' : 'Open Project Documentation'}
          className="no-print font-mono-num fixed bottom-3 left-3 z-40 inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-[10px] font-semibold tracking-[0.11em] uppercase shadow-lg transition-colors"
          style={{
            backgroundColor: 'var(--bg-glass)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: 'var(--accent-hinoki)' }}
            aria-hidden="true"
          />
          <span>{isVi ? 'Tài Liệu Dự Án' : 'Docs & Tech'}</span>
        </button>
      )}

      {isOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-5"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isVi ? 'Tài Liệu Kỹ Thuật Kuro Omakase' : 'Kuro Omakase Engineering Dossier'}
            data-testid="project-docs-drawer"
            className="flex h-[90vh] max-h-[840px] w-full max-w-[1040px] flex-col overflow-hidden border shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {/* Header Bar */}
            <div
              className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  aria-hidden="true"
                  className="hanko-stamp font-jp-serif flex h-9 w-9 shrink-0 items-center justify-center text-sm font-semibold"
                >
                  {activeDoc.kanji}
                </div>
                <div className="min-w-0">
                  <div
                    className="font-mono-num truncate text-[9.5px] font-semibold tracking-[0.16em] uppercase"
                    style={{ color: 'var(--accent-hinoki-deep)' }}
                  >
                    {isVi
                      ? 'HỒ SƠ KỸ THUẬT DỰ ÁN · KURO OMAKASE V5.0'
                      : 'ENGINEERING DOSSIER · KURO OMAKASE V5.0'}
                  </div>
                  <div
                    className="font-serif-display truncate text-lg font-semibold sm:text-xl"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {isVi ? activeDoc.subtitleVi : activeDoc.subtitleEn}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span
                  className="font-mono-num hidden border px-2 py-1 text-[9.5px] sm:inline-block"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {activeDoc.filename} · {docKb} KB
                </span>

                <button
                  type="button"
                  data-testid="project-docs-copy-btn"
                  onClick={() => {
                    void handleCopyMarkdown();
                  }}
                  className="font-mono-num cursor-pointer border px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors"
                  style={
                    copiedId === activeDoc.id
                      ? {
                          borderColor: 'var(--accent-moss)',
                          backgroundColor: 'var(--accent-moss-soft)',
                          color: 'var(--accent-moss)',
                        }
                      : {
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--text-primary)',
                        }
                  }
                >
                  {copiedId === activeDoc.id
                    ? isVi
                      ? 'Đã Sao Chép'
                      : 'Copied MD'
                    : isVi
                      ? 'Sao Chép MD'
                      : 'Copy MD'}
                </button>

                <button
                  type="button"
                  data-testid="project-docs-close-btn"
                  onClick={handleClose}
                  aria-label={isVi ? 'Đóng tài liệu (Esc)' : 'Close documentation (Esc)'}
                  className="font-mono-num inline-flex h-7 cursor-pointer items-center gap-1 border px-2 text-[10px] font-semibold uppercase transition-colors"
                  style={{
                    borderColor: 'var(--accent-vermilion)',
                    backgroundColor: 'var(--accent-vermilion)',
                    color: 'var(--text-on-vermilion)',
                  }}
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">ESC</span>
                </button>
              </div>
            </div>

            {/* 4 Standalone Document Tabs */}
            <div
              role="tablist"
              aria-label={isVi ? '4 tài liệu dự án độc lập' : 'Four standalone project documents'}
              className="grid shrink-0 grid-cols-2 gap-1.5 border-b px-4 py-2.5 sm:grid-cols-4 sm:px-6"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              {PROJECT_DOCS_CATALOG.map((doc, idx) => {
                const selected = idx === activeTabIdx;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    data-testid={`project-docs-tab-${idx}`}
                    onClick={() => setActiveTabIdx(idx)}
                    className="font-mono-num flex cursor-pointer items-center justify-between gap-2 border px-2.5 py-2 text-left text-[10.5px] font-semibold tracking-[0.06em] uppercase transition-colors"
                    style={
                      selected
                        ? {
                            borderColor: 'var(--accent-vermilion)',
                            backgroundColor: 'var(--accent-vermilion)',
                            color: 'var(--text-on-vermilion)',
                          }
                        : {
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    <span className="truncate">{isVi ? doc.tabLabelVi : doc.tabLabelEn}</span>
                    <span
                      className="font-jp-serif shrink-0 text-xs"
                      style={{ opacity: selected ? 1 : 0.7 }}
                    >
                      {doc.kanji}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quick Section Jump Bar */}
            {parsed.headings.length > 0 && (
              <div
                className="flex shrink-0 flex-wrap items-center gap-1.5 border-b px-4 py-2 sm:px-6"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <span
                  className="font-mono-num mr-1 text-[9px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {isVi ? 'MỤC LỤC:' : 'JUMP TO:'}
                </span>
                {parsed.headings.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => handleJumpHeading(h.id)}
                    className="font-mono-num max-w-[220px] cursor-pointer truncate border px-2 py-0.5 text-[9.5px] transition-colors"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      backgroundColor: 'var(--bg-card)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {h.text}
                  </button>
                ))}
              </div>
            )}

            {/* Pure React JSX Markdown Article Viewport */}
            <div
              ref={bodyScrollRef}
              className="scroll-contain flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-6"
            >
              <article className="mx-auto max-w-[880px] space-y-4 text-[13.5px] leading-relaxed sm:text-[14.5px]">
                {parsed.blocks.map((block, bIdx) => {
                  const key = `${activeDoc.id}-b-${bIdx}`;
                  switch (block.type) {
                    case 'heading': {
                      if (block.level === 1) {
                        return (
                          <h1
                            key={key}
                            id={block.id}
                            className="font-serif-display border-b pb-2.5 text-2xl font-semibold tracking-tight sm:text-3xl"
                            style={{
                              borderColor: 'var(--border-hairline)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {renderInlineMarkdown(block.text, key)}
                          </h1>
                        );
                      }
                      if (block.level === 2) {
                        return (
                          <h2
                            key={key}
                            id={block.id}
                            className="font-serif-display mt-6 border-b pb-1.5 text-xl font-semibold sm:text-2xl"
                            style={{
                              borderColor: 'var(--border-hairline)',
                              color: 'var(--accent-hinoki-deep)',
                            }}
                          >
                            {renderInlineMarkdown(block.text, key)}
                          </h2>
                        );
                      }
                      if (block.level === 3) {
                        return (
                          <h3
                            key={key}
                            id={block.id}
                            className="mt-4 text-base font-semibold tracking-tight"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {renderInlineMarkdown(block.text, key)}
                          </h3>
                        );
                      }
                      return (
                        <h4
                          key={key}
                          id={block.id}
                          className="font-mono-num mt-3 text-xs font-semibold tracking-[0.1em] uppercase"
                          style={{ color: 'var(--accent-hinoki-deep)' }}
                        >
                          {renderInlineMarkdown(block.text, key)}
                        </h4>
                      );
                    }
                    case 'paragraph':
                      return (
                        <p key={key} style={{ color: 'var(--text-secondary)' }}>
                          {renderInlineMarkdown(block.text, key)}
                        </p>
                      );
                    case 'blockquote':
                      return (
                        <blockquote
                          key={key}
                          className="space-y-1 border-l-2 px-4 py-2.5 text-[13px]"
                          style={{
                            borderColor: 'var(--accent-vermilion)',
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {block.lines.map((qLine, qIdx) => (
                            <p key={`${key}-q-${qIdx}`}>
                              {renderInlineMarkdown(qLine, `${key}-q-${qIdx}`)}
                            </p>
                          ))}
                        </blockquote>
                      );
                    case 'code':
                      return (
                        <div
                          key={key}
                          className="overflow-hidden border"
                          style={{
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-subtle)',
                          }}
                        >
                          {block.language && (
                            <div
                              className="font-mono-num border-b px-3 py-1 text-[9.5px] font-semibold tracking-[0.14em] uppercase"
                              style={{
                                borderColor: 'var(--border-hairline)',
                                backgroundColor: 'var(--bg-elevated)',
                                color: 'var(--text-muted)',
                              }}
                            >
                              {block.language}
                            </div>
                          )}
                          <pre
                            className="font-mono-num m-0 overflow-x-auto p-3.5 text-[11.5px] leading-5"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            <code>{block.code}</code>
                          </pre>
                        </div>
                      );
                    case 'ul':
                      return (
                        <ul
                          key={key}
                          className="list-disc space-y-1.5 pl-5"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {block.items.map((item, itemIdx) => (
                            <li key={`${key}-li-${itemIdx}`}>
                              {renderInlineMarkdown(item, `${key}-li-${itemIdx}`)}
                            </li>
                          ))}
                        </ul>
                      );
                    case 'ol':
                      return (
                        <ol
                          key={key}
                          className="list-decimal space-y-1.5 pl-5"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {block.items.map((item, itemIdx) => (
                            <li key={`${key}-oli-${itemIdx}`}>
                              {renderInlineMarkdown(item, `${key}-oli-${itemIdx}`)}
                            </li>
                          ))}
                        </ol>
                      );
                    case 'table':
                      return (
                        <div
                          key={key}
                          className="overflow-x-auto border"
                          style={{ borderColor: 'var(--border-hairline)' }}
                        >
                          <table className="w-full border-collapse text-left text-[12.5px]">
                            <thead>
                              <tr
                                style={{
                                  backgroundColor: 'var(--bg-elevated)',
                                  borderBottom: '1px solid var(--border-strong)',
                                }}
                              >
                                {block.headers.map((header, hIdx) => (
                                  <th
                                    key={`${key}-th-${hIdx}`}
                                    className="font-mono-num px-3 py-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase"
                                    style={{ color: 'var(--accent-hinoki-deep)' }}
                                  >
                                    {renderInlineMarkdown(header, `${key}-th-${hIdx}`)}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {block.rows.map((row, rIdx) => (
                                <tr
                                  key={`${key}-tr-${rIdx}`}
                                  style={{
                                    backgroundColor:
                                      rIdx % 2 === 0 ? 'var(--bg-card)' : 'var(--bg-canvas)',
                                    borderBottom: '1px solid var(--border-hairline)',
                                  }}
                                >
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={`${key}-td-${rIdx}-${cIdx}`}
                                      className="px-3 py-2 align-top"
                                      style={{ color: 'var(--text-secondary)' }}
                                    >
                                      {renderInlineMarkdown(cell, `${key}-td-${rIdx}-${cIdx}`)}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    case 'hr':
                      return (
                        <hr
                          key={key}
                          className="my-5 border-0 border-t"
                          style={{ borderColor: 'var(--border-hairline)' }}
                        />
                      );
                  }
                })}
              </article>
            </div>

            {/* Footer Status Strip */}
            <div
              className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-4 py-2 sm:px-6"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <span
                className="font-mono-num text-[9.5px] tracking-[0.1em] uppercase"
                style={{ color: 'var(--accent-moss)' }}
              >
                {isVi
                  ? 'WEBGL NỀN ĐÃ TẠM DỪNG (0% GPU) · PURE REACT JSX · ZERO-XSS'
                  : 'BACKGROUND WEBGL PAUSED (0% GPU) · PURE REACT JSX · ZERO-XSS'}
              </span>
              <span
                className="font-mono-num text-[9.5px]"
                style={{ color: 'var(--text-muted)' }}
              >
                {activeDoc.index}/04 · {activeDoc.filename}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProjectDocsDrawer;
