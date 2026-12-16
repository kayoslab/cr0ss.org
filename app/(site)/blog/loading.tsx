import { BlogGridSkeleton } from '@/components/blog/blog-grid';

/** Loading state for the blog grid (list, category and search pages). */
export default function BlogGridLoading() {
  return <BlogGridSkeleton />;
}
