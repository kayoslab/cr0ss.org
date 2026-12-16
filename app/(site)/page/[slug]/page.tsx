import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getAllPages, getPage } from '@/lib/contentful/api/page';
import { PageProps } from '@/lib/contentful/api/props/page';
import { Page } from '@/components/page/page';
import { createPageMetadata } from '@/lib/metadata';
import type { Metadata } from 'next';
import { Container } from '@/components/site/container';
import { ReadingMeasure, ReadingShell } from '@/components/site/reading-shell';
import { Skeleton } from '@/components/site/skeleton';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // `await params` stays outside the try: during the PPR fallback prerender
  // it rejects with Next's interrupt signal, which must propagate rather
  // than be caught and logged as an error.
  const { slug } = await params;
  try {
    const page = (await getPage(slug)) as unknown as PageProps;
    if (!page) {
      return {
        title: 'Page Not Found',
        description: 'The requested page could not be found',
        robots: { index: false, follow: false },
      };
    }

    return createPageMetadata({
      title: page.title,
      description: `${page.title} - Personal page on cr0ss.org`,
      slug: page.slug,
      heroImageUrl: page.heroImage?.url,
    });
  } catch (error) {
    console.error('Error generating page metadata:', error);
    return {
      title: 'Page Error',
      description: 'Error loading page',
    };
  }
}

// At build time, fetch all slugs to build the blog pages so they are static and cached
export async function generateStaticParams() {
  const allPages = await getAllPages();
  return (allPages as unknown as PageProps[])?.map((page: PageProps) => ({
    slug: page.slug,
  }));
}

async function PageBody({ params }: Props) {
  const { slug } = await params;
  const page = (await getPage(slug)) as unknown as PageProps;

  if (!page) {
    notFound();
  }

  return <Page page={page} />;
}

function ContentLoading() {
  return (
    <Container
      className='pt-8 pb-24 sm:pt-10'
      aria-busy='true'
      aria-label='Loading page'
    >
      <ReadingShell>
        <div className='max-w-4xl'>
          <Skeleton className='h-10 w-56 sm:h-12' />
        </div>
        <div className='mt-10 grid gap-8 lg:grid-cols-[minmax(0,15rem)_minmax(0,38rem)] lg:gap-12'>
          <Skeleton className='mx-auto aspect-square w-full max-w-xs rounded-2xl lg:mx-0 lg:max-w-none' />
          <ReadingMeasure className='space-y-4'>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className='space-y-2'>
                <Skeleton className='h-5 w-full' />
                <Skeleton className='h-5 w-full' />
                <Skeleton className='h-5 w-4/5' />
              </div>
            ))}
          </ReadingMeasure>
        </div>
      </ReadingShell>
    </Container>
  );
}

export default function PageContent({ params }: Props) {
  return (
    <Suspense fallback={<ContentLoading />}>
      <PageBody params={params} />
    </Suspense>
  );
}
