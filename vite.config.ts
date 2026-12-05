import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    modulePreload: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const n = id.replace(/\\/g, '/');
          if (
            n.includes('node_modules/react/') ||
            n.includes('node_modules/react-dom/') ||
            n.includes('node_modules/scheduler/')
          ) {
            return 'react';
          }
          if (
            n.includes('node_modules/three/') ||
            n.includes('/src/graphics/') ||
            n.includes('ginzaSanctuary3d') ||
            n.includes('HinokiCounter3DStage')
          ) {
            return 'three-stage';
          }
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
            n.includes('/src/engines/')
          ) {
            return 'workbench-deep';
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
