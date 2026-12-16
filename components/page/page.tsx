import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { ContentfulImage } from '@/components/ui/contentful-image';
import { PageProps } from '@/lib/contentful/api/props/page';
import {
  createRichTextOptions,
  PAGE_STYLES,
} from '@/lib/contentful/rich-text-renderer';
import { optimizeWithPreset } from '@/lib/contentful/image-utils';

export const Page = ({ page }: { page: PageProps }) => {
  const hasHero = Boolean(page.heroImage?.url);

  return (
    <section className='mx-auto w-full max-w-7xl'>
      <div className='space-y-12 px-4 md:px-6'>
        <div className='space-y-4'>
          <h1 className='text-4xl font-bold tracking-tighter sm:text-5xl'>
            {page.title}
          </h1>
        </div>
        <div className='grid gap-8 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]'>
          {page.heroImage?.url && (
            <ContentfulImage
              alt={page.title}
              className='mx-auto aspect-square w-full max-w-xs self-start overflow-hidden rounded-xl object-cover md:mx-0 md:max-w-none'
              src={optimizeWithPreset(page.heroImage.url, 'pageHero')}
              width={0}
              height={0}
              sizes='(max-width: 767px) 320px, (max-width: 1023px) 288px, (max-width: 1279px) 320px, 384px'
              style={{ width: '100%', height: 'auto' }}
              priority={true}
              fetchPriority='high'
            />
          )}
          <div
            className={`space-y-4 md:space-y-6 ${hasHero ? '' : 'md:col-span-2'}`}
          >
            <div className='space-y-2'>
              <div className='prose prose-lg max-w-full text-zinc-500 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed'>
                {documentToReactComponents(
                  page.details.json,
                  createRichTextOptions(page.details.links, PAGE_STYLES, {
                    enableCodeSnippets: false,
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
