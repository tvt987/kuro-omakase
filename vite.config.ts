import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const EXCLUDED_PRELOAD_CHUNKS = [
  'ProjectDocsDrawer',
  'workbench-deep',
  'postprocessing',
  'three-postprocessing',
  'three-stage',
] as const;

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    modulePreload: {
      polyfill: true,
      resolveDependencies(_filename, deps) {
        return deps.filter(
          (dep) => !EXCLUDED_PRELOAD_CHUNKS.some((excluded) => dep.includes(excluded))
        );
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          const n = id.replace(/\\/g, '/');
          // Keep Vite's dynamic preload helper inside the lightweight react chunk (never hoisted into heavy chunks)
          if (
            n.includes('vite/preload-helper') ||
            n.includes('node_modules/react/') ||
            n.includes('node_modules/react-dom/') ||
            n.includes('node_modules/scheduler/')
          ) {
            return 'react';
          }
          // Isolate optional HDR Bloom postprocessing so SwiftShader & integrated GPUs download 0 bytes of it
          if (
            n.includes('three/examples/jsm/postprocessing/') ||
            n.includes('three/examples/jsm/shaders/')
          ) {
            return 'three-postprocessing';
          }
          // Strictly isolate WebGL Three.js 3D sanctuary & living actors in lazy three-stage
          if (
            n.includes('node_modules/three/') ||
            n.includes('/src/graphics/') ||
            n.includes('ginzaSanctuary3d') ||
            n.includes('livingOmakaseActors') ||
            n.includes('HinokiCounter3DStage')
          ) {
            return 'three-stage';
          }
          // Strictly lazy deep-workbench studios & QR/print utilities (zero eager import at T=0!)
          if (
            n.includes('node_modules/qrcode/') ||
            n.includes('node_modules/dijkstrajs/') ||
            n.includes('SeasonalKaisekiBuilder') ||
            n.includes('KikisakeSommelierStudio') ||
            n.includes('OmakaseComparatorDrawer') ||
            n.includes('SeatHoldAndDossierStudio') ||
            n.includes('FloorplanSection') ||
            n.includes('PrintableCalligraphyDossier') ||
            n.includes('InvitationModal') ||
            n.includes('QrCodeSvg') ||
            n.includes('/src/engines/qrSvg') ||
            n.includes('/src/engines/vietqr')
          ) {
            return 'workbench-deep';
          }
          // Pin lightweight shared pure-TS engines, icons & i18n in omakase-core so Rollup NEVER hoists them into lazy chunks!
          if (
            n.includes('/src/engines/') ||
            n.includes('/src/components/Icons') ||
            n.includes('/src/i18n/')
          ) {
            return 'omakase-core';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
