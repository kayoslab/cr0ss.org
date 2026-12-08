import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/strava/auth/status/route';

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

import { assertStravaConfigured } from '@/lib/strava/config';
import { assertSecret } from '@/lib/auth/secret';
import { rateLimit } from '@/lib/rate/limit';
import { sql } from '@/lib/db/client';

function makeRequest(): NextRequest {
  return new NextRequest('https://cr0ss.org/api/strava/auth/status', {
    method: 'GET',
  });
}

describe('GET /api/strava/auth/status', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.mocked(assertStravaConfigured).mockImplementation(() => {});
    vi.mocked(assertSecret).mockImplementation(() => {});
    vi.mocked(rateLimit).mockResolvedValue({ ok: true });
    vi.mocked(sql).mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('configuration', () => {
    it('returns 500 without leaking raw config error when Strava is not configured', async () => {
      vi.mocked(assertStravaConfigured).mockImplementation(() => {
        throw new Error('Strava integration is not configured.');
      });

      const response = await GET(makeRequest());

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: 'Failed to check Strava status',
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
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(assertSecret).toHaveBeenCalledWith(request);
      expect(rateLimit).not.toHaveBeenCalled();
    });

    it('preserves status and message for structured HTTP errors', async () => {
      vi.mocked(assertSecret).mockImplementation(() => {
        throw { status: 401, message: 'Unauthorized' };
      });

      const response = await GET(makeRequest());

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: 'Unauthorized' });
    });
  });

  describe('rate limiting', () => {
    it('returns 429 with Retry-After header when rate limited', async () => {
      vi.mocked(rateLimit).mockResolvedValue({
        ok: false,
        retryAfterSec: 15,
      });

      const request = makeRequest();
      const response = await GET(request);

      expect(response.status).toBe(429);
      expect(response.headers.get('Retry-After')).toBe('15');
      expect(await response.json()).toEqual({ error: 'Rate limit exceeded' });
      expect(rateLimit).toHaveBeenCalledWith(request, 'strava-status', {
        windowSec: 60,
        max: 30,
      });
      expect(sql).not.toHaveBeenCalled();
    });
  });

  describe('connection status', () => {
    it('returns connected: false when no auth record exists', async () => {
      vi.mocked(sql).mockResolvedValueOnce([]);

      const response = await GET(makeRequest());

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ connected: false });
    });

    it('returns connection details with tokenExpired: false when token is valid', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-08T12:00:00.000Z'));

      vi.mocked(sql).mockResolvedValueOnce([
        {
          athlete_id: '9007199254740993',
          athlete_name: 'Simon Kruger',
          expires_at: '2026-12-08T18:00:00.000Z',
          last_sync_at: '2026-12-08T10:30:00.000Z',
          webhook_subscribed: true,
          created_at: '2026-01-01T00:00:00.000Z',
        },
      ]);

      const response = await GET(makeRequest());

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        connected: true,
        athlete: {
          id: '9007199254740993',
          name: 'Simon Kruger',
        },
        tokenExpired: false,
        lastSync: '2026-12-08T10:30:00.000Z',
        webhookSubscribed: true,
        connectedSince: '2026-01-01T00:00:00.000Z',
      });
    });

    it('returns tokenExpired: true when token expiry is in the past', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-08T12:00:00.000Z'));

      vi.mocked(sql).mockResolvedValueOnce([
        {
          athlete_id: '42',
          athlete_name: null,
          expires_at: '2026-12-08T06:00:00.000Z',
          last_sync_at: null,
          webhook_subscribed: false,
          created_at: '2026-01-01T00:00:00.000Z',
        },
      ]);

      const response = await GET(makeRequest());

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        connected: true,
        athlete: {
          id: '42',
          name: null,
        },
        tokenExpired: true,
        lastSync: null,
        webhookSubscribed: false,
        connectedSince: '2026-01-01T00:00:00.000Z',
      });
    });

    it('returns 500 when database query throws an unexpected error', async () => {
      vi.mocked(sql).mockRejectedValueOnce(new Error('DB connection error'));

      const response = await GET(makeRequest());

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: 'Failed to check Strava status',
      });
    });
  });
});
