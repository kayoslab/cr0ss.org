import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function BackLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'text-ink-muted hover:text-ink -my-3 inline-flex items-center gap-1.5 py-3 text-sm font-medium transition-colors',
        className
      )}
    >
      <ArrowLeft className='size-4' aria-hidden='true' />
      {children}
    </Link>
  );
}
