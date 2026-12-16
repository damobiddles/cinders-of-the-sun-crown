import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        howToPlay: resolve(__dirname, 'how-to-play/index.html'),
        loreAndWorld: resolve(__dirname, 'lore-and-world/index.html'),
        updates: resolve(__dirname, 'updates/index.html'),
        about: resolve(__dirname, 'about/index.html'),
        reportBug: resolve(__dirname, 'report-bug/index.html'),
        privacyPolicy: resolve(__dirname, 'privacy-policy/index.html'),
        cookiePolicy: resolve(__dirname, 'cookie-policy/index.html'),
        termsAndConditions: resolve(__dirname, 'terms-and-conditions/index.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/socket.io-client') || id.includes('node_modules/engine.io-client')) {
            return 'vendor-socket';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          if (id.includes('/shared/dist/')) {
            return 'shared-engine';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
      },
      '/api': {
        target: 'http://localhost:3001',
      },
    },
  },
});
