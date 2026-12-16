import Link from 'next/link';
import { cn } from '@/lib/utils';
import { buttonStyles } from './button-link';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  pageHref: (page: number) => string;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  pageHref,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label='Pagination'
      className={cn(
        'flex flex-wrap items-center justify-center gap-2 pt-10',
        className
      )}
    >
      {currentPage > 1 && (
        <Link
          href={pageHref(currentPage - 1)}
          className={buttonStyles({ variant: 'secondary', size: 'sm' })}
        >
          Previous
        </Link>
      )}
      <span className='text-meta text-ink-muted px-3 font-mono uppercase'>
        Page {currentPage} of {totalPages}
      </span>
      {currentPage < totalPages && (
        <Link
          href={pageHref(currentPage + 1)}
          className={buttonStyles({ variant: 'secondary', size: 'sm' })}
        >
          Next
        </Link>
      )}
    </nav>
  );
}
