'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

/**
 * Error boundary for the dashboard segment. The message and stack go to the
 * runtime logs (already captured by Vercel); the visitor sees the digest so a
 * report can be matched to a log entry.
 */
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Dashboard Error]', error);
  }, [error]);

  return (
    <div className='flex min-h-[60vh] items-center justify-center p-4'>
      <div className='border-border bg-card w-full max-w-md rounded-2xl border p-8'>
        <h1 className='text-foreground text-xl font-semibold'>
          The dashboard couldn&apos;t load
        </h1>
        <p className='text-muted-foreground mt-2 text-sm'>
          Something went wrong while loading this page. Trying again usually
          fixes it.
        </p>
        {error.digest && (
          <p className='text-muted-foreground mt-4 font-mono text-xs'>
            Reference: {error.digest}
          </p>
        )}
        <Button onClick={reset} className='mt-6 w-full'>
          Try again
        </Button>
      </div>
    </div>
  );
}
