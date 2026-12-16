import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Container({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'max-w-canvas mx-auto w-full px-5 sm:px-6 lg:px-8',
        className
      )}
      {...props}
    />
  );
}
