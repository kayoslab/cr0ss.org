import Link from 'next/link';
import { SearchBox } from '@/components/navigation/search-box';
import { DesktopNav } from '@/components/navigation/desktop-nav';
import {
  BRAND_LINK,
  HEADER_ACTIONS,
  HEADER_ROW,
  HEADER_RULE,
} from '@/components/navigation/header-bar';
import { MobileMenu } from '@/components/navigation/mobile-menu';
import { ThemeToggle } from '@/components/theme-toggle';
import type { NavLink } from '@/lib/navigation';
import { cn } from '@/lib/utils';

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
    <header
      className={cn(
        HEADER_RULE,
        'bg-paper/85 sticky top-0 z-40 backdrop-blur-xl'
      )}
    >
      <nav className={cn(HEADER_ROW, 'mx-auto max-w-7xl')} aria-label='Global'>
        <div className='flex flex-1 items-center'>
          <Link href='/' className={BRAND_LINK}>
            cr0ss.org
          </Link>
        </div>
        <DesktopNav links={NAV_LINKS} />
        <div className={HEADER_ACTIONS}>
          <div className='hidden lg:flex'>
            <SearchBox variant='collapsible' inputId='search-input-desktop' />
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
