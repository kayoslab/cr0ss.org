import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot='skeleton'
      className={cn(
        'bg-ink/10 animate-pulse rounded-lg motion-reduce:animate-none',
        className
      )}
      {...props}
    />
  );
}
