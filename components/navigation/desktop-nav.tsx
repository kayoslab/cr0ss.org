'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { NavLink } from '@/components/navigation';
import { cn } from '@/lib/utils';

export function DesktopNav({ links }: { links: NavLink[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label='Primary' className='hidden items-center gap-1 lg:flex'>
      {links.map((link) => {
        const isActive =
          link.href === '/'
            ? pathname === '/'
            : pathname === link.href || pathname.startsWith(`${link.href}/`);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 items-center rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-surface text-ink ring-rule ring-1'
                : 'text-ink-muted hover:bg-surface hover:text-ink'
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
