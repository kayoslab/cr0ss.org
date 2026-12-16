import { BlogProps } from '@/lib/contentful/api/props/blog';
import {
  ArticleCard,
  ArticleCardSkeleton,
  toArticleCardPost,
} from '@/components/site/article-card';
import { Container } from '@/components/site/container';
import { PageHeader } from '@/components/site/page-header';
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
}

export default function BlogGrid({
  posts,
  currentPage,
  totalPages,
  basePath,
  title,
  description,
  eyebrow = 'Writing',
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
    <Container className='pt-10 pb-24 sm:pt-14'>
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <div className='mt-10 space-y-10'>
        {posts?.length ? (
          <div className='grid gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3'>
            {posts.map((blog, index) => (
              <ArticleCard
                key={blog.sys.id}
                post={toArticleCardPost(blog)}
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
      className='pt-10 pb-24 sm:pt-14'
      aria-busy='true'
      aria-label='Loading posts'
    >
      <div className='max-w-4xl'>
        <Skeleton className='h-3.5 w-20' />
        <Skeleton className='mt-4 h-10 w-40 sm:h-12 sm:w-48' />
      </div>
      <div className='mt-10 grid gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3'>
        {Array.from({ length: count }).map((_, i) => (
          <ArticleCardSkeleton key={i} />
        ))}
      </div>
      <div className='flex justify-center pt-10'>
        <Skeleton className='h-9 w-36' />
      </div>
    </Container>
  );
}
