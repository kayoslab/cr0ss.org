'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import type { AlgoliaHit, SearchAPIResponse } from '@/lib/algolia/client';
import { SearchResult } from '@/components/search/search-result';
import { cn } from '@/lib/utils';

interface SearchBoxProps {
  /**
   * `collapsible`: an icon button that expands into the input (desktop bar);
   * `inline`: the input is always visible (mobile menu).
   */
  variant: 'collapsible' | 'inline';
  inputId: string;
  /** Called after a navigation so a containing menu can close. */
  onNavigate?: () => void;
}

/**
 * Search-as-you-type against /api/algolia/search with keyboard navigation.
 * The only interactive island in the site header besides the mobile menu.
 */
export function SearchBox({ variant, inputId, onNavigate }: SearchBoxProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState(variant === 'inline');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AlgoliaHit[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [queryID, setQueryID] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [error, setError] = useState<string | null>(null);

  const hasQuery = query.trim().length > 0;
  const showDropdown = showSuggestions && hasQuery;
  const listboxId = `${inputId}-listbox`;

  useEffect(() => {
    const q = query.trim();
    if (!q) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await fetch(
          `/api/algolia/search?q=${encodeURIComponent(q)}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error('Search failed');
        const data: SearchAPIResponse = await response.json();
        setSuggestions(data.hits);
        setQueryID(data.queryID);
        setSelectedIndex(-1);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Error fetching suggestions:', err);
        setError('Search temporarily unavailable');
        setSuggestions([]);
        setSelectedIndex(-1);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // "/" focuses the desktop search from anywhere on the page.
  useEffect(() => {
    if (variant !== 'collapsible') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!window.matchMedia('(min-width: 1024px)').matches) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      setExpanded(true);
      requestAnimationFrame(() => inputRef.current?.focus());
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [variant]);

  const finish = () => {
    setQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
    setSelectedIndex(-1);
    if (variant === 'collapsible') setExpanded(false);
    onNavigate?.();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/blog/search?q=${encodeURIComponent(q)}`);
    finish();
  };

  const choose = async (hit: AlgoliaHit) => {
    if (queryID) {
      try {
        await fetch(`/api/algolia/search?objectID=${hit.objectID}`);
      } catch (err) {
        console.error('Error tracking click:', err);
      }
    }
    router.push(hit.url);
    finish();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown) {
      if (e.key === 'Escape' && variant === 'collapsible') {
        setExpanded(false);
        setQuery('');
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((i) => (i < suggestions.length - 1 ? i + 1 : i));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((i) => (i > 0 ? i - 1 : 0));
        break;
      case 'Enter':
        if (selectedIndex >= 0 && suggestions[selectedIndex]) {
          e.preventDefault();
          choose(suggestions[selectedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setShowSuggestions(false);
        setSelectedIndex(-1);
        break;
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setShowSuggestions(false);
      setSelectedIndex(-1);
      if (variant === 'collapsible' && !query) setExpanded(false);
    }
  };

  const openSearch = () => {
    setExpanded(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const status = isLoading
    ? 'Searching...'
    : error
      ? `Search error: ${error}`
      : showDropdown && suggestions.length > 0
        ? `Found ${suggestions.length} result${suggestions.length === 1 ? '' : 's'}`
        : showDropdown && hasQuery
          ? 'No results found'
          : '';

  return (
    <div
      ref={containerRef}
      onBlur={handleBlur}
      className='relative flex items-center'
    >
      {variant === 'collapsible' && !expanded && (
        <button
          type='button'
          onClick={openSearch}
          className='text-ink-muted hover:bg-surface hover:text-ink inline-flex size-11 items-center justify-center rounded-full transition-colors'
          aria-label='Open search'
          aria-keyshortcuts='/'
        >
          <Search className='size-[18px]' aria-hidden='true' />
        </button>
      )}

      <div
        className={cn(
          'relative',
          variant === 'collapsible'
            ? `${expanded ? 'w-64' : 'invisible w-0'} transition-all duration-200`
            : 'w-full'
        )}
        aria-hidden={variant === 'collapsible' && !expanded}
      >
        <form onSubmit={submit} className='flex items-center overflow-hidden'>
          <div className='relative w-full'>
            <input
              ref={inputRef}
              id={inputId}
              type='search'
              value={query}
              onChange={(e) => {
                const value = e.target.value;
                setQuery(value);
                setShowSuggestions(value.trim().length > 0);
                if (!value.trim()) {
                  setSuggestions([]);
                  setQueryID(null);
                  setError(null);
                  setIsLoading(false);
                  setSelectedIndex(-1);
                }
              }}
              onFocus={() => {
                if (hasQuery) setShowSuggestions(true);
              }}
              onKeyDown={onKeyDown}
              placeholder='Search...'
              autoComplete='off'
              spellCheck={false}
              role='combobox'
              aria-expanded={showDropdown}
              aria-controls={listboxId}
              aria-autocomplete='list'
              aria-activedescendant={
                showDropdown && selectedIndex >= 0
                  ? `${inputId}-option-${selectedIndex}`
                  : undefined
              }
              aria-keyshortcuts='/'
              tabIndex={variant === 'collapsible' && !expanded ? -1 : 0}
              className='border-control bg-surface text-ink placeholder:text-ink-muted focus-visible:outline-focus h-11 w-full rounded-full border py-1.5 pr-11 pl-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
              aria-label='Search blog posts'
            />
            <button
              type='submit'
              className='text-ink-muted hover:bg-surface-2 hover:text-ink absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full transition-colors'
              aria-label='Search'
            >
              <Search className='size-4' aria-hidden='true' />
            </button>
          </div>
        </form>

        <div
          role='status'
          aria-live='polite'
          aria-atomic='true'
          className='sr-only'
        >
          {status}
        </div>

        {showDropdown && (
          <div
            id={listboxId}
            role='listbox'
            aria-label='Search suggestions'
            className='border-rule bg-surface absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border p-1 shadow-xl'
          >
            {isLoading ? (
              <div className='text-ink-muted px-4 py-3 text-sm'>
                Searching...
              </div>
            ) : error ? (
              <div className='text-danger px-4 py-3 text-sm'>{error}</div>
            ) : suggestions.length > 0 ? (
              suggestions.map((hit, index) => (
                <SearchResult
                  key={hit.objectID}
                  id={`${inputId}-option-${index}`}
                  hit={hit}
                  onClick={choose}
                  isSelected={index === selectedIndex}
                />
              ))
            ) : (
              <div className='text-ink-muted px-4 py-3 text-sm'>
                No results found
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
