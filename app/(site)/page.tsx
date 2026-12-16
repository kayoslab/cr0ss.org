import type { Metadata } from 'next';
import { FeaturedPosts } from '@/components/home/featured-posts';
import { HomeHero } from '@/components/home/home-hero';
import { Container } from '@/components/site/container';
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

export default function HomeContent() {
  return (
    <div>
      <HomeHero />
      <Container className='pt-12 pb-24 sm:pt-12'>
        <FeaturedPosts />
      </Container>
    </div>
  );
}
