import { ArticleCardSkeleton } from '@/components/site/article-card';
import { Container } from '@/components/site/container';
import { Skeleton } from '@/components/site/skeleton';

/**
 * Loading state for a blog post, mirroring the article layout.
 */
export default function BlogPostLoading() {
  return (
    <Container
      className='pt-8 pb-24 sm:pt-10'
      aria-busy='true'
      aria-label='Loading post'
    >
      <div className='mx-auto max-w-[38rem]'>
        <Skeleton className='h-5 w-28' />
        <div className='mt-6 space-y-4'>
          <Skeleton className='h-4 w-64' />
          <div className='space-y-2'>
            <Skeleton className='h-10 w-full sm:h-12' />
            <Skeleton className='h-10 w-2/3 sm:h-12' />
          </div>
          <div className='space-y-2'>
            <Skeleton className='h-6 w-full' />
            <Skeleton className='h-6 w-4/5' />
          </div>
        </div>
      </div>

      <Skeleton className='mx-auto mt-10 aspect-[16/9] w-full max-w-[38rem] rounded-2xl' />

      <div className='mx-auto mt-10 max-w-[38rem] space-y-6'>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className='space-y-2'>
            <Skeleton className='h-5 w-full' />
            <Skeleton className='h-5 w-full' />
            <Skeleton className='h-5 w-4/5' />
          </div>
        ))}
        <div className='border-rule mt-12 space-y-3 border-t pt-8'>
          <Skeleton className='h-5 w-5' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-3/4' />
        </div>
      </div>

      <div className='border-rule mt-20 border-t pt-10'>
        <Skeleton className='h-3.5 w-24' />
        <Skeleton className='mt-3 h-8 w-52' />
        <div className='mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
          {Array.from({ length: 3 }).map((_, i) => (
            <ArticleCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </Container>
  );
}
