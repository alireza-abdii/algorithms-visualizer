import { useState, type KeyboardEvent } from 'react';
import { Check, Shuffle, SlidersHorizontal, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import type { InputPreset } from '@/types/visualization';

export interface InputWorkbenchProps {
  algorithmName: string;
  presets: readonly InputPreset<unknown>[];
  activePresetId: string | 'custom' | 'random';
  onSelectPreset: (presetId: string) => void;
  onRandomize: () => void;
  onApplyCustomInput: (raw: string) => boolean;
  customInputError: string | null;
  hasRandomGenerator?: boolean;
  hasCustomParser?: boolean;
  initialCustomText?: string;
  className?: string;
}

export function InputWorkbench({
  algorithmName,
  presets,
  activePresetId,
  onSelectPreset,
  onRandomize,
  onApplyCustomInput,
  customInputError,
  hasRandomGenerator = true,
  hasCustomParser = true,
  initialCustomText = '12, 24, 34, 23, 55, 7',
  className,
}: InputWorkbenchProps) {
  const [customDraft, setCustomDraft] = useState(initialCustomText);
  const [sheetOpen, setSheetOpen] = useState(false);

  const handleApply = (closeOnSuccess = false) => {
    const ok = onApplyCustomInput(customDraft);
    if (ok) {
      toast.success('Input updated', {
        description: `Applied custom dataset to ${algorithmName}.`,
      });
      if (closeOnSuccess) {
        setSheetOpen(false);
      }
    } else {
      toast.error('Invalid custom input', {
        description: 'Check syntax (e.g., 14, 7, 29, 3) and try again.',
      });
    }
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>, closeOnSuccess: boolean) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleApply(closeOnSuccess);
    }
  };

  return (
    <section
      aria-label="Algorithm input configuration"
      className={cn(
        'rounded-md bg-elevated border border-hairline p-3 space-y-2.5',
        className
      )}
    >
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
        <div className="sm:col-span-4">
          <Select
            value={activePresetId}
            onValueChange={(value) => {
              if (value !== 'custom' && value !== 'random') {
                onSelectPreset(value);
              }
            }}
          >
            <SelectTrigger aria-label="Select input preset">
              <SelectValue placeholder="Choose preset" />
            </SelectTrigger>
            <SelectContent>
              {presets.map((preset) => (
                <SelectItem key={preset.id} value={preset.id}>
                  {preset.label}
                </SelectItem>
              ))}
              {activePresetId === 'custom' ? (
                <SelectItem value="custom">Custom Input</SelectItem>
              ) : null}
              {activePresetId === 'random' ? (
                <SelectItem value="random">Randomized Input</SelectItem>
              ) : null}
            </SelectContent>
          </Select>
        </div>

        <div className="sm:col-span-5 flex items-center gap-1.5">
          <Input
            mono
            aria-label="Quick custom input"
            placeholder="e.g. 12, 24, 34, 7"
            value={customDraft}
            disabled={!hasCustomParser}
            onChange={(e) => setCustomDraft(e.target.value)}
            onKeyDown={(e) => handleInputKeyDown(e, false)}
            className="h-9 text-xs"
          />
          <Button
            type="button"
            variant="elevated"
            size="sm"
            disabled={!hasCustomParser}
            onClick={() => handleApply(false)}
            className="h-9 shrink-0"
          >
            Apply
          </Button>
        </div>

        <div className="sm:col-span-3 flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!hasRandomGenerator}
            onClick={onRandomize}
            className="h-9 flex-1"
            aria-label="Randomize input"
          >
            <Shuffle className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Random</span>
          </Button>

          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9 shrink-0"
                aria-label="Open input workbench drawer"
              >
                <SlidersHorizontal className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>Input Workbench</SheetTitle>
                <SheetDescription>
                  Configure presets, randomized stress datasets, or custom inputs for{' '}
                  <span className="font-medium text-primary">{algorithmName}</span>.
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 overflow-y-auto pr-1">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                      Curated Presets
                    </span>
                    <Badge variant="mono">{presets.length}</Badge>
                  </div>

                  <div className="space-y-2">
                    {presets.map((preset) => {
                      const isActive = activePresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            onSelectPreset(preset.id);
                            setSheetOpen(false);
                          }}
                          className={cn(
                            'w-full text-left rounded-md p-3 border transition-[background-color,border-color] duration-150 cursor-pointer',
                            isActive
                              ? 'bg-elevated border-accent'
                              : 'bg-inset border-hairline hover:border-strong'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-primary">
                              {preset.label}
                            </span>
                            {isActive ? (
                              <Check className="size-3.5 text-accent" strokeWidth={2} aria-hidden="true" />
                            ) : null}
                          </div>
                          {preset.description ? (
                            <p className="text-xs text-secondary mt-1 leading-relaxed">
                              {preset.description}
                            </p>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 border-t border-hairline pt-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.06em] text-muted block">
                    Custom Sequence
                  </span>
                  <Input
                    mono
                    aria-label="Custom dataset input"
                    value={customDraft}
                    disabled={!hasCustomParser}
                    onChange={(e) => setCustomDraft(e.target.value)}
                    onKeyDown={(e) => handleInputKeyDown(e, true)}
                    placeholder="12, 24, 34, 23, 55, 7"
                  />
                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={!hasCustomParser}
                      onClick={() => handleApply(true)}
                      className="flex-1"
                    >
                      Apply Custom Input
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!hasRandomGenerator}
                      onClick={() => {
                        onRandomize();
                        setSheetOpen(false);
                      }}
                    >
                      <Sparkles className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      Randomize
                    </Button>
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {customInputError ? (
        <p className="text-xs text-viz-swap px-0.5" role="alert">
          {customInputError}
        </p>
      ) : null}
    </section>
  );
}
