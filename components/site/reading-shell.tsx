import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * Centered editorial frame (56rem) inside the page canvas. Reading-page
 * chrome, hero media and related content live here; prose sits inside a
 * narrower ReadingMeasure so the gutters have a visible job.
 */
export function ReadingShell({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cn('max-w-frame mx-auto w-full', className)} {...props} />
  );
}

/** Long-form prose measure (38rem ≈ 55–70 characters at prose-lg). */
export function ReadingMeasure({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('max-w-measure w-full', className)} {...props} />;
}
