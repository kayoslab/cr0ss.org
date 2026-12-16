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
import { Prose } from '@/components/site/prose';

export const Page = ({ page }: { page: PageProps }) => {
  const hasHero = Boolean(page.heroImage?.url);

  return (
    <Container className='pt-10 pb-24 sm:pt-14'>
      <PageHeader title={page.title} />
      <div className='mt-10 grid gap-8 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]'>
        {page.heroImage?.url && (
          <ContentfulImage
            alt={page.title}
            className='border-rule bg-surface-2 mx-auto aspect-square w-full max-w-xs self-start overflow-hidden rounded-2xl border object-cover md:mx-0 md:max-w-none'
            src={optimizeWithPreset(page.heroImage.url, 'pageHero')}
            width={0}
            height={0}
            sizes='(max-width: 767px) 320px, (max-width: 1023px) 288px, (max-width: 1279px) 320px, 384px'
            style={{ width: '100%', height: 'auto' }}
            priority={true}
            fetchPriority='high'
          />
        )}
        <div className={hasHero ? 'min-w-0' : 'min-w-0 md:col-span-2'}>
          <Prose size='lg' className={hasHero ? 'max-w-none' : 'max-w-[44rem]'}>
            {documentToReactComponents(
              page.details.json,
              createRichTextOptions(page.details.links, PAGE_STYLES, {
                enableCodeSnippets: false,
                headingOffset: 1,
              })
            )}
          </Prose>
        </div>
      </div>
    </Container>
  );
};
