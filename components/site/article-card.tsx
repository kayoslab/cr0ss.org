import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ContentfulImage } from '@/components/ui/contentful-image';
import { TrackedLink } from '@/components/blog/tracked-link';
import type { BlogProps } from '@/lib/contentful/api/props/blog';
import { optimizeWithPreset } from '@/lib/contentful/image-utils';
import { cn } from '@/lib/utils';
import { Skeleton } from './skeleton';

export interface ArticleCardPost {
  id: string;
  slug: string;
  title: string;
  summary?: string;
  publishedAt?: string;
  category?: {
    title: string;
    slug: string;
  };
  heroImageUrl?: string;
}

export function toArticleCardPost(post: BlogProps): ArticleCardPost {
  const category = post.categoriesCollection?.items?.[0];

  return {
    id: post.sys.id,
    slug: post.slug,
    title: post.title,
    summary: post.summary,
    publishedAt: post.sys.firstPublishedAt,
    category: category
      ? { title: category.title, slug: category.slug }
      : undefined,
    heroImageUrl: post.heroImage?.url,
  };
}

function formatDate(value?: string) {
  if (!value) return null;
  return new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

interface ArticleCardProps {
  post: ArticleCardPost;
  tracked?: boolean;
  headingLevel?: 2 | 3;
  eager?: boolean;
  priority?: boolean;
  className?: string;
}

export function ArticleCard({
  post,
  tracked = false,
  headingLevel = 3,
  eager = false,
  priority = false,
  className,
}: ArticleCardProps) {
  const href = `/blog/${post.slug}`;
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const date = formatDate(post.publishedAt);
  const optimizedImageUrl = optimizeWithPreset(
    post.heroImageUrl,
    'gridThumbnail'
  );

  const linkClassName =
    'flex h-full flex-col focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset focus-visible:outline-none';

  const content = (
    <>
      <div className='bg-surface-2 overflow-hidden'>
        {post.heroImageUrl ? (
          <ContentfulImage
            alt=''
            className='aspect-[3/2] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]'
            height={450}
            src={optimizedImageUrl}
            width={600}
            sizes='(max-width: 768px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 400px'
            priority={priority}
            loading={eager || priority ? 'eager' : undefined}
            fetchPriority={eager || priority ? 'high' : undefined}
          />
        ) : (
          <div
            className='bg-surface-2 aspect-[3/2] w-full'
            aria-hidden='true'
          />
        )}
      </div>
      <div className='flex flex-1 flex-col p-5 sm:p-6'>
        {(date || post.category) && (
          <div className='text-meta text-ink-muted flex flex-wrap items-center gap-x-2 gap-y-1 font-mono uppercase'>
            {date && <time dateTime={post.publishedAt}>{date}</time>}
            {date && post.category && (
              <span aria-hidden='true' className='text-ink-muted/60'>
                /
              </span>
            )}
            {post.category && <span>{post.category.title}</span>}
          </div>
        )}
        <Heading className='text-h3 text-ink mt-3 font-semibold text-balance break-words'>
          {post.title}
        </Heading>
        {post.summary && (
          <p className='text-ink-soft mt-2 line-clamp-2 text-sm leading-relaxed text-pretty'>
            {post.summary}
          </p>
        )}
        <span className='text-ink mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium'>
          Read article
          <ArrowRight
            className='size-4 transition-transform duration-200 group-hover:translate-x-0.5'
            aria-hidden='true'
          />
        </span>
      </div>
    </>
  );

  return (
    <article
      className={cn(
        'group border-rule bg-surface hover:border-rule-strong relative flex h-full flex-col overflow-hidden rounded-2xl border transition-colors duration-200',
        className
      )}
    >
      {tracked ? (
        <TrackedLink href={href} objectID={post.id} className={linkClassName}>
          {content}
        </TrackedLink>
      ) : (
        <Link href={href} className={linkClassName}>
          {content}
        </Link>
      )}
    </article>
  );
}

export function ArticleCardSkeleton() {
  return (
    <article className='border-rule bg-surface flex h-full flex-col overflow-hidden rounded-2xl border'>
      <Skeleton className='aspect-[3/2] w-full rounded-none' />
      <div className='flex flex-1 flex-col p-5 sm:p-6'>
        <Skeleton className='h-3.5 w-28' />
        <div className='mt-4 space-y-2'>
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-3/4' />
        </div>
        <div className='mt-3 space-y-1.5'>
          <Skeleton className='h-4 w-full' />
          <Skeleton className='h-4 w-4/5' />
        </div>
        <Skeleton className='mt-6 h-4 w-24' />
      </div>
    </article>
  );
}
