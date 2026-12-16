import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { PortfolioProps } from '@/lib/contentful/api/props/portfolio';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/site/skeleton';

interface ProjectCardProps {
  project: PortfolioProps;
  headingLevel?: 2 | 3;
  className?: string;
}

export function ProjectCard({
  project,
  headingLevel = 3,
  className,
}: ProjectCardProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';

  return (
    <article className={cn('h-full', className)}>
      <Link
        href={`/portfolio/${project.slug}`}
        className='group border-rule bg-surface hover:border-rule-strong flex h-full flex-col rounded-2xl border p-6 transition-colors'
      >
        <div className='flex items-start justify-between gap-4'>
          <Heading className='text-h3 text-ink font-semibold break-words'>
            {project.title}
          </Heading>
          <ArrowUpRight
            className='text-ink-muted group-hover:text-ink mt-1 size-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
            aria-hidden='true'
          />
        </div>
        <p className='text-ink-soft mt-2 text-sm leading-relaxed text-pretty'>
          {project.summary}
        </p>
      </Link>
    </article>
  );
}

export function ProjectCardSkeleton() {
  return (
    <div className='border-rule bg-surface flex h-full flex-col rounded-2xl border p-6'>
      <div className='flex items-start justify-between gap-4'>
        <Skeleton className='h-6 w-2/3' />
        <Skeleton className='size-5 rounded-full' />
      </div>
      <div className='mt-3 space-y-1.5'>
        <Skeleton className='h-4 w-full' />
        <Skeleton className='h-4 w-4/5' />
      </div>
    </div>
  );
}
