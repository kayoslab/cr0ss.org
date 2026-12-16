import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import Link from 'next/link';
import { Quote } from 'lucide-react';
import { ContentfulImage } from '@/components/ui/contentful-image';
import { Lightbox } from '@/components/ui/lightbox';
import { BlogProps } from '@/lib/contentful/api/props/blog';
import { CategoryProps } from '@/lib/contentful/api/props/category';
import {
  createRichTextOptions,
  BLOG_ARTICLE_STYLES,
} from '@/lib/contentful/rich-text-renderer';
import { optimizeWithPreset } from '@/lib/contentful/image-utils';
import {
  RecommendationCard,
  toCardPost,
} from '@/components/blog/recommendation-card';
import { BackLink } from '@/components/site/back-link';
import { Container } from '@/components/site/container';
import { Prose } from '@/components/site/prose';
import { SectionHeader } from '@/components/site/section-header';
import { tagStyles } from '@/components/site/tag';
import { cn } from '@/lib/utils';
import { SITE_AUTHOR } from '@/lib/constants';

export const Blog = ({
  blog,
  recommendations,
}: {
  blog: BlogProps;
  recommendations: BlogProps[];
}) => {
  const publishDate = new Date(blog.sys.firstPublishedAt).toLocaleDateString(
    'en-US',
    {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }
  );

  const categories = blog.categoriesCollection?.items ?? [];

  return (
    <article>
      <Container className='pt-8 pb-24 sm:pt-10'>
        <div className='mx-auto max-w-[38rem]'>
          <BackLink href='/blog'>All writing</BackLink>

          <header className='mt-6'>
            <div className='text-meta text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-2 font-mono uppercase'>
              <span>By {blog.author || SITE_AUTHOR}</span>
              <span aria-hidden='true' className='text-ink-muted/60'>
                /
              </span>
              <time dateTime={blog.sys.firstPublishedAt}>{publishDate}</time>
              {categories.length > 0 && (
                <>
                  <span aria-hidden='true' className='text-ink-muted/60'>
                    /
                  </span>
                  <span className='flex flex-wrap gap-1.5'>
                    {categories.map((category: CategoryProps) => (
                      <Link
                        key={category.slug}
                        href={`/blog/category/${category.slug}`}
                        className={cn(
                          tagStyles,
                          'text-meta hover:border-ink/30 hover:text-ink min-h-6 px-2.5 py-1 font-mono uppercase transition-colors'
                        )}
                      >
                        {category.title}
                      </Link>
                    ))}
                  </span>
                </>
              )}
            </div>
            <h1 className='text-h1 text-ink mt-4 font-semibold text-balance break-words'>
              {blog.title}
            </h1>
            {blog.summary && (
              <p className='text-lead text-ink-soft mt-5 text-pretty'>
                {blog.summary}
              </p>
            )}
          </header>
        </div>

        {blog.heroImage?.url && (
          <div className='border-rule bg-surface-2 mx-auto mt-10 max-w-[38rem] overflow-hidden rounded-2xl border'>
            <Lightbox
              src={optimizeWithPreset(blog.heroImage.url, 'hero')}
              alt={blog.title}
            >
              <ContentfulImage
                alt={blog.title}
                className='aspect-[16/9] w-full object-cover'
                src={optimizeWithPreset(blog.heroImage.url, 'hero')}
                width={0}
                height={0}
                sizes='(max-width: 639px) calc(100vw - 40px), (max-width: 655px) calc(100vw - 48px), 608px'
                style={{ width: '100%', height: 'auto' }}
                priority={true}
                fetchPriority='high'
              />
            </Lightbox>
          </div>
        )}

        <div className='mx-auto mt-10 max-w-[38rem]'>
          <Prose size='lg'>
            {documentToReactComponents(
              blog.details.json,
              createRichTextOptions(blog.details.links, BLOG_ARTICLE_STYLES, {
                headingOffset: 1,
              })
            )}
          </Prose>

          {blog.authorText && (
            <footer className='border-rule mt-12 border-t pt-8'>
              <blockquote className='border-rule-strong text-ink border-l-2 pl-5 text-lg leading-relaxed font-medium italic'>
                <Quote
                  className='text-ink-muted mb-3 size-5'
                  aria-hidden='true'
                />
                <p>{blog.authorText}</p>
              </blockquote>
            </footer>
          )}
        </div>

        {recommendations.length > 0 && (
          <section
            aria-labelledby='related-posts-heading'
            className='border-rule mt-20 border-t pt-10'
          >
            <SectionHeader
              id='related-posts-heading'
              eyebrow='Keep reading'
              title='Related writing'
            />
            <div className='mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
              {recommendations.map((recommendation: BlogProps) => (
                <RecommendationCard
                  key={recommendation.slug}
                  post={toCardPost(recommendation)}
                  headingLevel={3}
                />
              ))}
            </div>
          </section>
        )}
      </Container>
    </article>
  );
};
