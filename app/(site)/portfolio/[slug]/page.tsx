import type { Metadata } from 'next';
import { ContentfulImage } from '@/components/ui/contentful-image';
import { Lightbox } from '@/components/ui/lightbox';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { GitHubIcon } from '@/components/social-icons';
import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { getAllProjects, getProject } from '@/lib/contentful/api/portfolio';
import type { PortfolioProps } from '@/lib/contentful/api/props/portfolio';
import {
  createRichTextOptions,
  PAGE_STYLES,
} from '@/lib/contentful/rich-text-renderer';
import { optimizeContentfulImage } from '@/lib/contentful/image-utils';
import { getRichTextWordCount } from '@/lib/contentful/rich-text-metrics';
import { BackLink } from '@/components/site/back-link';
import { buttonStyles } from '@/components/site/button-link';
import { Container } from '@/components/site/container';
import { Prose } from '@/components/site/prose';
import { ReadingMeasure, ReadingShell } from '@/components/site/reading-shell';
import { SectionHeader } from '@/components/site/section-header';
import { Skeleton } from '@/components/site/skeleton';
import {
  ProjectCard,
  ProjectCardSkeleton,
} from '@/components/portfolio/project-card';

export async function generateStaticParams() {
  const { items } = await getAllProjects();
  return items.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return { title: 'Project not found' };
  return {
    title: `${project.title}`,
    description: project.summary,
  };
}

function projectYear(project: PortfolioProps) {
  const date = new Date(project.sys.firstPublishedAt);
  return Number.isNaN(date.getTime()) ? null : String(date.getFullYear());
}

function projectType(project: PortfolioProps) {
  return project.url?.startsWith('/') ? 'Site feature' : 'Project';
}

function projectImageSrc(project: PortfolioProps) {
  const url = project.heroImage?.url;
  if (!url) return null;
  if (url.includes('.svg')) return url;
  return optimizeContentfulImage(url, {
    width: 1600,
    quality: 85,
    format: 'webp',
  });
}

function projectActionLabel(url: string) {
  if (url === '/coffee') return 'Browse coffee journal';
  if (url === '/dashboard') return 'Open dashboard';
  if (url.startsWith('/')) return 'Open project';
  return 'Visit project';
}

function getOtherProjects(items: PortfolioProps[], slug: string) {
  const index = items.findIndex((project) => project.slug === slug);
  if (index === -1) return items.slice(0, 2);
  return [...items.slice(index + 1), ...items.slice(0, index)].slice(0, 2);
}

