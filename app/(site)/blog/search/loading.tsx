import { Container } from '@/components/site/container';
import { Skeleton } from '@/components/site/skeleton';

/**
 * Loading skeleton for the search results page, mirroring the listing
 * header, visible search form and compact result rows.
 */
export default function BlogSearchLoading() {
  return (
    <Container
      className='pt-8 pb-24 sm:pt-10'
      aria-busy='true'
      aria-label='Loading search results'
    >
      <div className='max-w-frame'>
        <Skeleton className='h-5 w-24' />
        <Skeleton className='mt-6 h-3.5 w-20' />
        <Skeleton className='mt-4 h-10 w-40 sm:h-12' />
        <Skeleton className='mt-5 h-6 w-full max-w-2xl' />
        <div className='mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row'>
          <Skeleton className='h-11 w-full rounded-full' />
          <Skeleton className='h-11 w-28 rounded-full' />
        </div>
      </div>
      <div className='max-w-frame mt-8 space-y-3'>
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className='border-rule flex gap-4 rounded-2xl border p-3 sm:gap-5 sm:p-4'
          >
            <Skeleton className='h-20 w-24 shrink-0 rounded-xl sm:w-28' />
            <div className='flex-1 space-y-2'>
              <Skeleton className='h-3.5 w-40' />
              <Skeleton className='h-6 w-3/4' />
              <Skeleton className='h-4 w-full' />
            </div>
          </div>
        ))}
      </div>
    </Container>
  );
}
