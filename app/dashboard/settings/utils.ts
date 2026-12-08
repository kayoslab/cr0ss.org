import type React from 'react';
import { SECRET_HEADER } from '@/lib/auth/constants';

export const cls = (...a: (string | false | null | undefined)[]) =>
  a.filter(Boolean).join(' ');

export async function jfetch<T>(
  url: string,
  opts: RequestInit,
  secret?: string
): Promise<{ ok: boolean; status: number; json: T | null; error?: string }> {
  const headers = new Headers(opts.headers as HeadersInit | undefined);
  if (!headers.has('content-type'))
    headers.set('content-type', 'application/json');
  if (secret) headers.set(SECRET_HEADER, secret);
  const res = await fetch(url, { ...opts, headers, cache: 'no-store' });
  let json: T | null = null;
  try {
    json = await res.json();
  } catch {
    // ignore
  }

  // Type guard for error extraction
  const hasError = (
    obj: unknown
  ): obj is { error?: string; message?: string } => {
    return typeof obj === 'object' && obj !== null;
  };

  return {
    ok: res.ok,
    status: res.status,
    json,
    error:
      (!res.ok &&
        hasError(json) &&
        (json.error || json.message || res.statusText)) ||
      undefined,
  };
}

/**
 * Keyboard helpers (submit with ⌘/Ctrl+Enter, Esc to blur,
 * ↑/↓ to step numbers, ⇧ = ×10)
 */
export function makeFormHotkeys(onSubmit: () => void) {
  return (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      // blur to commit any active field then submit
      (document.activeElement as HTMLElement | null)?.blur();
      onSubmit();
    } else if (e.key === 'Escape') {
      (e.target as HTMLElement).blur();
    }
  };
}

export function mkNumberKeydownHandler(
  opts: { onSubmit?: () => void; step?: number } = {}
) {
  const baseStep = opts.step ?? 1;
  return (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Submit: Cmd/Ctrl + Enter
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      (document.activeElement as HTMLElement | null)?.blur();
      opts.onSubmit?.();
      return;
    }
    // Escape: blur
    if (e.key === 'Escape') {
      (e.currentTarget as HTMLInputElement).blur();
      return;
    }
    // Arrow up/down: increment/decrement value
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const dir = e.key === 'ArrowUp' ? 1 : -1;
      const step = e.shiftKey ? baseStep * 10 : baseStep;
      const current = Number((e.currentTarget.value || '0').replace(',', '.'));
      const next = current + dir * step;
      e.preventDefault();
      const t = e.currentTarget;
      t.value = String(next);
      // Fire an input event so React updates controlled state
      const ev = new Event('input', { bubbles: true });
      t.dispatchEvent(ev);
    }
  };
}

/** Keep submit buttons clickable even while an input is focused and commits on blur. */
export const blurOnMouseDown = {
  onMouseDown: () => (document.activeElement as HTMLElement | null)?.blur(),
};

export function clampInt(n: number, min: number, max: number) {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function parseHM(v: string): { hh: number; mm: number } {
  const m = /^(\d{1,2})(?::?(\d{1,2}))?$/.exec(v.trim());
  if (!m) return { hh: 0, mm: 0 };
  const hh = clampInt(parseInt(m[1] || '0', 10), 0, 23);
  const mm = clampInt(parseInt(m[2] || '0', 10), 0, 59);
  return { hh, mm };
}

export function normalize(v: string): string {
  const { hh, mm } = parseHM(v);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getCurrentTimeHM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}
