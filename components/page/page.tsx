import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { ContentfulImage } from '@/components/ui/contentful-image';
import { PageProps } from '@/lib/contentful/api/props/page';
import {
  createRichTextOptions,
  PAGE_STYLES,
} from '@/lib/contentful/rich-text-renderer';
import { optimizeWithPreset } from '@/lib/contentful/image-utils';
import { Container } from '@/components/site/container';
import { PageHeader } from '@/components/site/page-header';
import { ReadingMeasure, ReadingShell } from '@/components/site/reading-shell';
import { Prose } from '@/components/site/prose';

export const Page = ({ page }: { page: PageProps }) => {
  const hasHero = Boolean(page.heroImage?.url);

  return (
    <Container className='pt-8 pb-24 sm:pt-10'>
      <ReadingShell>
        <PageHeader title={page.title} />
        <div
          className={
            hasHero
              ? 'mt-10 grid gap-8 lg:grid-cols-[minmax(0,15rem)_minmax(0,38rem)] lg:gap-12'
              : 'mt-10'
          }
        >
          {page.heroImage?.url && (
            <ContentfulImage
              alt={page.title}
              className='border-rule bg-surface-2 mx-auto aspect-square w-full max-w-xs self-start overflow-hidden rounded-2xl border object-cover lg:mx-0 lg:max-w-none'
              src={optimizeWithPreset(page.heroImage.url, 'pageHero')}
              width={0}
              height={0}
              sizes='(max-width: 1023px) 320px, 240px'
              style={{ width: '100%', height: 'auto' }}
              priority={true}
              fetchPriority='high'
            />
          )}
          <ReadingMeasure className={hasHero ? undefined : 'mx-auto'}>
            <Prose size='lg'>
              {documentToReactComponents(
                page.details.json,
                createRichTextOptions(page.details.links, PAGE_STYLES, {
                  enableCodeSnippets: false,
                  headingOffset: 1,
                })
              )}
            </Prose>
          </ReadingMeasure>
        </div>
      </ReadingShell>
    </Container>
  );
};
