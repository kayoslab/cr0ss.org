import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Eyebrow } from './eyebrow';

interface SectionHeaderProps {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  headingLevel?: 2 | 3;
  className?: string;
}

export function SectionHeader({
  id,
  eyebrow,
  title,
  description,
  action,
  headingLevel = 2,
  className,
}: SectionHeaderProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';

  return (
    <div
      className={cn(
        'flex flex-wrap items-end justify-between gap-x-6 gap-y-4',
        className
      )}
    >
      <div className='max-w-2xl'>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <Heading
          id={id}
          className={cn(
            'text-h2 text-ink font-semibold text-balance break-words',
            eyebrow && 'mt-3'
          )}
        >
          {title}
        </Heading>
        {description && (
          <p className='text-ink-soft mt-3 text-base text-pretty'>
            {description}
          </p>
        )}
      </div>
      {action && <div className='shrink-0'>{action}</div>}
    </div>
  );
}
