import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CoffeeProps } from '@/lib/contentful/api/props/coffee';
import { Container } from '@/components/site/container';
import { PageHeader } from '@/components/site/page-header';
import { Pagination } from '@/components/site/pagination';
import { Skeleton } from '@/components/site/skeleton';
import { StatePanel } from '@/components/site/state-panel';
import { Tag } from '@/components/site/tag';

interface CoffeeGridProps {
  coffees: CoffeeProps[];
  currentPage: number;
  totalPages: number;
  basePath: string;
  title: string;
}

const INTRO =
  "A history of specialty coffee I've been experimenting with, along with brew recipes and recommendations for fellow coffee nerds.";

export default function CoffeeGrid({
  coffees,
  currentPage,
  totalPages,
  basePath,
  title,
}: CoffeeGridProps) {
  const pageHref = (page: number) =>
    page === 1 ? basePath : `${basePath}/page/${page}`;

  return (
    <Container className='pt-10 pb-24 sm:pt-14'>
      <PageHeader eyebrow='Coffee' title={title} description={INTRO} />
      <div className='mt-10 space-y-10'>
        {coffees.length > 0 ? (
          <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
            {coffees.map((coffee) => {
              const origin = [coffee.country?.name, coffee.region]
                .filter(Boolean)
                .join(' · ');

              return (
                <Link
                  key={coffee.sys.id}
                  href={`/coffee/${coffee.slug}`}
                  className='group border-rule bg-surface hover:border-rule-strong flex flex-col rounded-2xl border p-5 transition-colors sm:p-6'
                >
                  <div className='flex items-start justify-between gap-4'>
                    <div className='min-w-0'>
                      <h2 className='text-h3 text-ink font-semibold break-words'>
                        {coffee.name}
                      </h2>
                      <p className='text-ink-soft mt-1 text-sm'>
                        {coffee.roaster}
                      </p>
                    </div>
                    <ArrowUpRight
                      className='text-ink-muted group-hover:text-ink mt-1 size-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                      aria-hidden='true'
                    />
                  </div>

                  {origin && (
                    <p className='text-meta text-ink-muted mt-4 font-mono uppercase'>
                      {origin}
                    </p>
                  )}

                  {coffee.tastingNotes && coffee.tastingNotes.length > 0 && (
                    <div className='mt-4 flex flex-wrap gap-1.5'>
                      {coffee.tastingNotes.slice(0, 3).map((note) => (
                        <Tag key={note}>{note}</Tag>
                      ))}
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        ) : (
          <StatePanel
            title='No coffees yet'
            description='The collection will grow as new bags are brewed.'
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

/** Loading state with the grid's geometry; the intro is real text. */
export function CoffeeGridSkeleton({ count = 15 }: { count?: number }) {
  return (
    <Container
      className='pt-10 pb-24 sm:pt-14'
      aria-busy='true'
      aria-label='Loading coffees'
    >
      <div className='max-w-4xl'>
        <Skeleton className='h-3.5 w-16' />
        <Skeleton className='mt-4 h-10 w-64 sm:h-12 sm:w-80' />
        <div className='mt-5 max-w-2xl space-y-2'>
          <Skeleton className='h-5 w-full' />
          <Skeleton className='h-5 w-4/5' />
        </div>
      </div>
      <div className='mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className='border-rule bg-surface rounded-2xl border p-5 sm:p-6'
          >
            <Skeleton className='h-6 w-3/4' />
            <Skeleton className='mt-2 h-4 w-1/2' />
            <Skeleton className='mt-5 h-3.5 w-1/3' />
            <div className='mt-4 flex gap-1.5'>
              <Skeleton className='h-6 w-16 rounded-full' />
              <Skeleton className='h-6 w-20 rounded-full' />
              <Skeleton className='h-6 w-14 rounded-full' />
            </div>
          </div>
        ))}
      </div>
      <div className='flex justify-center pt-10'>
        <Skeleton className='h-9 w-36' />
      </div>
    </Container>
  );
}
