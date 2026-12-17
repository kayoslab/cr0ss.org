import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import Markdown from 'react-markdown';
import { CoffeeProps } from '@/lib/contentful/api/props/coffee';
import { CountryProps } from '@/lib/contentful/api/props/country';
import MapClient from '@/components/map.client';
import { compactSvgPath } from '@/lib/map/projection';
import { ContentfulImage } from '@/components/ui/contentful-image';
import { optimizeWithPreset } from '@/lib/contentful/image-utils';
import { BackLink } from '@/components/site/back-link';
import { Container } from '@/components/site/container';
import { Prose } from '@/components/site/prose';
import { Tag } from '@/components/site/tag';
import { cn } from '@/lib/utils';

interface CoffeeDetailProps {
  coffee: CoffeeProps;
  originCountry: CountryProps | null;
}

export default function CoffeeDetail({
  coffee,
  originCountry,
}: CoffeeDetailProps) {
  // The base map is a shared asset; only the origin country is shaded here.
  const highlighted = originCountry?.data?.path
    ? [{ id: originCountry.id, path: compactSvgPath(originCountry.data.path) }]
    : [];

  const detailRows: { label: string; value: string }[] = [];
  if (coffee.farmer) detailRows.push({ label: 'Farmer', value: coffee.farmer });
  if (coffee.farm) detailRows.push({ label: 'Farm', value: coffee.farm });
  if (coffee.process)
    detailRows.push({ label: 'Process', value: coffee.process });
  if (coffee.variety)
    detailRows.push({ label: 'Variety', value: coffee.variety });
  if (coffee.scaScore != null)
    detailRows.push({ label: 'SCA score', value: `${coffee.scaScore}/100` });
  if (coffee.decaffeinated !== null && coffee.decaffeinated !== undefined) {
    detailRows.push({
      label: 'Caffeine',
      value: coffee.decaffeinated ? 'Decaffeinated' : 'Caffeinated',
    });
  }

  const hasMainContent = Boolean(originCountry || coffee.brewingRecipe);

  const sidebar: ReactNode = (
    <>
      {coffee.photo?.url && (
        <div className='border-rule bg-surface-2 overflow-hidden rounded-2xl border'>
          <ContentfulImage
            src={optimizeWithPreset(coffee.photo.url, 'gridThumbnail')}
            alt={coffee.photo.title || coffee.name}
            width={0}
            height={0}
            sizes='(max-width: 1024px) 100vw, 352px'
            style={{ width: '100%', height: 'auto' }}
            className='aspect-[4/3] w-full object-cover'
          />
        </div>
      )}

      {detailRows.length > 0 && (
        <div className='border-rule bg-surface rounded-2xl border p-5 sm:p-6'>
          <h2 className='text-h3 text-ink font-semibold'>Details</h2>
          <dl className='mt-4 space-y-3 text-sm'>
            {detailRows.map((row, index) => (
              <div
                key={row.label}
                className={cn(
                  'flex items-start justify-between gap-4',
                  index < detailRows.length - 1 && 'border-rule border-b pb-3'
                )}
              >
                <dt className='text-ink-muted'>{row.label}</dt>
                <dd className='text-ink text-right font-medium'>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {coffee.tastingNotes && coffee.tastingNotes.length > 0 && (
        <div className='border-rule bg-surface rounded-2xl border p-5 sm:p-6'>
          <h2 className='text-h3 text-ink font-semibold'>Tasting notes</h2>
          <div className='mt-4 flex flex-wrap gap-2'>
            {coffee.tastingNotes.map((note) => (
              <Tag key={note}>{note}</Tag>
            ))}
          </div>
        </div>
      )}
    </>
  );

  return (
    <Container className='pt-8 pb-24 sm:pt-10'>
      <BackLink href='/coffee'>Coffee collection</BackLink>

      <header className='mt-6'>
        <h1 className='text-h1 text-ink font-semibold text-balance break-words'>
          {coffee.name}
        </h1>
        <div className='text-lead text-ink-soft mt-3 flex flex-wrap items-center gap-2'>
          <p>{coffee.roaster}</p>
          {coffee.url && (
            <a
              href={coffee.url}
              target='_blank'
              rel='noopener noreferrer'
              className='text-ink-muted hover:bg-surface hover:text-ink inline-flex size-9 items-center justify-center rounded-full transition-colors'
              aria-label={`Visit ${coffee.roaster} website`}
            >
              <ArrowUpRight className='size-4' aria-hidden='true' />
              <span className='sr-only'>(opens in new tab)</span>
            </a>
          )}
        </div>
      </header>

      <div
        className={cn(
          'mt-10 grid gap-8 lg:items-start',
          hasMainContent && 'lg:grid-cols-[minmax(0,1fr)_22rem]'
        )}
      >
        {hasMainContent && (
          <div className='min-w-0 space-y-6'>
            {originCountry && (
              <section
                aria-labelledby='origin-heading'
                className='border-rule bg-surface overflow-hidden rounded-2xl border'
              >
                {/* The heading sits inside the card, as in the sidebar's cards,
                    so both columns start on the same line. */}
                <h2
                  id='origin-heading'
                  className='text-h3 text-ink px-5 pt-5 font-semibold sm:px-6 sm:pt-6'
                >
                  Origin
                </h2>
                {highlighted.length > 0 ? (
                  <>
                    <div className='p-3 sm:p-4'>
                      <MapClient
                        lat={0}
                        lon={0}
                        highlighted={highlighted}
                        showLocation={false}
                        className='h-auto w-full'
                      />
                    </div>
                    <div className='border-rule border-t px-5 py-4 sm:px-6'>
                      <p className='text-meta text-ink-muted font-mono uppercase'>
                        Origin country
                      </p>
                      <p className='text-ink mt-1 text-lg font-medium'>
                        {originCountry.name}
                      </p>
                      {coffee.region && (
                        <p className='text-ink-soft text-sm'>{coffee.region}</p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className='px-5 pt-4 pb-5 sm:px-6 sm:pb-6'>
                    <p className='text-ink text-lg font-medium'>
                      {originCountry.name}
                    </p>
                    {coffee.region && (
                      <p className='text-ink-soft mt-1 text-sm'>
                        {coffee.region}
                      </p>
                    )}
                  </div>
                )}
              </section>
            )}

            {coffee.brewingRecipe && (
              <section
                aria-labelledby='recipe-heading'
                className='border-rule bg-surface rounded-2xl border p-5 sm:p-6'
              >
                <h2
                  id='recipe-heading'
                  className='text-h3 text-ink font-semibold'
                >
                  Brewing recipe
                </h2>
                <Prose size='sm' className='mt-4 max-w-none'>
                  <Markdown
                    components={{
                      h1: ({ children }) => <h3>{children}</h3>,
                      h2: ({ children }) => <h4>{children}</h4>,
                      h3: ({ children }) => <h5>{children}</h5>,
                    }}
                  >
                    {coffee.brewingRecipe}
                  </Markdown>
                </Prose>
              </section>
            )}
          </div>
        )}

        <aside
          className={cn(
            'space-y-6',
            !hasMainContent && 'grid gap-6 space-y-0 md:grid-cols-2'
          )}
        >
          {sidebar}
        </aside>
      </div>
    </Container>
  );
}
