import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/strava/auth/disconnect/route';

vi.mock('@/lib/strava/config', () => ({
  assertStravaConfigured: vi.fn(),
}));

vi.mock('@/lib/auth/secret', () => ({
  assertSecret: vi.fn(),
}));

vi.mock('@/lib/rate/limit', () => ({
  rateLimit: vi.fn(),
}));

vi.mock('@/lib/db/client', () => ({
  sql: vi.fn(),
}));

vi.mock('@/lib/cache/revalidate', () => ({
  revalidateWorkouts: vi.fn(),
}));

import { assertStravaConfigured } from '@/lib/strava/config';
import { assertSecret } from '@/lib/auth/secret';
import { rateLimit } from '@/lib/rate/limit';
import { sql } from '@/lib/db/client';
import { revalidateWorkouts } from '@/lib/cache/revalidate';

function makeRequest(): NextRequest {
  return new NextRequest('https://cr0ss.org/api/strava/auth/disconnect', {
    method: 'POST',
  });
}

describe('POST /api/strava/auth/disconnect', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.mocked(assertStravaConfigured).mockImplementation(() => {});
    vi.mocked(assertSecret).mockImplementation(() => {});
    vi.mocked(rateLimit).mockResolvedValue({ ok: true });
    vi.mocked(sql).mockResolvedValue([]);
    vi.mocked(revalidateWorkouts).mockImplementation(() => {});

    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('configuration', () => {
    it('returns 500 without leaking raw config error when Strava is not configured', async () => {
      vi.mocked(assertStravaConfigured).mockImplementation(() => {
        throw new Error('Strava integration is not configured.');
      });

      const response = await POST(makeRequest());

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: 'Failed to disconnect Strava',
      });
      expect(assertSecret).not.toHaveBeenCalled();
      expect(rateLimit).not.toHaveBeenCalled();
    });
  });

  describe('authentication', () => {
    it('returns 401 when assertSecret rejects the request', async () => {
      vi.mocked(assertSecret).mockImplementation(() => {
        throw new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      });

      const request = makeRequest();
      const response = await POST(request);

      expect(response.status).toBe(401);
      expect(assertSecret).toHaveBeenCalledWith(request);
      expect(rateLimit).not.toHaveBeenCalled();
    });

    it('preserves status and message for structured HTTP errors', async () => {
      vi.mocked(assertSecret).mockImplementation(() => {
        throw { status: 401, message: 'Unauthorized' };
      });

      const response = await POST(makeRequest());

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: 'Unauthorized' });
    });
  });

  describe('rate limiting', () => {
    it('returns 429 with Retry-After header when rate limited', async () => {
      vi.mocked(rateLimit).mockResolvedValue({
        ok: false,
        retryAfterSec: 60,
      });

      const request = makeRequest();
      const response = await POST(request);

      expect(response.status).toBe(429);
      expect(response.headers.get('Retry-After')).toBe('60');
      expect(await response.json()).toEqual({ error: 'Rate limit exceeded' });
      expect(rateLimit).toHaveBeenCalledWith(request, 'strava-disconnect', {
        windowSec: 60,
        max: 5,
      });
      expect(sql).not.toHaveBeenCalled();
    });
  });

  describe('revocation and cleanup', () => {
    it('returns 404 when no Strava connection exists in the database', async () => {
      vi.mocked(sql).mockResolvedValueOnce([]);

      const response = await POST(makeRequest());

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: 'No Strava connection found',
      });
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });

    it('deauthorizes with Strava, deletes local credentials, and revalidates workouts', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([
          { athlete_id: '123456', access_token: 'strava-access-token' },
        ])
        .mockResolvedValueOnce([]);

      fetchSpy.mockResolvedValue(
        new Response(JSON.stringify({ access_token: 'strava-access-token' }), {
          status: 200,
        })
      );

      const response = await POST(makeRequest());

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        ok: true,
        message: 'Strava connection removed successfully',
      });

      expect(fetchSpy).toHaveBeenCalledWith(
        'https://www.strava.com/oauth/deauthorize',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ access_token: 'strava-access-token' }),
        }
      );

      expect(sql).toHaveBeenCalledTimes(2);
      const deleteCall = vi.mocked(sql).mock.calls[1];
      expect(deleteCall.slice(1)).toEqual(['123456']);
      expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
    });

    it('still deletes local credentials and revalidates when Strava deauthorize returns non-OK', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([
          { athlete_id: '123456', access_token: 'expired-token' },
        ])
        .mockResolvedValueOnce([]);

      fetchSpy.mockResolvedValue(new Response('Unauthorized', { status: 401 }));

      const response = await POST(makeRequest());

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        ok: true,
        message: 'Strava connection removed successfully',
      });
      expect(sql).toHaveBeenCalledTimes(2);
      expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
    });

    it('returns 500 when database query throws an unexpected error', async () => {
      vi.mocked(sql).mockRejectedValueOnce(new Error('DB failure'));

      const response = await POST(makeRequest());

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: 'Failed to disconnect Strava',
      });
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });
  });
});
