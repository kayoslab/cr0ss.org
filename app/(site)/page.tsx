import type { Metadata } from 'next';
import Image from 'next/image';
import homeImage from '@/public/home-image.jpg';
import { FeaturedPosts } from '@/components/home/featured-posts';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/constants';
import { DEFAULT_OG_IMAGE } from '@/lib/metadata';

export const metadata: Metadata = {
  title: { absolute: SITE_NAME },
  description: SITE_DESCRIPTION,
  alternates: { canonical: SITE_URL },
  openGraph: {
    url: SITE_URL,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
};

export default async function HomeContent() {
  return (
    <main className='flex min-h-screen flex-col items-center justify-between bg-white pb-24'>
      <div className='mx-auto w-full max-w-7xl px-4'>
        {/* Static import: content-hashed, immutable URL plus a blur placeholder.
            The portrait is capped to match the live hero's 720px height; it
            fills the gutters on narrow phones. */}
        <Image
          src={homeImage}
          alt='Avatar'
          className='mx-auto mt-6 h-auto w-full max-w-xl'
          placeholder='blur'
          loading='eager'
          fetchPriority='high'
          sizes='(max-width: 608px) calc(100vw - 32px), 576px'
        />
        <blockquote className='mx-auto my-6 w-full max-w-xl border-l-4 border-gray-300 pl-4 text-gray-700 italic'>
          Not everything that you can see is real, not everything that is real
          can be seen.
        </blockquote>

        <FeaturedPosts />
      </div>
    </main>
  );
}
