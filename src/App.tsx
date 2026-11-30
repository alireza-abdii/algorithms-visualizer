import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StudioShell } from '@/components/layout/StudioShell';
import { HomePage } from '@/pages/HomePage';

const CategoryPage = lazy(() =>
  import('@/pages/CategoryPage').then((m) => ({ default: m.CategoryPage }))
);
const VisualizerPage = lazy(() =>
  import('@/pages/VisualizerPage').then((m) => ({ default: m.VisualizerPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
      <div className="studio-card p-8 flex items-center justify-center">
        <span className="font-mono-tabular text-xs text-muted">Loading workspace...</span>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<StudioShell />}>
          <Route index element={<HomePage />} />
          <Route
            path="/category/:categoryId"
            element={
              <Suspense fallback={<RouteLoadingFallback />}>
                <CategoryPage />
              </Suspense>
            }
          />
          <Route
            path="/visualize/:slug"
            element={
              <Suspense fallback={<RouteLoadingFallback />}>
                <VisualizerPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
