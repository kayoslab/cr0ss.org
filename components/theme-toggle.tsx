'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';

const THEME_OPTIONS = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
] as const;

type ThemeValue = (typeof THEME_OPTIONS)[number]['value'];

const subscribe = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
  const selected: ThemeValue =
    mounted && (theme === 'light' || theme === 'dark' || theme === 'system')
      ? theme
      : 'system';
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const current =
    THEME_OPTIONS.find((option) => option.value === selected) ??
    THEME_OPTIONS[0];
  const CurrentIcon = current.Icon;

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // Inside the mobile menu's modal <dialog>, Escape would also close
        // the whole menu; this keypress belongs to the theme list alone.
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const choose = (value: ThemeValue) => {
    setTheme(value);
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  return (
    <div
      ref={containerRef}
      className='relative'
      onBlur={(event) => {
        if (
          !containerRef.current?.contains(event.relatedTarget as Node | null)
        ) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type='button'
        onClick={() => setOpen((value) => !value)}
        className='text-ink-muted hover:bg-surface hover:text-ink inline-flex size-11 items-center justify-center rounded-full transition-colors'
        aria-label={`Color theme: ${current.label}`}
        aria-expanded={open}
        aria-controls={menuId}
        title={`Color theme: ${current.label}`}
      >
        <CurrentIcon className='size-[18px]' aria-hidden='true' />
      </button>

      {open && (
        <div
          id={menuId}
          role='group'
          aria-label='Color theme'
          className='border-rule bg-surface absolute top-full right-0 z-50 mt-2 w-40 rounded-xl border p-1 shadow-xl'
        >
          {THEME_OPTIONS.map(({ value, label, Icon }) => {
            const isSelected = value === selected;
            return (
              <button
                key={value}
                type='button'
                onClick={() => choose(value)}
                aria-pressed={isSelected}
                className={cn(
                  'flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                  isSelected
                    ? 'bg-surface-2 text-ink font-medium'
                    : 'text-ink-soft hover:bg-surface-2 hover:text-ink'
                )}
              >
                <Icon className='size-4' aria-hidden='true' />
                <span>{label}</span>
                {isSelected && (
                  <Check className='ml-auto size-4' aria-hidden='true' />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
