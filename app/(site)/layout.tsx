import Navigation from '@/components/navigation';
import Footer from '@/components/footer';
import { WebVitalsReporter } from '@/components/web-vitals-reporter';

/**
 * Chrome for the public site (home, blog, coffee, portfolio, pages).
 * The dashboard lives in its own route segment with its own layout, so no
 * client-side pathname check is needed to decide what to render.
 */
export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className='site-shell flex min-h-screen flex-col'>
      <a
        href='#main'
        className='focus:bg-surface focus:text-ink sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg'
      >
        Skip to content
      </a>
      <Navigation />
      <main id='main' tabIndex={-1} className='flex-1 focus:outline-none'>
        {children}
      </main>
      <Footer />
      <WebVitalsReporter />
    </div>
  );
}
