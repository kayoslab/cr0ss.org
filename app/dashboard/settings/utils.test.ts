import type React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SECRET_HEADER } from '@/lib/auth/constants';
import {
  clampInt,
  cls,
  jfetch,
  makeFormHotkeys,
  mkNumberKeydownHandler,
  normalize,
  parseHM,
} from '@/app/dashboard/settings/utils';

describe('app/dashboard/settings/utils', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('cls', () => {
    it('joins truthy class names and omits falsy entries', () => {
      expect(cls('a', false, null, undefined, 'b', 'c')).toBe('a b c');
    });
  });

  describe('time helpers', () => {
    it('clamps integers and defaults non-finite values to min', () => {
      expect(clampInt(12, 0, 23)).toBe(12);
      expect(clampInt(-5, 0, 23)).toBe(0);
      expect(clampInt(99, 0, 23)).toBe(23);
      expect(clampInt(Number.NaN, 5, 10)).toBe(5);
    });

    it('parses and normalizes valid and out-of-range HH:mm inputs', () => {
      expect(parseHM('9:5')).toEqual({ hh: 9, mm: 5 });
      expect(parseHM('25:75')).toEqual({ hh: 23, mm: 59 });
      expect(parseHM('invalid')).toEqual({ hh: 0, mm: 0 });
      expect(normalize('7:3')).toBe('07:03');
      expect(normalize('bad')).toBe('00:00');
    });
  });

  describe('jfetch', () => {
    it('sets JSON content-type, secret header, and parses response JSON', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      );

      const res = await jfetch<{ ok: boolean }>(
        '/api/auth/check',
        { method: 'GET' },
        'my-secret'
      );

      expect(res).toEqual({
        ok: true,
        status: 200,
        json: { ok: true },
        error: undefined,
      });

      const [, init] = fetchSpy.mock.calls[0];
      const headers = init?.headers as Headers;
      expect(headers.get('content-type')).toBe('application/json');
      expect(headers.get(SECRET_HEADER)).toBe('my-secret');
      expect(init?.cache).toBe('no-store');
    });

    it('extracts error field when response is not ok', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        })
      );

      const res = await jfetch<{ error: string }>('/api/auth/check', {
        method: 'GET',
      });

      expect(res.ok).toBe(false);
      expect(res.status).toBe(401);
      expect(res.error).toBe('Unauthorized');
    });
  });

  describe('keyboard helpers', () => {
    it('makeFormHotkeys triggers onSubmit on Ctrl/Cmd+Enter and blurs on Escape', () => {
      const onSubmit = vi.fn();
      const handler = makeFormHotkeys(onSubmit);
      const blur = vi.fn();
      const preventDefault = vi.fn();

      handler({
        ctrlKey: true,
        metaKey: false,
        key: 'Enter',
        preventDefault,
        target: { blur },
      } as unknown as React.KeyboardEvent);

      expect(preventDefault).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledTimes(1);

      handler({
        ctrlKey: false,
        metaKey: false,
        key: 'Escape',
        preventDefault,
        target: { blur },
      } as unknown as React.KeyboardEvent);

      expect(blur).toHaveBeenCalledTimes(1);
    });

    it('mkNumberKeydownHandler steps values by base step and 10x with Shift', () => {
      const handler = mkNumberKeydownHandler({ step: 0.5 });
      const input = document.createElement('input');
      input.value = '10';
      const inputSpy = vi.fn();
      input.addEventListener('input', inputSpy);

      const preventDefault = vi.fn();
      handler({
        key: 'ArrowUp',
        shiftKey: false,
        ctrlKey: false,
        metaKey: false,
        currentTarget: input,
        preventDefault,
      } as unknown as React.KeyboardEvent<HTMLInputElement>);

      expect(input.value).toBe('10.5');
      expect(inputSpy).toHaveBeenCalledTimes(1);

      handler({
        key: 'ArrowDown',
        shiftKey: true,
        ctrlKey: false,
        metaKey: false,
        currentTarget: input,
        preventDefault,
      } as unknown as React.KeyboardEvent<HTMLInputElement>);

      expect(input.value).toBe('5.5');
      expect(inputSpy).toHaveBeenCalledTimes(2);
    });
  });
});
