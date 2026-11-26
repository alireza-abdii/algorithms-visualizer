import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('shiki') || id.includes('@shikijs')) {
              return 'vendor-shiki';
            }
            if (id.includes('/motion/') || id.includes('\\motion\\') || id.includes('framer-motion')) {
              return 'vendor-motion';
            }
            if (id.includes('@radix-ui') || id.includes('lucide-react') || id.includes('sonner')) {
              return 'vendor-ui';
            }
            if (
              id.includes('react-router') ||
              id.includes('react-dom') ||
              id.includes('/react/') ||
              id.includes('\\react\\') ||
              id.includes('scheduler')
            ) {
              return 'vendor-react';
            }
            return undefined;
          }
          if (id.includes('/src/algorithms/') || id.includes('\\src\\algorithms\\')) {
            return 'catalog-algorithms';
          }
          return undefined;
        },
      },
    },
  },
});
