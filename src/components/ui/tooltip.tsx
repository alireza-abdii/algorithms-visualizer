import * as React from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { useIsCoarsePointer } from '@/lib/useMediaQuery';
import { cn } from '@/lib/utils';

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export interface TooltipContentProps
  extends React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> {
  shortcut?: string;
}

export const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  TooltipContentProps
>(({ className, sideOffset = 6, shortcut, children, ...props }, ref) => {
  const isCoarsePointer = useIsCoarsePointer();

  if (isCoarsePointer) {
    return null;
  }

  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        className={cn(
          'z-50 inline-flex items-center gap-2 rounded-sm bg-elevated px-2.5 py-1.5 text-xs text-primary',
          'border border-strong shadow-md select-none origin-(--radix-tooltip-content-transform-origin)',
          'transition-[transform,opacity] duration-150 ease-[var(--ease-out)]',
          className
        )}
        {...props}
      >
        <span>{children}</span>
        {shortcut ? (
          <kbd className="font-mono-tabular rounded-sm bg-inset px-1.5 py-0.5 text-[10px] text-muted border border-hairline">
            {shortcut}
          </kbd>
        ) : null}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
});
TooltipContent.displayName = TooltipPrimitive.Content.displayName;