async function ProjectContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [project, allProjects] = await Promise.all([
    getProject(slug),
    getAllProjects(),
  ]);
  if (!project) notFound();

  const year = projectYear(project);
  const type = projectType(project);
  const openSource = Boolean(project.githubUrl);
  const hero = project.heroImage;
  const imageSrc = projectImageSrc(project);
  const ratio = hero?.width && hero?.height ? hero.width / hero.height : null;
  const isSquare = ratio !== null && ratio <= 1.1;
  const alt = hero?.description || `${project.title} preview`;
  const hasDescription = getRichTextWordCount(project.description?.json) > 0;
  const others = getOtherProjects(allProjects.items, project.slug);

  const isExternalUrl = Boolean(project.url?.startsWith('http'));

  return (
    <article>
      <Container className='pt-8 pb-24 sm:pt-10'>
        <ReadingShell>
          <BackLink href='/portfolio'>Portfolio</BackLink>

          <header className='mt-6'>
            <div className='text-meta text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-1 font-mono uppercase'>
              <span>{type}</span>
              {year && (
                <>
                  <span aria-hidden='true' className='text-ink-muted/60'>
                    ·
                  </span>
                  <span>{year}</span>
                </>
              )}
              {openSource && (
                <>
                  <span aria-hidden='true' className='text-ink-muted/60'>
                    ·
                  </span>
                  <span>Open source</span>
                </>
              )}
            </div>
            <h1 className='text-h1 text-ink mt-4 font-semibold text-balance break-words'>
              {project.title}
            </h1>
            <p className='text-lead text-ink-soft max-w-measure mt-4 text-pretty'>
              {project.summary}
            </p>
          </header>

          {(project.url || project.githubUrl) && (
            <div className='mt-6 flex flex-wrap gap-3'>
              {project.url && (
                <a
                  href={project.url}
                  target={isExternalUrl ? '_blank' : undefined}
                  rel={isExternalUrl ? 'noopener noreferrer' : undefined}
                  className={buttonStyles({ variant: 'primary', size: 'md' })}
                >
                  {projectActionLabel(project.url)}
                  <ArrowUpRight className='size-4' aria-hidden='true' />
                  {isExternalUrl && (
                    <span className='sr-only'>(opens in new tab)</span>
                  )}
                </a>
              )}
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className={buttonStyles({ variant: 'secondary', size: 'md' })}
                >
                  <GitHubIcon className='size-4' />
                  View on GitHub
                  <span className='sr-only'>(opens in new tab)</span>
                </a>
              )}
            </div>
          )}

          <dl className='border-rule mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-y py-4 sm:grid-cols-3'>
            <div>
              <dt className='text-meta text-ink-muted font-mono uppercase'>
                Year
              </dt>
              <dd className='text-ink mt-1 text-sm'>{year ?? '—'}</dd>
            </div>
            <div>
              <dt className='text-meta text-ink-muted font-mono uppercase'>
                Type
              </dt>
              <dd className='text-ink mt-1 text-sm'>{type}</dd>
            </div>
            <div>
              <dt className='text-meta text-ink-muted font-mono uppercase'>
                Source
              </dt>
              <dd className='text-ink mt-1 text-sm'>
                {openSource ? 'Open source' : 'Independent'}
              </dd>
            </div>
          </dl>

          {imageSrc && hero && (
            <div
              className={
                isSquare
                  ? 'border-rule bg-surface-2 mx-auto mt-8 max-w-[32rem] overflow-hidden rounded-2xl border'
                  : 'border-rule bg-surface-2 mt-8 overflow-hidden rounded-2xl border'
              }
            >
              <Lightbox src={imageSrc} alt={alt}>
                <ContentfulImage
                  src={imageSrc}
                  alt={alt}
                  width={hero.width ?? 0}
                  height={hero.height ?? 0}
                  className='h-auto w-full object-contain'
                  sizes={
                    isSquare
                      ? '(max-width: 767px) calc(100vw - 40px), 512px'
                      : '(max-width: 767px) calc(100vw - 40px), 896px'
                  }
                  style={{ width: '100%', height: 'auto' }}
                  priority={true}
                  fetchPriority='high'
                />
              </Lightbox>
            </div>
          )}

          {hasDescription && (
            <ReadingMeasure className='mx-auto mt-10'>
              <Prose size='lg'>
                {documentToReactComponents(
                  project.description!.json,
                  createRichTextOptions(
                    project.description!.links,
                    PAGE_STYLES,
                    {
                      headingOffset: 1,
                    }
                  )
                )}
              </Prose>
            </ReadingMeasure>
          )}

          {others.length > 0 && (
            <section
              aria-labelledby='more-work-heading'
              className='border-rule mt-16 border-t pt-10'
            >
              <SectionHeader
                id='more-work-heading'
                eyebrow='Portfolio'
                title='More work'
              />
              <div className='mt-8 grid gap-6 sm:grid-cols-2'>
                {others.map((other) => (
                  <ProjectCard
                    key={other.slug}
                    project={other}
                    headingLevel={3}
                  />
                ))}
              </div>
            </section>
          )}
        </ReadingShell>
      </Container>
    </article>
  );
}

function ContentLoading() {
  return (
    <Container
      className='pt-8 pb-24 sm:pt-10'
      aria-busy='true'
      aria-label='Loading project'
    >
      <ReadingShell>
        <Skeleton className='h-5 w-24' />
        <Skeleton className='mt-6 h-4 w-40' />
        <Skeleton className='mt-4 h-10 w-3/4 sm:h-12' />
        <div className='max-w-measure mt-4 space-y-2'>
          <Skeleton className='h-7 w-full' />
          <Skeleton className='h-7 w-5/6' />
        </div>
        <div className='mt-6 flex flex-wrap gap-3'>
          <Skeleton className='h-11 w-36 rounded-full' />
          <Skeleton className='h-11 w-40 rounded-full' />
        </div>
        <div className='border-rule mt-8 grid grid-cols-2 gap-6 border-y py-4 sm:grid-cols-3'>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className='space-y-2'>
              <Skeleton className='h-3.5 w-16' />
              <Skeleton className='h-5 w-24' />
            </div>
          ))}
        </div>
        <Skeleton className='mt-8 aspect-[3/2] w-full rounded-2xl' />
        <ReadingMeasure className='mx-auto mt-10 space-y-6'>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className='space-y-2'>
              <Skeleton className='h-5 w-full' />
              <Skeleton className='h-5 w-full' />
              <Skeleton className='h-5 w-3/4' />
            </div>
          ))}
        </ReadingMeasure>
        <div className='border-rule mt-16 border-t pt-10'>
          <Skeleton className='h-3.5 w-20' />
          <Skeleton className='mt-3 h-8 w-40' />
          <div className='mt-8 grid gap-6 sm:grid-cols-2'>
            {Array.from({ length: 2 }).map((_, i) => (
              <ProjectCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </ReadingShell>
    </Container>
  );
}

export default function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<ContentLoading />}>
      <ProjectContent params={params} />
    </Suspense>
  );
}
