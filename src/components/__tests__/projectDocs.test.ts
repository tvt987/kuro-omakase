import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PROJECT_DOCS_CATALOG } from '../ProjectDocsDrawer';

const FORBIDDEN_EMOJI_OR_DINGBAT = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const FORBIDDEN_RAW_HTML = /<\s*(script|iframe|object|embed|style|img|svg)\b|on(?:error|load|click)\s*=|javascript:/i;

const EXPECTED_DOC_FILES = [
  'docs/01-project-overview.md',
  'docs/02-user-guide.md',
  'docs/03-tech-architecture.md',
  'docs/04-engineering-skills.md',
] as const;

describe('Kuro Omakase 4-File Documentation Dossier & Embedded Docs Reader', () => {
  it('loads all 4 standalone markdown files via Vite ?raw non-empty with structured headings', () => {
    expect(PROJECT_DOCS_CATALOG).toHaveLength(4);
    expect(PROJECT_DOCS_CATALOG.map((d) => d.filename)).toEqual([...EXPECTED_DOC_FILES]);

    for (const doc of PROJECT_DOCS_CATALOG) {
      const byteSize = Buffer.byteLength(doc.content, 'utf8');
      expect(byteSize).toBeGreaterThan(3000);
      expect(doc.content).toMatch(/^#\s+/m);
      expect((doc.content.match(/^##\s+/gm) ?? []).length).toBeGreaterThanOrEqual(4);
    }
  });

  it('contains 100% factual kuro-omakase domain, Living World, 60 FPS & .NET 10 content', () => {
    const [overview, userGuide, techArch, skills] = PROJECT_DOCS_CATALOG;
    expect(overview).toBeDefined();
    expect(userGuide).toBeDefined();
    expect(techArch).toBeDefined();
    expect(skills).toBeDefined();

    // 01 Project Overview
    expect(overview!.content).toContain('Itamae Kenji');
    expect(overview!.content).toContain('Lady Aoi');
    expect(overview!.content).toContain('Mr. Haruto');
    expect(overview!.content).toContain('Anti-Orphan');
    expect(overview!.content).toContain('.NET 10');

    // 02 User Guide (Living World 4 phases, 10 Hinoki stools POV & 72h 409 hold)
    expect(userGuide!.content).toContain('Welcome Tea');
    expect(userGuide!.content).toContain('Otoro Slice');
    expect(userGuide!.content).toContain('Binchotan Aburi');
    expect(userGuide!.content).toContain('Sake Toast');
    expect(userGuide!.content).toContain('Seat POV');
    expect(userGuide!.content).toContain('409 Conflict');
    expect(userGuide!.content).toContain('Jukusei');

    // 03 Tech Architecture
    expect(techArch!.content).toContain('React 19.0.0');
    expect(techArch!.content).toContain('Three.js 0.187.0');
    expect(techArch!.content).toContain('PointLight');
    expect(techArch!.content).toContain('StudioStageRuntime');
    expect(techArch!.content).toContain('balanced-swiftshader');
    expect(techArch!.content).toContain('tvt:pause-bg-webgl');
    expect(techArch!.content).toContain('Content Security Policy');

    // 04 Engineering Skills
    expect(skills!.content).toContain('AntiOrphanSeatAllocator');
    expect(skills!.content).toContain('HinokiReservationStore');
    expect(skills!.content).toContain('livingOmakaseActors.ts');
    expect(skills!.content).toContain('golden_vectors.json');
    expect(skills!.content).toContain('Task.WhenAll');
  });

  it('contains zero forbidden UI emojis/dingbats and zero raw HTML injection tags in all 4 docs', () => {
    for (const doc of PROJECT_DOCS_CATALOG) {
      expect(FORBIDDEN_EMOJI_OR_DINGBAT.test(doc.content)).toBe(false);
      expect(FORBIDDEN_RAW_HTML.test(doc.content)).toBe(false);
    }
  });

  it('enforces zero-XSS, zero-emoji, WebGL pause & required QA testids in ProjectDocsDrawer.tsx', () => {
    const componentPath = resolve(process.cwd(), 'src/components/ProjectDocsDrawer.tsx');
    const source = readFileSync(componentPath, 'utf8');

    expect(FORBIDDEN_EMOJI_OR_DINGBAT.test(source)).toBe(false);
    expect(source).not.toContain('dangerouslySetInnerHTML');
    expect(source).not.toContain('.innerHTML');
    expect(source).not.toMatch(/\beval\s*\(/);
    expect(source).toContain('tvt:pause-bg-webgl');
    expect(source).toContain('project-docs-launcher');
    expect(source).toContain('project-docs-drawer');
    expect(source).toContain('project-docs-tab-');
  });
});
