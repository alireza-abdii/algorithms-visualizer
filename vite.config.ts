import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Generates GitHub Pages SPA routing fallback (`404.html`) and disables Jekyll processing (`.nojekyll`). */
function githubPagesSpaFallback(): Plugin {
  return {
    name: 'github-pages-spa-fallback',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        fs.copyFileSync(indexPath, path.join(distDir, '404.html'));
        fs.writeFileSync(path.join(distDir, '.nojekyll'), '');
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), githubPagesSpaFallback()],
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
            if (
              id.includes('/motion/') ||
              id.includes('\\motion\\') ||
              id.includes('framer-motion')
            ) {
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
