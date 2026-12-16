import Link from 'next/link';
import { SearchBox } from '@/components/navigation/search-box';
import { DesktopNav } from '@/components/navigation/desktop-nav';
import { MobileMenu } from '@/components/navigation/mobile-menu';
import { ThemeToggle } from '@/components/theme-toggle';
import type { NavLink } from '@/lib/navigation';

export type { NavLink } from '@/lib/navigation';

export const NAV_LINKS: NavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/blog', label: 'Blog' },
  { href: '/portfolio', label: 'Portfolio' },
  { href: '/page/contact', label: 'Contact' },
];

/**
 * Site header. A server component: only the nav links, search box, theme
 * toggle and mobile menu are tiny client islands, so the header contributes
 * almost nothing to the client bundle of every public page.
 */
export default function Navigation() {
  return (
    <header className='border-rule/80 bg-paper/85 sticky top-0 z-40 border-b backdrop-blur-xl'>
      <nav
        className='mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-8'
        aria-label='Global'
      >
        <div className='flex flex-1 items-center'>
          <Link
            href='/'
            className='text-ink inline-flex min-h-11 items-center text-sm font-semibold tracking-tight transition-opacity hover:opacity-70'
          >
            cr0ss.org
          </Link>
        </div>
        <DesktopNav links={NAV_LINKS} />
        <div className='flex flex-1 items-center justify-end gap-1 sm:gap-2'>
          <div className='hidden w-40 lg:block xl:w-56'>
            <SearchBox variant='inline' inputId='search-input-desktop' />
          </div>
          <ThemeToggle />
          <div className='flex lg:hidden'>
            <MobileMenu links={NAV_LINKS} />
          </div>
        </div>
      </nav>
    </header>
  );
}
