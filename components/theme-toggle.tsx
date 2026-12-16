'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type='button'
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      className='text-ink-muted hover:bg-surface hover:text-ink inline-flex size-10 items-center justify-center rounded-full transition-colors'
      aria-label='Toggle color theme'
      title='Toggle color theme'
    >
      <Sun className='hidden size-[18px] dark:block' aria-hidden='true' />
      <Moon className='size-[18px] dark:hidden' aria-hidden='true' />
    </button>
  );
}
