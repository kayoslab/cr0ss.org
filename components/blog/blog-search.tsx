import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { ContentfulImage } from '@/components/ui/contentful-image';
import { optimizeContentfulImage } from '@/lib/contentful/image-utils';
import type { BlogProps } from '@/lib/contentful/api/props/blog';
import type { CategoryProps } from '@/lib/contentful/api/props/category';
import { toArticleCardPost } from '@/components/site/article-card';
import { buttonStyles } from '@/components/site/button-link';
import { Container } from '@/components/site/container';
import { ListingHeader } from '@/components/site/listing-header';

interface BlogSearchShellProps {
  query: string;
  count?: string;
  categories?: CategoryProps[];
  children: ReactNode;
}

export function BlogSearchShell({
  query,
  count,
  categories,
  children,
}: BlogSearchShellProps) {
  return (
    <Container className='pt-8 pb-24 sm:pt-10'>
      <ListingHeader
        backHref='/blog'
        backLabel='All writing'
        eyebrow='Search'
        title='Search'
        description='Search writing by keyword, title or summary.'
        count={count}
        categories={categories}
      />
      <form
        action='/blog/search'
        method='get'
        role='search'
        className='mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row'
      >
        <label htmlFor='blog-search-query' className='sr-only'>
          Search blog posts
        </label>
        <input
          key={query}
          id='blog-search-query'
          name='q'
          type='search'
          defaultValue={query}
          placeholder='Search writing…'
          className='border-control bg-surface text-ink placeholder:text-ink-muted focus-visible:outline-focus h-11 w-full rounded-full border px-4 text-base transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
        />
        <button type='submit' className={buttonStyles({ size: 'md' })}>
          Search
        </button>
      </form>
      <div className='max-w-frame mt-8 space-y-8'>{children}</div>
    </Container>
  );
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function HighlightedText({
  text,
  query,
}: {
  text: string;
  query: string;
}) {
  const words = query.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return <>{text}</>;

  const terms = Array.from(new Set(words))
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  const regex = new RegExp(`(${terms.join('|')})`, 'gi');
  const lowered = new Set(words.map((word) => word.toLowerCase()));

  return (
    <>
      {text.split(regex).map((part, index) =>
        lowered.has(part.toLowerCase()) ? (
          <mark key={index} className='bg-surface-2 text-ink rounded-sm px-0.5'>
            {part}
          </mark>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        )
      )}
    </>
  );
}

function formatDate(value?: string) {
  if (!value) return null;
  return new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function SearchResultRow({
  post,
  query,
}: {
  post: BlogProps;
  query: string;
}) {
  const href = `/blog/${post.slug}`;
  const card = toArticleCardPost(post);
  const date = formatDate(card.publishedAt);
  const thumbnailUrl = post.heroImage?.url
    ? optimizeContentfulImage(post.heroImage.url, {
        width: 224,
        height: 168,
        fit: 'fill',
        quality: 70,
        format: 'webp',
      })
    : null;

  return (
    <article>
      <Link
        href={href}
        className='group border-rule bg-surface hover:border-ink/25 focus-visible:outline-focus relative flex gap-4 rounded-2xl border p-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:gap-5 sm:p-4'
      >
        {thumbnailUrl ? (
          <div className='bg-surface-2 h-20 w-24 shrink-0 overflow-hidden rounded-xl sm:w-28'>
            <ContentfulImage
              alt=''
              src={thumbnailUrl}
              width={112}
              height={84}
              sizes='112px'
              className='h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]'
            />
          </div>
        ) : (
          <div
            className='bg-surface-2 h-20 w-24 shrink-0 rounded-xl sm:w-28'
            aria-hidden='true'
          />
        )}
        <div className='min-w-0 flex-1'>
          {(date || card.category || card.readingTime) && (
            <div className='text-meta text-ink-muted flex flex-wrap items-center gap-x-2 gap-y-1 font-mono uppercase'>
              {date && <time dateTime={card.publishedAt}>{date}</time>}
              {card.category && (
                <>
                  <span aria-hidden='true' className='text-ink-muted/60'>
                    /
                  </span>
                  <span>{card.category.title}</span>
                </>
              )}
              {card.readingTime && (
                <>
                  <span aria-hidden='true' className='text-ink-muted/60'>
                    /
                  </span>
                  <span>{card.readingTime} min read</span>
                </>
              )}
            </div>
          )}
          <h2 className='text-h3 text-ink mt-2 font-semibold text-balance break-words'>
            <HighlightedText text={post.title} query={query} />
          </h2>
          {post.summary && (
            <p className='text-ink-soft mt-1.5 line-clamp-2 text-sm leading-relaxed text-pretty'>
              <HighlightedText text={post.summary} query={query} />
            </p>
          )}
        </div>
        <ArrowRight
          className='text-ink-muted group-hover:text-ink mt-1 hidden size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 sm:block'
          aria-hidden='true'
        />
      </Link>
    </article>
  );
}
