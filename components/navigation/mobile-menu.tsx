'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { SearchBox } from '@/components/navigation/search-box';
import type { NavLink } from '@/lib/navigation';
import { isNavLinkActive } from '@/lib/navigation';
import { cn } from '@/lib/utils';

/**
 * Off-canvas menu for narrow viewports on a native modal <dialog>: the
 * browser provides the focus trap, Escape to close, inert background and
 * top layer. It ships on every public page, so it stays off the Radix
 * sheet (dialog, portal, focus scope, presence) the dashboard uses.
 */
export function MobileMenu({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  const close = () => dialogRef.current?.close();

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) dialogRef.current?.close();
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  return (
    <>
      <button
        type='button'
        className='text-ink-muted hover:bg-surface hover:text-ink -m-2 inline-flex size-11 items-center justify-center rounded-full transition-colors lg:hidden'
        aria-label='Open main menu'
        aria-haspopup='dialog'
        aria-expanded={open}
        aria-controls='mobile-menu'
        onClick={() => {
          setOpen(true);
          dialogRef.current?.showModal();
          // showModal() focuses the first link, and mobile Safari treats
          // that as :focus-visible, outlining the brand link on every tap.
          // Holding focus on the panel keeps the trap; Tab still reaches
          // the link with its ring.
          dialogRef.current?.focus();
        }}
      >
        <Menu className='size-5' aria-hidden='true' />
      </button>
      <dialog
        ref={dialogRef}
        id='mobile-menu'
        aria-label='Menu'
        tabIndex={-1}
        onClose={() => setOpen(false)}
        className='bg-paper text-ink backdrop:bg-ink/50 my-0 mr-0 ml-auto h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain p-0 shadow-2xl outline-none sm:max-w-sm'
        // A click on the dialog element itself landed on the backdrop; the
        // panel's content fills it, so clicks inside never target it.
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className='flex min-h-full flex-col px-6 py-6'>
          <div className='flex items-center justify-between'>
            <Link
              href='/'
              className='text-ink inline-flex min-h-11 items-center text-sm font-semibold tracking-tight'
              onClick={close}
            >
              cr0ss.org
            </Link>
            <button
              type='button'
              className='text-ink-muted hover:bg-surface hover:text-ink inline-flex size-11 items-center justify-center rounded-full transition-colors'
              aria-label='Close menu'
              onClick={close}
            >
              <X className='size-5' aria-hidden='true' />
            </button>
          </div>
          <div className='mt-6'>
            {open && (
              <SearchBox
                variant='inline'
                inputId='search-input-mobile'
                onNavigate={close}
              />
            )}
          </div>
          <nav className='mt-6 flex flex-col gap-1' aria-label='Mobile'>
            {links.map((link) => {
              const isActive = isNavLinkActive(link.href, pathname);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'rounded-xl px-3 py-2.5 text-base font-medium transition-colors',
                    isActive
                      ? 'bg-surface text-ink ring-rule ring-1'
                      : 'text-ink hover:bg-surface'
                  )}
                  onClick={close}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </dialog>
    </>
  );
}
