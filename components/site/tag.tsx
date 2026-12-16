import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const tagStyles =
  'inline-flex items-center rounded-full border border-rule bg-surface px-2.5 py-1 text-xs font-medium text-ink-soft';

export function Tag({ className, ...props }: ComponentProps<'span'>) {
  return <span className={cn(tagStyles, className)} {...props} />;
}
