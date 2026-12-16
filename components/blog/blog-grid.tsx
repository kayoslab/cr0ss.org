import { BlogProps } from '@/lib/contentful/api/props/blog';
import type { CategoryProps } from '@/lib/contentful/api/props/category';
import {
  ArticleCard,
  ArticleCardSkeleton,
  toArticleCardPost,
} from '@/components/site/article-card';
import { Container } from '@/components/site/container';
import { ListingHeader } from '@/components/site/listing-header';
import { Pagination } from '@/components/site/pagination';
import { Skeleton } from '@/components/site/skeleton';
import { StatePanel } from '@/components/site/state-panel';

interface BlogGridProps {
  posts: BlogProps[];
  currentPage: number;
  totalPages: number;
  basePath: string;
  title: string;
  description?: string;
  eyebrow?: string;
  total?: number;
  backHref?: string;
  backLabel?: string;
  categories?: CategoryProps[];
  activeCategorySlug?: string;
}

export default function BlogGrid({
  posts,
  currentPage,
  totalPages,
  basePath,
  title,
  description,
  eyebrow = 'Writing',
  total,
  backHref,
  backLabel,
  categories,
  activeCategorySlug,
}: BlogGridProps) {
  // Search results paginate with a query (basePath already carries ?q=);
  // every other list uses /page/N so each page can be prerendered.
  const pageHref = (page: number) =>
    basePath.includes('?')
      ? `${basePath}&page=${page}`
      : page === 1
        ? basePath
        : `${basePath}/page/${page}`;

  return (
    <Container className='pt-8 pb-24 sm:pt-10'>
      <ListingHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        count={
          total !== undefined
            ? `${total} article${total === 1 ? '' : 's'}`
            : undefined
        }
        backHref={backHref}
        backLabel={backLabel}
        categories={categories}
        activeCategorySlug={activeCategorySlug}
      />
      <div className='mt-10 space-y-8'>
        {posts?.length ? (
          <div className='grid gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3'>
            {posts.map((blog, index) => (
              <ArticleCard
                key={blog.sys.id}
                post={toArticleCardPost(blog, {
                  preferredCategorySlug: activeCategorySlug,
                })}
                headingLevel={2}
                priority={index === 0}
                eager={index > 0 && index < 3}
              />
            ))}
          </div>
        ) : (
          <StatePanel
            title='No posts yet'
            description='New writing will appear here when it is published.'
          />
        )}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageHref={pageHref}
        />
      </div>
    </Container>
  );
}

/**
 * Loading state with the grid's exact geometry so navigation does not shift.
 */
export function BlogGridSkeleton({ count = 9 }: { count?: number }) {
  return (
    <Container
      className='pt-8 pb-24 sm:pt-10'
      aria-busy='true'
      aria-label='Loading posts'
    >
      <div className='max-w-frame'>
        <Skeleton className='h-3.5 w-20' />
        <Skeleton className='mt-4 h-10 w-40 sm:h-12 sm:w-48' />
        <Skeleton className='mt-5 h-6 w-full max-w-2xl' />
        <div className='mt-6 flex gap-2'>
          <Skeleton className='h-11 w-16 rounded-full' />
          <Skeleton className='h-11 w-24 rounded-full' />
          <Skeleton className='h-11 w-20 rounded-full' />
        </div>
      </div>
      <div className='mt-10 grid gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3'>
        {Array.from({ length: count }).map((_, i) => (
          <ArticleCardSkeleton key={i} />
        ))}
      </div>
      <div className='flex justify-center pt-8'>
        <Skeleton className='h-11 w-36 rounded-full' />
      </div>
    </Container>
  );
}
