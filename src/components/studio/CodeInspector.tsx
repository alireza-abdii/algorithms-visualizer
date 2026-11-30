import { Check, Code2, Copy, MessageSquareText } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { type CodeLanguage, useHighlightedCode } from '@/lib/shikiHighlighter';
import { cn } from '@/lib/utils';
import { useTheme } from '@/providers/ThemeProvider';
import type { PointerMarker, SemanticVizState } from '@/types/visualization';

export interface CodeInspectorProps {
  code: string;
  activeLines: readonly number[];
  explanation: string;
  stepIndex: number;
  totalSteps: number;
  pointers?: readonly PointerMarker[];
  repoPath?: string;
  algorithmName: string;
  language?: CodeLanguage;
  className?: string;
}

const POINTER_TONE_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-elevated text-secondary border-hairline',
  active: 'bg-viz-active/14 text-viz-active border-viz-active/35',
  compare: 'bg-viz-compare/14 text-viz-compare border-viz-compare/35',
  swap: 'bg-viz-swap/14 text-viz-swap border-viz-swap/35',
  pivot: 'bg-viz-pivot/14 text-viz-pivot border-viz-pivot/35',
  found: 'bg-viz-found/14 text-viz-found border-viz-found/35',
  sorted: 'bg-viz-sorted/14 text-viz-sorted border-viz-sorted/35',
  eliminated: 'bg-inset text-muted border-hairline opacity-60',
};

export function CodeInspector({
  code,
  activeLines,
  explanation,
  stepIndex,
  totalSteps,
  pointers,
  repoPath,
  algorithmName,
  language = 'javascript',
  className,
}: CodeInspectorProps) {
  const { theme } = useTheme();
  const prefersReducedMotion = useReducedMotion() ?? false;
  const { lines } = useHighlightedCode(code, theme, language);
  const [copied, setCopied] = useState(false);

  const codeViewportRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const firstActiveLine = activeLines[0];

  useEffect(() => {
    if (firstActiveLine === undefined) {
      return;
    }
    const container = codeViewportRef.current;
    const targetNode = lineRefs.current.get(firstActiveLine);
    if (!container || !targetNode) {
      return;
    }
    const targetTop =
      targetNode.offsetTop - container.clientHeight / 2 + targetNode.clientHeight / 2;
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [firstActiveLine, prefersReducedMotion]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success('Source code copied', {
        description: `${algorithmName} copied to clipboard.`,
      });
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Clipboard unavailable', {
        description: 'Copy permission was denied by the browser.',
      });
    }
  };

  const activeSet = new Set(activeLines);

  return (
    <section
      aria-label="Step narration and line-synced code inspector"
      className={cn('flex flex-col gap-3', className)}
    >
      <div className="rounded-md bg-surface border border-hairline p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
            <MessageSquareText
              className="size-3.5 text-accent"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Step Narration</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="mono">
              Step {stepIndex + 1} / {totalSteps}
            </Badge>
            {activeLines.map((line) => (
              <Badge key={line} variant="accent" className="font-mono-tabular">
                L{line}
              </Badge>
            ))}
          </div>
        </div>

        <p className="text-sm text-primary leading-relaxed">{explanation}</p>

        {pointers && pointers.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-hairline">
            <span className="text-[11px] text-muted font-medium mr-0.5">Pointers:</span>
            {pointers.map((pointer) => {
              const tone = pointer.tone ?? 'active';
              return (
                <span
                  key={pointer.id}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-mono-tabular text-[11px]',
                    POINTER_TONE_CLASSES[tone]
                  )}
                >
                  <span className="font-semibold">{pointer.label}</span>
                  <span className="opacity-70">=</span>
                  <span>{pointer.index}</span>
                </span>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="rounded-md bg-surface border border-hairline overflow-hidden flex flex-col">
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-elevated border-b border-hairline">
          <div className="flex items-center gap-2 min-w-0">
            <Code2
              className="size-3.5 text-accent shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="font-mono-tabular text-xs text-primary truncate">
              {repoPath ?? `src/algorithms/${algorithmName.toLowerCase().replace(/\s+/g, '-')}.ts`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Badge variant="mono">{language === 'javascript' ? 'JS' : 'TS'}</Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              aria-label="Copy source code"
              className="h-7 px-2 text-xs"
            >
              {copied ? (
                <>
                  <Check className="size-3.5 text-viz-found" strokeWidth={2} aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </Button>
          </div>
        </div>

        <div
          ref={codeViewportRef}
          className="relative max-h-[55dvh] sm:max-h-72 overflow-auto bg-inset py-2 font-mono-tabular text-xs leading-[1.6]"
        >
          {lines.map((line) => {
            const isActive = activeSet.has(line.lineNumber);
            return (
              <div
                key={line.lineNumber}
                ref={(node) => {
                  if (node) {
                    lineRefs.current.set(line.lineNumber, node);
                  } else {
                    lineRefs.current.delete(line.lineNumber);
                  }
                }}
                data-active-line={isActive ? 'true' : undefined}
                className={cn(
                  'relative flex items-start gap-3 px-3 py-0.5 transition-[background-color,opacity] duration-150 ease-[var(--ease-out)]',
                  isActive ? 'bg-[var(--accent-glow)]' : 'hover:bg-elevated/45'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute left-0 top-0 bottom-0 w-[3px] transition-opacity duration-150',
                    isActive ? 'bg-accent opacity-100' : 'opacity-0'
                  )}
                />
                <span
                  className={cn(
                    'w-6 shrink-0 select-none text-right',
                    isActive ? 'text-accent font-semibold' : 'text-muted'
                  )}
                >
                  {line.lineNumber}
                </span>
                <code className="whitespace-pre text-primary">
                  {line.tokens.map((token, tokenIndex) => (
                    <span
                      key={tokenIndex}
                      style={{
                        color: token.color,
                        fontStyle:
                          token.fontStyle && (token.fontStyle & 1) !== 0 ? 'italic' : undefined,
                        fontWeight:
                          token.fontStyle && (token.fontStyle & 2) !== 0 ? 600 : undefined,
                      }}
                    >
                      {token.content}
                    </span>
                  ))}
                </code>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
