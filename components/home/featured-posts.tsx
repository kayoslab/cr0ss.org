import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getFeaturedPosts } from '@/lib/blog/featured';
import {
  RecommendationCard,
  toCardPost,
} from '@/components/blog/recommendation-card';
import { SectionHeader } from '@/components/site/section-header';

/**
 * Trending (or recent) posts on the home page. Rendered on the server from
 * cached data, so it's part of the prerendered page: no client fetch, no
 * skeleton, no layout shift.
 */
export async function FeaturedPosts() {
  const { posts, isTrending } = await getFeaturedPosts(3);
  if (posts.length === 0) return null;

  return (
    <section aria-labelledby='featured-posts-heading'>
      <SectionHeader
        id='featured-posts-heading'
        eyebrow='Writing'
        title={isTrending ? 'Trending posts' : 'Featured posts'}
        action={
          <Link
            href='/blog'
            className='text-ink-muted hover:text-ink -my-3 inline-flex items-center gap-1.5 py-3 text-sm font-medium transition-colors'
          >
            All posts
            <ArrowRight className='size-4' aria-hidden='true' />
          </Link>
        }
      />
      <div className='mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
        {posts.map((post, index) => (
          <RecommendationCard
            key={post.slug}
            post={toCardPost(post)}
            // On phones this card, not the hero visual, is the LCP element.
            eager={index === 0}
          />
        ))}
      </div>
    </section>
  );
}
