import {
  ArticleCard,
  toArticleCardPost,
  type ArticleCardPost,
} from '@/components/site/article-card';

/**
 * The slice of a post a card needs. Cards used to receive the whole
 * BlogProps (rich-text body included), which was serialized into the RSC
 * payload of every page that shows them.
 */
export type CardPost = ArticleCardPost;

export const toCardPost = toArticleCardPost;

interface RecommendationCardProps {
  post: CardPost;
  /** Eager-load the image for the first row; no preload. */
  eager?: boolean;
  /** Eager, high-priority and preloaded: the card is the page's only LCP. */
  priority?: boolean;
  headingLevel?: 2 | 3;
}

export function RecommendationCard({
  post,
  eager = false,
  priority = false,
  headingLevel = 3,
}: RecommendationCardProps) {
  return (
    <ArticleCard
      post={post}
      tracked
      eager={eager}
      priority={priority}
      headingLevel={headingLevel}
    />
  );
}
