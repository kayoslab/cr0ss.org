import type { Metadata } from 'next';
import { ContentfulImage } from '@/components/ui/contentful-image';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { GitHubIcon } from '@/components/social-icons';
import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { getAllProjects, getProject } from '@/lib/contentful/api/portfolio';
import {
  createRichTextOptions,
  PAGE_STYLES,
} from '@/lib/contentful/rich-text-renderer';
import { BackLink } from '@/components/site/back-link';
import { buttonStyles } from '@/components/site/button-link';
import { Container } from '@/components/site/container';
import { Prose } from '@/components/site/prose';
import { Skeleton } from '@/components/site/skeleton';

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

async function ProjectContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) notFound();

  const isExternal = Boolean(project.external);

  return (
    <Container className='max-w-2xl pt-8 pb-24 sm:pt-10'>
      <BackLink href='/portfolio'>Portfolio</BackLink>

      <header className='mt-6'>
        <h1 className='text-h1 text-ink font-semibold text-balance break-words'>
          {project.title}
        </h1>
        <p className='text-lead text-ink-soft mt-4 text-pretty'>
          {project.summary}
        </p>
      </header>

      {project.heroImage?.url && (
        <ContentfulImage
          src={project.heroImage.url}
          alt={project.heroImage.title || project.title}
          width={0}
          height={0}
          className='border-rule bg-surface-2 mt-8 aspect-[16/9] w-full rounded-2xl border object-cover'
          sizes='(max-width: 639px) calc(100vw - 40px), (max-width: 671px) calc(100vw - 48px), (max-width: 1023px) 624px, 608px'
          style={{ width: '100%', height: 'auto' }}
          priority={true}
          fetchPriority='high'
        />
      )}

      {(project.url || project.githubUrl) && (
        <div className='mt-6 flex flex-wrap gap-3'>
          {project.url && (
            <a
              href={project.url}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              className={buttonStyles({ variant: 'secondary', size: 'sm' })}
            >
              Visit project
              <ArrowUpRight className='size-4' aria-hidden='true' />
              {isExternal && (
                <span className='sr-only'>(opens in new tab)</span>
              )}
            </a>
          )}
          {project.githubUrl && (
            <a
              href={project.githubUrl}
              target='_blank'
              rel='noopener noreferrer'
              className={buttonStyles({ variant: 'secondary', size: 'sm' })}
            >
              <GitHubIcon className='size-4' />
              View on GitHub
              <span className='sr-only'>(opens in new tab)</span>
            </a>
          )}
        </div>
      )}

      {project.description?.json && (
        <Prose size='lg' className='mt-8'>
          {documentToReactComponents(
            project.description.json,
            createRichTextOptions(project.description.links, PAGE_STYLES, {
              headingOffset: 1,
            })
          )}
        </Prose>
      )}
    </Container>
  );
}

function ContentLoading() {
  return (
    <Container
      className='max-w-2xl pt-8 pb-24 sm:pt-10'
      aria-busy='true'
      aria-label='Loading project'
    >
      <Skeleton className='h-5 w-24' />
      <Skeleton className='mt-6 h-10 w-3/4 sm:h-12' />
      <div className='mt-4 space-y-2'>
        <Skeleton className='h-7 w-full' />
        <Skeleton className='h-7 w-5/6' />
      </div>
      <Skeleton className='mt-8 aspect-[16/9] w-full rounded-2xl' />
      <div className='mt-6 flex flex-wrap gap-3'>
        <Skeleton className='h-9 w-32 rounded-full' />
        <Skeleton className='h-9 w-36 rounded-full' />
      </div>
      <div className='mt-8 space-y-6'>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className='space-y-2'>
            <Skeleton className='h-5 w-full' />
            <Skeleton className='h-5 w-full' />
            <Skeleton className='h-5 w-3/4' />
          </div>
        ))}
      </div>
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
