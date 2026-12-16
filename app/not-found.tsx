import type { Metadata } from 'next';
import Navigation from '@/components/navigation';
import Footer from '@/components/footer';
import { NotFoundContent } from '@/components/not-found-content';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: false },
};

/**
 * Root 404 for unmatched URLs. It renders under the root layout only, so it
 * brings the site chrome itself. `notFound()` thrown in a site route is
 * handled by app/(site)/not-found.tsx, inside the site layout's chrome.
 */
export default function NotFound() {
  return (
    <div className='site-shell flex min-h-screen flex-col'>
      <a
        href='#main'
        className='focus:bg-surface focus:text-ink sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg'
      >
        Skip to content
      </a>
      <Navigation />
      <main
        id='main'
        tabIndex={-1}
        className='flex flex-1 items-center justify-center focus:outline-none'
      >
        <NotFoundContent />
      </main>
      <Footer />
    </div>
  );
}
