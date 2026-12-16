import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Eyebrow } from './eyebrow';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn('max-w-4xl', className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h1
        className={cn(
          'text-h1 text-ink font-semibold text-balance break-words',
          eyebrow && 'mt-4'
        )}
      >
        {title}
      </h1>
      {description && (
        <p className='text-lead text-ink-soft mt-5 max-w-2xl text-pretty'>
          {description}
        </p>
      )}
      {actions && (
        <div className='mt-8 flex flex-wrap items-center gap-3'>{actions}</div>
      )}
    </header>
  );
}
