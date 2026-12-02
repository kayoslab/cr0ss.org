import * as React from 'react';

const MOBILE_BREAKPOINT = 768;

function subscribe(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getSnapshot() {
  return window.innerWidth < MOBILE_BREAKPOINT;
}

function getServerSnapshot() {
  return false;
}

export function useIsMobile() {
  const isMobile = React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  // On a phone the store reads true during hydration, and that urgent update
  // reached the sidebar context while the page's Suspense boundary was still
  // dehydrated: React then discarded the server HTML and re-rendered the whole
  // page on the client. Deferred, the switch is a low-priority update, which
  // React holds until pending boundaries have hydrated.
  return React.useDeferredValue(isMobile, false);
}
