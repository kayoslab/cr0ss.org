'use client';

import { useEffect } from 'react';
import { ButtonLink, buttonStyles } from '@/components/site/button-link';
import { cn } from '@/lib/utils';

/**
 * Error boundary for the public site. Renders inside the site layout, so the
 * navigation and footer stay in place; the digest lets a report be matched
 * to the server log entry.
 */
export default function SiteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Site Error]', error);
  }, [error]);

  return (
    <div className='flex min-h-[60vh] items-center justify-center px-5 py-24'>
      <div
        role='alert'
        className='border-border bg-card w-full max-w-md rounded-2xl border p-8'
      >
        <p className='text-meta text-ink-muted font-mono uppercase'>
          Something went wrong
        </p>
        <h1 className='text-h2 text-ink mt-3 font-semibold'>
          This page couldn&apos;t load
        </h1>
        <p className='text-muted-foreground mt-3 text-sm leading-relaxed'>
          Something went wrong while loading it. Trying again usually fixes it.
        </p>
        {error.digest && (
          <p className='text-ink-muted mt-4 font-mono text-xs'>
            Reference: {error.digest}
          </p>
        )}
        <div className='mt-6 flex gap-3'>
          <button
            type='button'
            onClick={reset}
            className={cn(
              buttonStyles({ variant: 'primary', size: 'sm' }),
              'flex-1'
            )}
          >
            Try again
          </button>
          <ButtonLink href='/' variant='secondary' size='sm' className='flex-1'>
            Go home
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
