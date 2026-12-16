import { notFound } from 'next/navigation';
import { getAllBlogs } from '@/lib/contentful/api/blog';
import { getAllCategories } from '@/lib/contentful/api/category';
import { BlogProps } from '@/lib/contentful/api/props/blog';
import BlogGrid from '@/components/blog/blog-grid';
import { POSTS_PER_PAGE } from '@/lib/constants';

/** Number of blog list pages (at least 1). */
export async function blogPageCount(): Promise<number> {
  const { total } = await getAllBlogs(1, POSTS_PER_PAGE);
  return Math.max(1, Math.ceil(total / POSTS_PER_PAGE));
}

/**
 * One page of the blog list. Pagination is path-based (/blog, /blog/page/2)
 * so every page is prerenderable; a `?page=` search param would push the
 * whole list to request time.
 */
export async function BlogList({ page }: { page: number }) {
  const [collection, categories] = await Promise.all([
    getAllBlogs(page, POSTS_PER_PAGE),
    getAllCategories(),
  ]);
  const totalPages = Math.max(1, Math.ceil(collection.total / POSTS_PER_PAGE));
  if (page > totalPages) notFound();

  return (
    <BlogGrid
      posts={collection.items as unknown as BlogProps[]}
      currentPage={page}
      totalPages={totalPages}
      basePath='/blog'
      title='Blog'
      description='Essays on software, technology, leadership and the systems behind digital products.'
      total={collection.total}
      categories={categories}
    />
  );
}
