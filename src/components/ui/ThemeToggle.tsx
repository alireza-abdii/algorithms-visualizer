import { Moon, Sun } from 'lucide-react';
import { type StudioTheme, THEME_LABELS, useTheme } from '@/providers/ThemeProvider';

const OPTIONS: readonly { id: StudioTheme; label: string; shortLabel: string }[] = [
  { id: 'dark', label: THEME_LABELS.dark, shortLabel: 'Obsidian' },
  { id: 'light', label: THEME_LABELS.light, shortLabel: 'Editorial' },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <fieldset
      aria-label="Theme switcher"
      className="inline-flex items-center gap-0.5 sm:gap-1 rounded-pill bg-inset p-0.5 sm:p-1 border border-hairline shrink-0 m-0 min-w-0"
    >
      {OPTIONS.map((option) => {
        const isActive = theme === option.id;
        const Icon = option.id === 'dark' ? Moon : Sun;

        return (
          <button
            key={option.id}
            type="button"
            onClick={() => setTheme(option.id)}
            aria-pressed={isActive}
            aria-label={`Switch to ${option.label} (${option.id} mode)`}
            title={option.label}
            className={[
              'inline-flex items-center justify-center gap-1.5 rounded-pill px-2 sm:px-2.5 py-1.5 sm:py-1 text-xs font-medium transition-colors duration-150 ease-out cursor-pointer min-h-8 sm:min-h-0',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
              isActive
                ? 'bg-surface text-primary shadow-xs border border-strong'
                : 'text-muted hover:text-primary border border-transparent',
            ].join(' ')}
          >
            <Icon className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">{option.shortLabel}</span>
          </button>
        );
      })}
    </fieldset>
  );
}
