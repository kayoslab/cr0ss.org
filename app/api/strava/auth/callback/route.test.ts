import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/strava/auth/callback/route';

vi.mock('@/lib/strava/config', () => ({
  getStravaConfig: vi.fn(),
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

import { getStravaConfig } from '@/lib/strava/config';
import { rateLimit } from '@/lib/rate/limit';
import { sql } from '@/lib/db/client';
import { revalidateWorkouts } from '@/lib/cache/revalidate';

function makeRequest(query = ''): NextRequest {
  const url = `https://cr0ss.org/api/strava/auth/callback${query}`;
  return new NextRequest(url, { method: 'GET' });
}

describe('GET /api/strava/auth/callback', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.mocked(getStravaConfig).mockReturnValue({
      clientId: 'strava-client-123',
      clientSecret: 'strava-secret-456',
      webhookVerifyToken: 'verify-token',
    });
    vi.mocked(rateLimit).mockResolvedValue({ ok: true });
    vi.mocked(sql).mockResolvedValue([]);
    vi.mocked(revalidateWorkouts).mockImplementation(() => {});

    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('configuration', () => {
    it('returns 500 without leaking raw error when Strava is not configured', async () => {
      vi.mocked(getStravaConfig).mockImplementation(() => {
        throw new Error('Strava integration is not configured.');
      });

      const response = await GET(makeRequest('?code=abc'));

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: 'Failed to complete authorization',
      });
      expect(rateLimit).not.toHaveBeenCalled();
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  describe('rate limiting', () => {
    it('returns 429 with Retry-After header when rate limited', async () => {
      vi.mocked(rateLimit).mockResolvedValue({
        ok: false,
        retryAfterSec: 30,
      });

      const request = makeRequest('?code=abc');
      const response = await GET(request);

      expect(response.status).toBe(429);
      expect(response.headers.get('Retry-After')).toBe('30');
      expect(await response.json()).toEqual({ error: 'Rate limit exceeded' });
      expect(rateLimit).toHaveBeenCalledWith(request, 'strava-callback', {
        windowSec: 60,
        max: 10,
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  describe('query parameter validation', () => {
    it('returns 403 when user denies authorization', async () => {
      const response = await GET(makeRequest('?error=access_denied'));

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({
        error: 'Authorization denied by user',
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('returns 400 when authorization code is missing', async () => {
      const response = await GET(makeRequest());

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        error: 'Missing authorization code',
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  describe('OAuth token exchange', () => {
    it('exchanges code, stores credentials with lossless 64-bit athlete ID, and revalidates workouts', async () => {
      const expiresAt = 1800000000;
      const rawJson = `{
        "token_type": "Bearer",
        "expires_at": ${expiresAt},
        "expires_in": 21600,
        "refresh_token": "refresh-xyz",
        "access_token": "access-abc",
        "athlete": {
          "id": 9007199254740993,
          "firstname": "Simon",
          "lastname": "Kruger"
        }
      }`;

      fetchSpy.mockResolvedValue(
        new Response(rawJson, {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

      const response = await GET(makeRequest('?code=oauth-code-123'));

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        ok: true,
        athlete: {
          id: '9007199254740993',
          name: 'Simon Kruger',
        },
      });

      expect(fetchSpy).toHaveBeenCalledWith(
        'https://www.strava.com/oauth/token',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            client_id: 'strava-client-123',
            client_secret: 'strava-secret-456',
            code: 'oauth-code-123',
            grant_type: 'authorization_code',
          }),
        }
      );

      expect(sql).toHaveBeenCalledTimes(1);
      const sqlCall = vi.mocked(sql).mock.calls[0];
      expect(sqlCall.slice(1)).toEqual([
        '9007199254740993',
        'Simon Kruger',
        'access-abc',
        'refresh-xyz',
        new Date(expiresAt * 1000).toISOString(),
        'Bearer',
        ['read', 'activity:read_all'],
      ]);
      expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
    });

    it('handles missing athlete lastname cleanly when trimming athlete name', async () => {
      const rawJson = JSON.stringify({
        token_type: 'Bearer',
        expires_at: 1800000000,
        expires_in: 21600,
        refresh_token: 'refresh-xyz',
        access_token: 'access-abc',
        athlete: {
          id: 42,
          firstname: 'Simon',
          lastname: null,
        },
      });

      fetchSpy.mockResolvedValue(new Response(rawJson, { status: 200 }));

      const response = await GET(makeRequest('?code=oauth-code-123'));

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        ok: true,
        athlete: {
          id: '42',
          name: 'Simon',
        },
      });
    });

    it('returns 500 when Strava token endpoint responds with non-OK status', async () => {
      fetchSpy.mockResolvedValue(
        new Response(JSON.stringify({ message: 'Bad Request' }), {
          status: 400,
        })
      );

      const response = await GET(makeRequest('?code=bad-code'));

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: 'Failed to exchange authorization code',
      });
      expect(sql).not.toHaveBeenCalled();
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });

    it('returns 500 when token response fails Zod validation', async () => {
      fetchSpy.mockResolvedValue(
        new Response(JSON.stringify({ access_token: 'incomplete' }), {
          status: 200,
        })
      );

      const response = await GET(makeRequest('?code=oauth-code-123'));

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: 'Failed to complete authorization',
      });
      expect(sql).not.toHaveBeenCalled();
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });

    it('returns 500 when storing tokens in the database fails', async () => {
      const rawJson = JSON.stringify({
        token_type: 'Bearer',
        expires_at: 1800000000,
        expires_in: 21600,
        refresh_token: 'refresh-xyz',
        access_token: 'access-abc',
        athlete: {
          id: 12345,
          firstname: 'Simon',
          lastname: 'Kruger',
        },
      });
      fetchSpy.mockResolvedValue(new Response(rawJson, { status: 200 }));
      vi.mocked(sql).mockRejectedValue(new Error('DB connection lost'));

      const response = await GET(makeRequest('?code=oauth-code-123'));

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: 'Failed to complete authorization',
      });
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });

    it('preserves status and message for structured HTTP errors', async () => {
      vi.mocked(getStravaConfig).mockImplementation(() => {
        throw { status: 503, message: 'Service unavailable' };
      });

      const response = await GET(makeRequest('?code=oauth-code-123'));

      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: 'Service unavailable' });
    });
  });
});
