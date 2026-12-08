import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';
import type { StravaActivity } from '@/lib/db/validation';
import type { StravaAuth } from '@/lib/strava/client';

vi.mock('@/lib/strava/config', () => ({
  assertStravaConfigured: vi.fn(),
}));

vi.mock('@/lib/auth/secret', () => ({
  assertSecret: vi.fn(),
}));

vi.mock('@/lib/rate/limit', () => ({
  rateLimit: vi.fn(),
}));

vi.mock('@/lib/strava/client', () => ({
  getStravaAuth: vi.fn(),
  refreshAccessTokenIfNeeded: vi.fn(),
  fetchStravaActivities: vi.fn(),
  updateLastSync: vi.fn(),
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
import {
  getStravaAuth,
  refreshAccessTokenIfNeeded,
  fetchStravaActivities,
  updateLastSync,
} from '@/lib/strava/client';
import { sql } from '@/lib/db/client';
import { revalidateWorkouts } from '@/lib/cache/revalidate';

const MOCK_AUTH: StravaAuth = {
  athlete_id: '123456789012345',
  access_token: 'access-token-123',
  refresh_token: 'refresh-token-123',
  expires_at: '2026-12-31T00:00:00.000Z',
};

function makeActivity(overrides: Partial<StravaActivity> = {}): StravaActivity {
  return {
    id: '987654321012345',
    name: 'Morning Run',
    type: 'Run',
    start_date: '2026-01-15T06:00:00Z',
    start_date_local: '2026-01-15T07:00:00Z',
    timezone: '(GMT+01:00) Europe/Berlin',
    distance: 10000,
    moving_time: 3000,
    elapsed_time: 3060,
    total_elevation_gain: 50,
    average_speed: 3.33,
    average_heartrate: 148,
    description: 'Easy morning miles',
    ...overrides,
  };
}

function makeRequest(body?: unknown): Request {
  if (body === undefined) {
    return new Request('http://localhost:3000/api/strava/sync', {
      method: 'POST',
    });
  }

  return new Request('http://localhost:3000/api/strava/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function getSqlQueries(): string[] {
  return vi
    .mocked(sql)
    .mock.calls.map(([strings]) =>
      Array.isArray(strings) ? strings.join(' ') : String(strings)
    );
}

describe('POST /api/strava/sync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.mocked(assertStravaConfigured).mockImplementation(() => {});
    vi.mocked(assertSecret).mockImplementation(() => {});
    vi.mocked(rateLimit).mockResolvedValue({ ok: true });
    vi.mocked(getStravaAuth).mockResolvedValue(MOCK_AUTH);
    vi.mocked(refreshAccessTokenIfNeeded).mockResolvedValue('fresh-token');
    vi.mocked(fetchStravaActivities).mockResolvedValue([]);
    vi.mocked(updateLastSync).mockResolvedValue(undefined);
    vi.mocked(sql).mockResolvedValue([]);
    vi.mocked(revalidateWorkouts).mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('Configuration', () => {
    it('returns 500 without leaking raw error when Strava is not configured', async () => {
      vi.mocked(assertStravaConfigured).mockImplementation(() => {
        throw new Error(
          'Strava integration is not configured. Please set STRAVA_CLIENT_ID...'
        );
      });

      const response = await POST(makeRequest({}));

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({ error: 'Failed to sync activities' });
      expect(assertSecret).not.toHaveBeenCalled();
      expect(rateLimit).not.toHaveBeenCalled();
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });
  });

  describe('Authentication', () => {
    it('returns 401 when assertSecret throws an Unauthorized Response', async () => {
      vi.mocked(assertSecret).mockImplementation(() => {
        throw new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      });

      const request = makeRequest({});
      const response = await POST(request);

      expect(response.status).toBe(401);
      expect(assertSecret).toHaveBeenCalledWith(request);
      const data = await response.json();
      expect(data).toEqual({ error: 'Unauthorized' });
      expect(rateLimit).not.toHaveBeenCalled();
      expect(getStravaAuth).not.toHaveBeenCalled();
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });

    it('returns 401 when a status error object is thrown', async () => {
      vi.mocked(assertSecret).mockImplementation(() => {
        throw { status: 401, message: 'Unauthorized' };
      });

      const response = await POST(makeRequest({}));

      expect(response.status).toBe(401);
      const data = await response.json();
      expect(data).toEqual({ error: 'Unauthorized' });
    });
    it('checks authentication before parsing malformed JSON request bodies', async () => {
      vi.mocked(assertSecret).mockImplementation(() => {
        throw new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      });

      const response = await POST(makeRequest('{malformed-json'));

      expect(response.status).toBe(401);
      expect(rateLimit).not.toHaveBeenCalled();
      expect(getStravaAuth).not.toHaveBeenCalled();
    });
  });

  describe('Rate Limiting', () => {
    it('returns 429 with Retry-After header when rate limit is exceeded', async () => {
      vi.mocked(rateLimit).mockResolvedValue({ ok: false, retryAfterSec: 180 });

      const request = makeRequest({});
      const response = await POST(request);

      expect(response.status).toBe(429);
      expect(response.headers.get('Retry-After')).toBe('180');
      expect(rateLimit).toHaveBeenCalledWith(request, 'strava-sync', {
        windowSec: 300,
        max: 3,
      });
      const data = await response.json();
      expect(data.error).toContain('Rate limit exceeded');
      expect(getStravaAuth).not.toHaveBeenCalled();
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });
  });

  describe('Request Body Validation', () => {
    it.each([
      ['zero', { daysBack: 0 }],
      ['negative integer', { daysBack: -7 }],
      ['above upper bound', { daysBack: 366 }],
      ['non-integer float', { daysBack: 14.5 }],
      ['string instead of number', { daysBack: '30' }],
      ['null value', { daysBack: null }],
      ['non-object JSON array', []],
    ])('returns 400 for invalid daysBack (%s)', async (_label, payload) => {
      const response = await POST(makeRequest(payload));

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Validation failed');
      expect(data.code).toBe('VALIDATION_ERROR');
      expect(data.details).toBeDefined();
      expect(getStravaAuth).not.toHaveBeenCalled();
      expect(fetchStravaActivities).not.toHaveBeenCalled();
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });

    it('returns 400 for malformed JSON body', async () => {
      const response = await POST(makeRequest('{not-valid-json'));

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Invalid JSON in request body',
        code: 'INVALID_JSON',
      });
      expect(getStravaAuth).not.toHaveBeenCalled();
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });
  });

  describe('Connection Status', () => {
    it('returns 404 when Strava is not connected', async () => {
      vi.mocked(getStravaAuth).mockResolvedValue(null);

      const response = await POST(makeRequest({}));

      expect(response.status).toBe(404);
      const data = await response.json();
      expect(data).toEqual({ error: 'Strava not connected' });
      expect(refreshAccessTokenIfNeeded).not.toHaveBeenCalled();
      expect(fetchStravaActivities).not.toHaveBeenCalled();
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });
  });

  describe('daysBack Handling', () => {
    it('defaults daysBack to 30 when given an empty JSON object', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'));

      const response = await POST(makeRequest({}));

      expect(response.status).toBe(200);
      const expectedAfter = Math.floor(Date.now() / 1000) - 30 * 24 * 60 * 60;
      expect(fetchStravaActivities).toHaveBeenCalledWith(
        'fresh-token',
        expectedAfter,
        100
      );
      expect(updateLastSync).toHaveBeenCalledWith(MOCK_AUTH.athlete_id);
      expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
    });

    it('defaults daysBack to 30 when request has no body', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'));

      const response = await POST(makeRequest());

      expect(response.status).toBe(200);
      const expectedAfter = Math.floor(Date.now() / 1000) - 30 * 24 * 60 * 60;
      expect(fetchStravaActivities).toHaveBeenCalledWith(
        'fresh-token',
        expectedAfter,
        100
      );
    });

    it.each([1, 7, 365])(
      'accepts valid custom daysBack=%i and computes afterTimestamp',
      async (daysBack) => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'));

        const response = await POST(makeRequest({ daysBack }));

        expect(response.status).toBe(200);
        const expectedAfter =
          Math.floor(Date.now() / 1000) - daysBack * 24 * 60 * 60;
        expect(fetchStravaActivities).toHaveBeenCalledWith(
          'fresh-token',
          expectedAfter,
          100
        );
      }
    );
  });

  describe('Activity Filtering and Sync Paths', () => {
    it('filters running activities (Run, TrailRun, VirtualRun) and skips non-running types', async () => {
      vi.mocked(fetchStravaActivities).mockResolvedValue([
        makeActivity({ id: '101', type: 'Run', name: 'Road Run' }),
        makeActivity({ id: '102', type: 'TrailRun', name: 'Trail Run' }),
        makeActivity({ id: '103', type: 'VirtualRun', name: 'Treadmill Run' }),
        makeActivity({ id: '104', type: 'Ride', name: 'Morning Ride' }),
        makeActivity({ id: '105', type: 'Swim', name: 'Pool Swim' }),
      ]);

      const response = await POST(makeRequest({ daysBack: 14 }));

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual({
        ok: true,
        synced: 3,
        skipped: 2,
        errors: 0,
        total: 5,
      });
      // Each of the 3 running activities runs SELECT + INSERT workout + INSERT sync log
      expect(sql).toHaveBeenCalledTimes(9);
      expect(updateLastSync).toHaveBeenCalledWith(MOCK_AUTH.athlete_id);
      expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
    });

    it('inserts new workouts when no existing workout matches external_id', async () => {
      vi.mocked(fetchStravaActivities).mockResolvedValue([
        makeActivity({ id: '201', type: 'Run' }),
      ]);
      vi.mocked(sql)
        .mockResolvedValueOnce([]) // SELECT existing -> not found
        .mockResolvedValueOnce([]) // INSERT INTO workouts
        .mockResolvedValueOnce([]); // INSERT INTO strava_sync_log

      const response = await POST(makeRequest({}));

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual({
        ok: true,
        synced: 1,
        skipped: 0,
        errors: 0,
        total: 1,
      });

      const queries = getSqlQueries();
      expect(queries[0]).toContain('SELECT id FROM workouts');
      expect(queries[1]).toContain('INSERT INTO workouts');
      expect(queries[2]).toContain('INSERT INTO strava_sync_log');

      const insertArgs = vi.mocked(sql).mock.calls[1].slice(1);
      expect(insertArgs[3]).toBe('moderate'); // average_heartrate 148
      expect(insertArgs[4]).toBe(5);
      const details = JSON.parse(String(insertArgs[5]));
      expect(details.name).toBe('Morning Run');
      expect(details.pace_sec_per_km).toBe(300);

      expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
    });

    it('updates existing workouts when a matching Strava workout already exists', async () => {
      vi.mocked(fetchStravaActivities).mockResolvedValue([
        makeActivity({ id: '301', type: 'TrailRun' }),
      ]);
      vi.mocked(sql)
        .mockResolvedValueOnce([{ id: 42 }]) // SELECT existing -> found
        .mockResolvedValueOnce([]) // UPDATE workouts
        .mockResolvedValueOnce([]); // INSERT INTO strava_sync_log

      const response = await POST(makeRequest({}));

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual({
        ok: true,
        synced: 1,
        skipped: 0,
        errors: 0,
        total: 1,
      });

      const queries = getSqlQueries();
      expect(queries[0]).toContain('SELECT id FROM workouts');
      expect(queries[1]).toContain('UPDATE workouts');
      expect(queries[2]).toContain('INSERT INTO strava_sync_log');
      expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
    });

    it('handles mixed insert, update, skipped, and per-activity errors in one sync', async () => {
      vi.mocked(fetchStravaActivities).mockResolvedValue([
        makeActivity({ id: '401', type: 'Run' }),
        makeActivity({ id: '402', type: 'VirtualRun' }),
        makeActivity({ id: '403', type: 'Hike' }),
        makeActivity({ id: '404', type: 'Run' }),
      ]);

      vi.mocked(sql)
        // Activity 401 -> insert
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        // Activity 402 -> update
        .mockResolvedValueOnce([{ id: 99 }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        // Activity 404 -> SELECT throws, then error log succeeds
        .mockRejectedValueOnce(new Error('DB write failed'))
        .mockResolvedValueOnce([]);

      const response = await POST(makeRequest({ daysBack: 7 }));

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual({
        ok: true,
        synced: 2,
        skipped: 1,
        errors: 1,
        total: 4,
      });

      const queries = getSqlQueries();
      expect(queries[1]).toContain('INSERT INTO workouts');
      expect(queries[4]).toContain('UPDATE workouts');
      expect(queries[7]).toContain('INSERT INTO strava_sync_log');
      expect(queries[7]).toContain('error_message');
      expect(updateLastSync).toHaveBeenCalledWith(MOCK_AUTH.athlete_id);
      expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
    });

    it('returns 500 and skips revalidateWorkouts when fetching activities fails', async () => {
      vi.mocked(fetchStravaActivities).mockRejectedValue(
        new Error('Strava API 503')
      );

      const response = await POST(makeRequest({}));

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({ error: 'Failed to sync activities' });
      expect(updateLastSync).not.toHaveBeenCalled();
      expect(revalidateWorkouts).not.toHaveBeenCalled();
    });
  });
});
