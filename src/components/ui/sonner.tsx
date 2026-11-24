import { Toaster } from 'sonner';
import { useTheme } from '@/providers/ThemeProvider';

export function StudioToaster() {
  const { theme } = useTheme();

  return (
    <Toaster
      theme={theme}
      position="bottom-right"
      toastOptions={{
        style: {
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-strong)',
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-sans)',
          borderRadius: 'var(--radius-md)',
        },
      }}
    />
  );
}
