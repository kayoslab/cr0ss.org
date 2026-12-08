import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/strava/auth/connect/route';

vi.mock('@/lib/strava/config', () => ({
  getStravaConfig: vi.fn(),
}));

vi.mock('@/lib/auth/secret', () => ({
  assertSecret: vi.fn(),
}));

vi.mock('@/lib/rate/limit', () => ({
  rateLimit: vi.fn(),
}));

import { getStravaConfig } from '@/lib/strava/config';
import { assertSecret } from '@/lib/auth/secret';
import { rateLimit } from '@/lib/rate/limit';

function makeRequest(
  url = 'https://cr0ss.org/api/strava/auth/connect'
): NextRequest {
  return new NextRequest(url, { method: 'GET' });
}

describe('GET /api/strava/auth/connect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.mocked(getStravaConfig).mockReturnValue({
      clientId: 'strava-client-123',
      clientSecret: 'strava-secret-456',
      webhookVerifyToken: 'verify-token',
    });
    vi.mocked(assertSecret).mockImplementation(() => {});
    vi.mocked(rateLimit).mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('configuration', () => {
    it('returns 500 without leaking raw config error when Strava is not configured', async () => {
      vi.mocked(getStravaConfig).mockImplementation(() => {
        throw new Error(
          'Strava integration is not configured. Missing STRAVA_CLIENT_ID.'
        );
      });

      const response = await GET(makeRequest());

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: 'Failed to generate authorization URL',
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
    it('returns 429 with Retry-After header when rate limit is exceeded', async () => {
      vi.mocked(rateLimit).mockResolvedValue({
        ok: false,
        retryAfterSec: 45,
      });

      const request = makeRequest();
      const response = await GET(request);

      expect(response.status).toBe(429);
      expect(response.headers.get('Retry-After')).toBe('45');
      expect(await response.json()).toEqual({ error: 'Rate limit exceeded' });
      expect(rateLimit).toHaveBeenCalledWith(request, 'strava-connect', {
        windowSec: 60,
        max: 5,
      });
    });
  });

  describe('OAuth URL generation', () => {
    it('builds the Strava OAuth authorize URL with callback derived from request origin', async () => {
      const response = await GET(
        makeRequest('https://cr0ss.org/api/strava/auth/connect')
      );

      expect(response.status).toBe(200);
      const data = (await response.json()) as { authUrl: string };
      const parsed = new URL(data.authUrl);

      expect(parsed.origin + parsed.pathname).toBe(
        'https://www.strava.com/oauth/authorize'
      );
      expect(parsed.searchParams.get('client_id')).toBe('strava-client-123');
      expect(parsed.searchParams.get('redirect_uri')).toBe(
        'https://cr0ss.org/api/strava/auth/callback'
      );
      expect(parsed.searchParams.get('response_type')).toBe('code');
      expect(parsed.searchParams.get('approval_prompt')).toBe('auto');
      expect(parsed.searchParams.get('scope')).toBe('read,activity:read_all');
    });

    it('returns 500 when an unexpected error occurs during rate limiting', async () => {
      vi.mocked(rateLimit).mockRejectedValue(new Error('Redis down'));

      const response = await GET(makeRequest());

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: 'Failed to generate authorization URL',
      });
    });
  });
});
