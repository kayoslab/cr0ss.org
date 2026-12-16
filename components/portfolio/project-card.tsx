import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { ContentfulImage } from '@/components/ui/contentful-image';
import type { PortfolioProps } from '@/lib/contentful/api/props/portfolio';
import { optimizeContentfulImage } from '@/lib/contentful/image-utils';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/site/skeleton';

function projectType(project: PortfolioProps) {
  return project.url?.startsWith('/') ? 'Site feature' : 'Project';
}

function projectYear(project: PortfolioProps) {
  const date = new Date(project.sys.firstPublishedAt);
  return Number.isNaN(date.getTime()) ? null : String(date.getFullYear());
}

function projectImageSrc(project: PortfolioProps, width: number) {
  const url = project.heroImage?.url;
  if (!url) return null;
  if (url.includes('.svg')) return url;
  return optimizeContentfulImage(url, { width, quality: 70, format: 'webp' });
}

function prefersContainedImage(project: PortfolioProps) {
  const hero = project.heroImage;
  if (!hero?.url) return false;
  if (hero.url.includes('.svg')) return true;
  if (!hero.width || !hero.height) return false;
  const ratio = hero.width / hero.height;
  return ratio >= 2.2 || ratio <= 1.1;
}

interface ProjectCardProps {
  project: PortfolioProps;
  headingLevel?: 2 | 3;
  eager?: boolean;
  priority?: boolean;
  className?: string;
}

export function ProjectCard({
  project,
  headingLevel = 3,
  eager = false,
  priority = false,
  className,
}: ProjectCardProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const year = projectYear(project);
  const type = projectType(project);
  const openSource = Boolean(project.githubUrl);
  const imageSrc = projectImageSrc(project, 800);
  const contain = prefersContainedImage(project);
  const meta = [year, type, openSource ? 'Open source' : null].filter(Boolean);

  return (
    <article className={cn('h-full', className)}>
      <Link
        href={`/portfolio/${project.slug}`}
        className='group border-rule bg-surface hover:border-ink/25 focus-visible:outline-focus flex h-full flex-col overflow-hidden rounded-2xl border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2'
      >
        <div className='bg-surface-2 relative aspect-[16/9] overflow-hidden'>
          {imageSrc ? (
            <ContentfulImage
              alt=''
              src={imageSrc}
              width={project.heroImage?.width ?? 800}
              height={project.heroImage?.height ?? 450}
              sizes='(max-width: 767px) calc(100vw - 40px), (max-width: 1023px) 50vw, 400px'
              className={cn(
                'h-full w-full transition-transform duration-500 group-hover:scale-[1.02]',
                contain ? 'object-contain p-4' : 'object-cover'
              )}
              loading={eager || priority ? 'eager' : undefined}
              fetchPriority={eager || priority ? 'high' : undefined}
            />
          ) : (
            <div
              className='flex h-full w-full items-center justify-center'
              aria-hidden='true'
            >
              <span className='text-display text-ink/10 font-semibold select-none'>
                {project.title.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
        </div>
        <div className='flex flex-1 flex-col p-5 sm:p-6'>
          {meta.length > 0 && (
            <div className='text-meta text-ink-muted flex flex-wrap items-center gap-x-2 gap-y-1 font-mono uppercase'>
              {meta.map((item, index) => (
                <span key={item} className='inline-flex items-center gap-x-2'>
                  {index > 0 && (
                    <span aria-hidden='true' className='text-ink-muted/60'>
                      /
                    </span>
                  )}
                  {item}
                </span>
              ))}
            </div>
          )}
          <Heading className='text-h3 text-ink mt-3 font-semibold text-balance break-words'>
            {project.title}
          </Heading>
          <p className='text-ink-soft mt-2 line-clamp-3 text-sm leading-relaxed text-pretty'>
            {project.summary}
          </p>
          <span className='text-ink mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium'>
            View project
            <ArrowUpRight
              className='size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
              aria-hidden='true'
            />
          </span>
        </div>
      </Link>
    </article>
  );
}

export function ProjectCardSkeleton() {
  return (
    <div className='border-rule bg-surface flex h-full flex-col overflow-hidden rounded-2xl border'>
      <Skeleton className='aspect-[16/9] w-full rounded-none' />
      <div className='flex flex-1 flex-col p-5 sm:p-6'>
        <Skeleton className='h-3.5 w-32' />
        <Skeleton className='mt-4 h-6 w-3/4' />
        <div className='mt-3 space-y-1.5'>
          <Skeleton className='h-4 w-full' />
          <Skeleton className='h-4 w-4/5' />
        </div>
        <Skeleton className='mt-6 h-4 w-28' />
      </div>
    </div>
  );
}
