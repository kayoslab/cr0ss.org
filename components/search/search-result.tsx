'use client';

import { ChevronRight } from 'lucide-react';
import type { AlgoliaHit } from '@/lib/algolia/client';
import { optimizeWithPreset } from '@/lib/contentful/image-utils';
import { Tag } from '@/components/site/tag';
import { cn } from '@/lib/utils';

interface Props {
  hit: AlgoliaHit;
  onClick: (hit: AlgoliaHit) => void;
  isSelected: boolean;
  id?: string;
}

export function SearchResult({ hit, onClick, isSelected, id }: Props) {
  const thumbnailUrl = hit.image
    ? optimizeWithPreset(hit.image, 'searchThumbnail')
    : null;

  return (
    <button
      id={id}
      type='button'
      role='option'
      aria-selected={isSelected}
      onClick={() => onClick(hit)}
      className={cn(
        'flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
        isSelected ? 'bg-surface-2' : 'hover:bg-surface-2/70'
      )}
    >
      {thumbnailUrl && (
        <div className='bg-surface-2 shrink-0 overflow-hidden rounded-lg'>
          {/* Fixed-size Contentful thumbnail; a plain img keeps next/image out of this client island. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnailUrl}
            alt=''
            width={48}
            height={36}
            loading='lazy'
            decoding='async'
            className='h-10 w-12 object-cover'
          />
        </div>
      )}

      <div className='min-w-0 flex-1'>
        <div className='text-ink truncate text-sm font-medium'>{hit.title}</div>
        {hit.summary && (
          <div className='text-ink-soft mt-0.5 line-clamp-1 text-xs'>
            {hit.summary}
          </div>
        )}
        {hit.categories && hit.categories.length > 0 && (
          <div className='mt-1.5 flex flex-wrap items-center gap-1'>
            {hit.categories.slice(0, 2).map((category) => (
              <Tag key={category} className='px-2 py-0.5 text-[10px]'>
                {category}
              </Tag>
            ))}
            {hit.categories.length > 2 && (
              <span className='text-ink-muted text-[11px]'>
                +{hit.categories.length - 2}
              </span>
            )}
          </div>
        )}
      </div>

      <ChevronRight
        className={cn(
          'mt-0.5 size-4 shrink-0',
          isSelected ? 'text-ink' : 'text-ink-muted'
        )}
        aria-hidden='true'
      />
    </button>
  );
}
