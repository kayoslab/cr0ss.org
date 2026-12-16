import { BlogProps } from '@/lib/contentful/api/props/blog';
import { env } from '@/env';
import { algoliasearch } from 'algoliasearch';
import type { SearchResponse } from '@algolia/client-search';
import { getBlogById } from '@/lib/contentful/api/blog';
import { getAllCategories } from '@/lib/contentful/api/category';
import { POSTS_PER_PAGE } from '@/lib/constants';
import { createListMetadata } from '@/lib/metadata';
import type { Metadata } from 'next';
import { cacheLife, cacheTag } from 'next/cache';
import { tags } from '@/lib/cache/tags';
import { normalizeQuery } from '@/lib/algolia/query';
import { globalRateLimit } from '@/lib/rate/limit';
import { RATE_LIMITS } from '@/lib/rate/config';
import { Pagination } from '@/components/site/pagination';
import { StatePanel } from '@/components/site/state-panel';
import {
  BlogSearchShell,
  SearchResultRow,
} from '@/components/blog/blog-search';

interface AlgoliaHit {
  objectID: string;
  title: string;
  summary?: string;
  author?: string;
  categories?: string[];
  url?: string;
  image?: string;
}

const client = algoliasearch(env.ALGOLIA_APP_ID, env.ALGOLIA_SEARCH_KEY);

/**
 * One results page, cached remotely and shared across instances. A page
 * navigation can't carry a BotID challenge, so this cache and the daily
 * Algolia budget it shares with /api/algolia/search are its only guards:
 * only a miss spends the budget, and `null` (budget gone) is cached briefly.
 */
async function searchPosts(
  query: string,
  page: number
): Promise<{ hits: AlgoliaHit[]; nbHits: number } | null> {
  'use cache: remote';
  cacheTag(tags.content.blogPosts);

  const quota = await globalRateLimit(
    'algolia-search',
    RATE_LIMITS.SEARCH_GLOBAL
  );
  if (!quota.ok) {
    cacheLife({ revalidate: 60, expire: 120 });
    return null;
  }
  cacheLife('content');

  const { results } = await client.search<AlgoliaHit>([
    {
      indexName: 'www',
      params: {
        query,
        page: page - 1,
        hitsPerPage: POSTS_PER_PAGE,
      },
    },
  ]);
  const { hits, nbHits = 0 } = results[0] as SearchResponse<AlgoliaHit>;
  return { hits, nbHits };
}

type Props = {
  searchParams: Promise<{ q?: string; page?: string }>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { q } = await searchParams;
  const query = q || '';

  if (!query) {
    return createListMetadata({
      title: 'Search | Blog',
      description: 'Search through blog articles on cr0ss.org',
      path: '/blog/search',
    });
  }

  return createListMetadata({
    title: `Search: ${query} | Blog`,
    description: `Search results for "${query}" on cr0ss.org blog`,
    path: `/blog/search?q=${encodeURIComponent(query)}`,
  });
}

export default async function SearchResults({ searchParams }: Props) {
  const { q, page } = await searchParams;
  const query = (q || '').trim();
  const currentPage = Math.max(1, Number(page) || 1);
  const categories = await getAllCategories();

  if (!query) {
    return (
      <BlogSearchShell query='' categories={categories}>
        <StatePanel
          title='Search the blog'
          description='Enter a keyword above to find essays by title, summary or topic.'
        />
      </BlogSearchShell>
    );
  }

  const result = await searchPosts(normalizeQuery(query), currentPage);
  if (!result) {
    return (
      <BlogSearchShell query={query} categories={categories}>
        <StatePanel
          title='Search is temporarily unavailable'
          description='Please try again in a moment.'
        />
      </BlogSearchShell>
    );
  }
  const { hits, nbHits } = result;

  if (nbHits === 0) {
    return (
      <BlogSearchShell
        query={query}
        count={`0 results for “${query}”`}
        categories={categories}
      >
        <StatePanel
          title='No results found'
          description='Try different keywords or check your spelling.'
        />
      </BlogSearchShell>
    );
  }

  // Fetch full blog posts from Contentful using objectID
  const posts = await Promise.all(
    hits.map(async (hit) => {
      try {
        return (await getBlogById(hit.objectID)) as unknown as BlogProps;
      } catch (error) {
        console.error(`Error fetching blog for id ${hit.objectID}:`, error);
        return null;
      }
    })
  ).then((posts) => posts.filter((post): post is BlogProps => post !== null));

  const totalPages = Math.max(1, Math.ceil(nbHits / POSTS_PER_PAGE));

  return (
    <BlogSearchShell
      query={query}
      count={`${nbHits} result${nbHits === 1 ? '' : 's'} for “${query}”`}
      categories={categories}
    >
      <div className='space-y-3'>
        {posts.map((post) => (
          <SearchResultRow key={post.sys.id} post={post} query={query} />
        ))}
      </div>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageHref={(pageNumber) =>
          pageNumber === 1
            ? `/blog/search?q=${encodeURIComponent(query)}`
            : `/blog/search?q=${encodeURIComponent(query)}&page=${pageNumber}`
        }
      />
    </BlogSearchShell>
  );
}
