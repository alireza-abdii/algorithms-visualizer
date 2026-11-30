module.exports = {
  ci: {
    collect: {
      startServerCommand: 'pnpm exec vite preview --port 4173 --host 127.0.0.1 --strictPort',
      startServerReadyPattern: 'Local',
      startServerReadyTimeout: 20000,
      url: [
        'http://127.0.0.1:4173/',
        'http://127.0.0.1:4173/category/graphs',
        'http://127.0.0.1:4173/visualize/quick-sort',
      ],
      numberOfRuns: 1,
      settings: {
        preset: 'desktop',
        chromeFlags: '--no-sandbox --disable-dev-shm-usage',
      },
    },
    assert: {
      assertions: {
        'categories:performance': ['warn', { minScore: 0.85 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['error', { minScore: 0.9 }],
        'categories:seo': ['warn', { minScore: 0.85 }],
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
  },
};
