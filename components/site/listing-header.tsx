import Link from 'next/link';
import type { ReactNode } from 'react';
import type { CategoryProps } from '@/lib/contentful/api/props/category';
import { cn } from '@/lib/utils';
import { BackLink } from './back-link';
import { Eyebrow } from './eyebrow';
import { tagStyles } from './tag';

interface ListingHeaderProps {
  backHref?: string;
  backLabel?: string;
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  count?: string;
  categories?: CategoryProps[];
  activeCategorySlug?: string;
}

export function ListingHeader({
  backHref,
  backLabel = 'Back',
  eyebrow,
  title,
  description,
  count,
  categories,
  activeCategorySlug,
}: ListingHeaderProps) {
  return (
    <div className='max-w-frame'>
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
      </header>
      {(count || categories?.length) && (
        <div className='mt-6 flex flex-wrap items-center gap-x-4 gap-y-3'>
          {count && (
            <p className='text-meta text-ink-muted font-mono uppercase'>
              {count}
            </p>
          )}
          {categories?.length ? (
            <nav
              aria-label='Categories'
              className='flex [scrollbar-width:none] gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden'
            >
              <Link
                href='/blog'
                aria-current={!activeCategorySlug ? 'page' : undefined}
                className={cn(
                  tagStyles,
                  'text-meta hover:border-ink/30 hover:text-ink min-h-11 shrink-0 px-3.5 font-mono uppercase transition-colors',
                  !activeCategorySlug
                    ? 'bg-surface-2 border-ink text-ink'
                    : 'text-ink-muted'
                )}
              >
                All
              </Link>
              {categories.map((category) => {
                const isActive = category.slug === activeCategorySlug;
                return (
                  <Link
                    key={category.slug}
                    href={`/blog/category/${category.slug}`}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      tagStyles,
                      'text-meta hover:border-ink/30 hover:text-ink min-h-11 shrink-0 px-3.5 font-mono uppercase transition-colors',
                      isActive
                        ? 'bg-surface-2 border-ink text-ink'
                        : 'text-ink-muted'
                    )}
                  >
                    {category.title}
                  </Link>
                );
              })}
            </nav>
          ) : null}
        </div>
      )}
    </div>
  );
}
