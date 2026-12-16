import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { BackLink } from './back-link';
import { Eyebrow } from './eyebrow';

interface ListingHeaderProps {
  backHref?: string;
  backLabel?: string;
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  count?: string;
  className?: string;
}

export function ListingHeader({
  backHref,
  backLabel = 'Back',
  eyebrow,
  title,
  description,
  count,
  className,
}: ListingHeaderProps) {
  return (
    <div className={cn('max-w-frame', className)}>
      {backHref && <BackLink href={backHref}>{backLabel}</BackLink>}
      <header className={backHref ? 'mt-6' : undefined}>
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
        {count && (
          <p className='text-meta text-ink-muted mt-5 font-mono uppercase'>
            {count}
          </p>
        )}
      </header>
    </div>
  );
}
