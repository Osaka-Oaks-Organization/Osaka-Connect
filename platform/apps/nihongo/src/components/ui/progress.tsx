import * as React from 'react';
import { cn } from '@/lib/utils';

type ProgressProps = React.HTMLAttributes<HTMLDivElement> & {
  value?: number;
  max?: number;
};

export function Progress({
  className,
  value = 0,
  max = 100,
  ...props
}: ProgressProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={cn(
        'relative h-2 w-full overflow-hidden rounded-full bg-[hsl(var(--muted))]',
        className,
      )}
      {...props}
    >
      <div
        className="h-full rounded-full bg-[hsl(var(--secondary))] transition-all"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
