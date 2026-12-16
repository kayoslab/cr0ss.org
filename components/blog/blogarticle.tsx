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
  getReadingTimeMinutes,
  getRichTextHeadings,
  getRichTextWordCount,
} from '@/lib/contentful/rich-text-metrics';
import {
  RecommendationCard,
  toCardPost,
} from '@/components/blog/recommendation-card';
import { BackLink } from '@/components/site/back-link';
import { Container } from '@/components/site/container';
import { Prose } from '@/components/site/prose';
import { ReadingShell } from '@/components/site/reading-shell';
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
  const readingTime = getReadingTimeMinutes(blog.details.json);
  const wordCount = getRichTextWordCount(blog.details.json);
  const headings = getRichTextHeadings(blog.details.json, 1).filter(
    (heading) => heading.level === 2 || heading.level === 3
  );
  const showToc = wordCount >= 1500 && headings.length >= 2;
  const related = recommendations.slice(0, 2);

  return (
    <article>
      <Container className='pt-8 pb-24 sm:pt-10'>
        <ReadingShell>
          <BackLink href='/blog'>All writing</BackLink>

          <header className='mt-6'>
            <div className='text-meta text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-1 font-mono uppercase'>
              <span className='whitespace-nowrap'>
                By {blog.author || SITE_AUTHOR}
              </span>
              <time
                dateTime={blog.sys.firstPublishedAt}
                className='whitespace-nowrap'
              >
                {publishDate}
              </time>
              {readingTime > 0 && (
                <span className='whitespace-nowrap'>
                  {readingTime} min read
                </span>
              )}
            </div>
            {categories.length > 0 && (
              <div className='mt-3 flex flex-wrap gap-1.5'>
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
              </div>
            )}
            <h1 className='text-h1 text-ink mt-4 font-semibold text-balance break-words'>
              {blog.title}
            </h1>
            {blog.summary && (
              <p className='text-lead text-ink-soft max-w-measure mt-5 text-pretty'>
                {blog.summary}
              </p>
            )}
          </header>

          {blog.heroImage?.url && (
            <div className='border-rule bg-surface-2 mt-10 overflow-hidden rounded-2xl border'>
              <Lightbox
                src={optimizeWithPreset(blog.heroImage.url, 'hero')}
                alt={blog.title}
              >
                <ContentfulImage
                  alt={blog.title}
                  className={cn(
                    'aspect-[3/2] w-full object-cover',
                    (blog.heroImage.width ?? 1) / (blog.heroImage.height ?? 1) <
                      1.2
                      ? 'object-bottom'
                      : 'object-center'
                  )}
                  src={optimizeWithPreset(blog.heroImage.url, 'hero')}
                  width={blog.heroImage.width ?? 1200}
                  height={blog.heroImage.height ?? 800}
                  sizes='(max-width: 767px) calc(100vw - 40px), 896px'
                  priority={true}
                  fetchPriority='high'
                />
              </Lightbox>
            </div>
          )}

          <div className='max-w-measure mx-auto mt-10'>
            {showToc && (
              <nav
                aria-label='Table of contents'
                className='border-rule bg-surface mt-0 mb-8 rounded-2xl border p-5'
              >
                <p className='text-meta text-ink-muted font-mono uppercase'>
                  Contents
                </p>
                <ol className='mt-3 space-y-2 text-sm'>
                  {headings.map((heading) => (
                    <li
                      key={heading.id}
                      className={heading.level === 3 ? 'pl-4' : undefined}
                    >
                      <a
                        href={`#${heading.id}`}
                        className='text-ink-soft hover:text-ink underline-offset-4 hover:underline'
                      >
                        {heading.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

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

          {related.length > 0 && (
            <section
              aria-labelledby='related-posts-heading'
              className='border-rule mt-16 border-t pt-10'
            >
              <SectionHeader
                id='related-posts-heading'
                eyebrow='Keep reading'
                title='Related writing'
              />
              <div className='mt-8 grid gap-6 sm:grid-cols-2'>
                {related.map((recommendation: BlogProps) => (
                  <RecommendationCard
                    key={recommendation.slug}
                    post={toCardPost(recommendation)}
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
};
