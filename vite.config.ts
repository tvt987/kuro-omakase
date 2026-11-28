import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/scheduler/')
          ) {
            return 'react';
          }
          if (id.includes('node_modules/three/')) {
            return 'three';
          }
          if (id.includes('node_modules/qrcode/') || id.includes('node_modules/dijkstrajs/')) {
            return 'qrcode';
          }
          if (id.includes('hinoki3dEngine')) {
            return 'hinoki3d-engine';
          }
          if (id.includes('provenanceSommelierEngine')) {
            return 'provenance-engine';
          }
          if (id.includes('/src/engines/') || id.includes('\\src\\engines\\')) {
            return 'engines';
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
