import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST } from './route';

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

const MOCK_CONFIG = {
  clientId: 'strava-client-id',
  clientSecret: 'strava-client-secret',
  webhookVerifyToken: 'super-secret-verify-token',
};

// 64-bit IDs beyond Number.MAX_SAFE_INTEGER to also exercise lossless parsing
const ATHLETE_ID = '9007199254740993';
const ACTIVITY_ID = '18446744073709551615';

const VALID_AUTH_ROW = {
  athlete_id: ATHLETE_ID,
  access_token: 'valid-access-token',
  refresh_token: 'valid-refresh-token',
  expires_at: '2099-01-01T00:00:00.000Z',
};

function makeWebhookPost(rawBody: string): Request {
  return new Request('http://localhost:3000/api/strava/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: rawBody,
  });
}

function makeActivityEventJson(
  aspectType: 'create' | 'update' | 'delete',
  objectType: 'activity' | 'athlete' = 'activity'
): string {
  return `{
    "object_type": "${objectType}",
    "object_id": ${ACTIVITY_ID},
    "aspect_type": "${aspectType}",
    "owner_id": ${ATHLETE_ID},
    "subscription_id": 120475,
    "event_time": 1735689600
  }`;
}

function makeStravaActivityJson(overrides?: {
  type?: string;
  name?: string;
  description?: string | null;
}): string {
  const type = overrides?.type ?? 'Run';
  const name = overrides?.name ?? 'Morning Run';
  const description =
    overrides?.description === undefined
      ? '"Felt great"'
      : JSON.stringify(overrides.description);

  return `{
    "id": ${ACTIVITY_ID},
    "name": "${name}",
    "type": "${type}",
    "start_date": "2026-05-01T06:00:00Z",
    "start_date_local": "2026-05-01T08:00:00Z",
    "timezone": "(GMT+02:00) Europe/Berlin",
    "distance": 10000,
    "moving_time": 3000,
    "elapsed_time": 3050,
    "total_elevation_gain": 65,
    "average_speed": 3.33,
    "max_speed": 4.2,
    "average_heartrate": 152,
    "max_heartrate": 174,
    "average_cadence": 86,
    "description": ${description}
  }`;
}

function getSqlQueries(): string[] {
  return vi
    .mocked(sql)
    .mock.calls.map(([strings]) =>
      Array.isArray(strings) ? strings.join(' ') : String(strings)
    );
}

describe('GET /api/strava/webhook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(getStravaConfig).mockReturnValue(MOCK_CONFIG);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns hub.challenge when hub.mode=subscribe and verify token matches', async () => {
    const request = new Request(
      `http://localhost:3000/api/strava/webhook?hub.mode=subscribe&hub.verify_token=${MOCK_CONFIG.webhookVerifyToken}&hub.challenge=challenge-abc-123`
    );

    const response = await GET(request);

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual({ 'hub.challenge': 'challenge-abc-123' });
  });

  it('returns 403 when verify token has same length but wrong value', async () => {
    const wrongSameLength = 'x'.repeat(MOCK_CONFIG.webhookVerifyToken.length);
    const request = new Request(
      `http://localhost:3000/api/strava/webhook?hub.mode=subscribe&hub.verify_token=${wrongSameLength}&hub.challenge=challenge-123`
    );

    const response = await GET(request);

    expect(response.status).toBe(403);
    const data = await response.json();
    expect(data).toEqual({ error: 'Invalid verification token' });
  });

  it('returns 403 when verify token has a different length', async () => {
    const request = new Request(
      'http://localhost:3000/api/strava/webhook?hub.mode=subscribe&hub.verify_token=short&hub.challenge=challenge-123'
    );

    const response = await GET(request);

    expect(response.status).toBe(403);
    const data = await response.json();
    expect(data).toEqual({ error: 'Invalid verification token' });
  });

  it('returns 403 when verify token is missing', async () => {
    const request = new Request(
      'http://localhost:3000/api/strava/webhook?hub.mode=subscribe&hub.challenge=challenge-123'
    );

    const response = await GET(request);

    expect(response.status).toBe(403);
  });

  it('returns 403 when hub.mode is not subscribe', async () => {
    const request = new Request(
      `http://localhost:3000/api/strava/webhook?hub.mode=unsubscribe&hub.verify_token=${MOCK_CONFIG.webhookVerifyToken}&hub.challenge=challenge-123`
    );

    const response = await GET(request);

    expect(response.status).toBe(403);
    const data = await response.json();
    expect(data).toEqual({ error: 'Invalid verification token' });
  });

  it('returns 500 without leaking raw error when Strava config is missing', async () => {
    vi.mocked(getStravaConfig).mockImplementation(() => {
      throw new Error('Strava integration is not configured');
    });

    const request = new Request(
      `http://localhost:3000/api/strava/webhook?hub.mode=subscribe&hub.verify_token=${MOCK_CONFIG.webhookVerifyToken}&hub.challenge=challenge-123`
    );

    const response = await GET(request);

    expect(response.status).toBe(500);
    const data = await response.json();
    expect(data).toEqual({ error: 'Webhook verification failed' });
  });
});

describe('POST /api/strava/webhook', () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', mockFetch);

    vi.mocked(getStravaConfig).mockReturnValue(MOCK_CONFIG);
    vi.mocked(rateLimit).mockResolvedValue({ ok: true });
    vi.mocked(sql).mockResolvedValue([]);
    vi.mocked(revalidateWorkouts).mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('returns 429 with Retry-After header when rate limited', async () => {
    vi.mocked(rateLimit).mockResolvedValue({ ok: false, retryAfterSec: 42 });

    const request = makeWebhookPost(makeActivityEventJson('create'));
    const response = await POST(request);

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('42');
    expect(rateLimit).toHaveBeenCalledWith(request, 'strava-webhook', {
      windowSec: 60,
      max: 100,
    });
    const data = await response.json();
    expect(data).toEqual({ error: 'Rate limit exceeded' });
    expect(sql).not.toHaveBeenCalled();
    expect(revalidateWorkouts).not.toHaveBeenCalled();
  });

  it('ignores non-activity events and returns 200 ok', async () => {
    const response = await POST(
      makeWebhookPost(makeActivityEventJson('update', 'athlete'))
    );

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual({
      ok: true,
      message: 'Event ignored (not an activity)',
    });
    expect(sql).not.toHaveBeenCalled();
    expect(mockFetch).not.toHaveBeenCalled();
    expect(revalidateWorkouts).not.toHaveBeenCalled();
  });

  it('returns 200 ok when athlete is not connected', async () => {
    vi.mocked(sql).mockResolvedValueOnce([]); // strava_auth lookup

    const response = await POST(
      makeWebhookPost(makeActivityEventJson('create'))
    );

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual({ ok: true, message: 'Athlete not connected' });
    expect(mockFetch).not.toHaveBeenCalled();
    expect(revalidateWorkouts).not.toHaveBeenCalled();
  });

  it('handles activity create by inserting running workout, logging success, and revalidating', async () => {
    vi.mocked(sql)
      .mockResolvedValueOnce([VALID_AUTH_ROW]) // SELECT strava_auth
      .mockResolvedValueOnce([]) // SELECT existing workout -> none
      .mockResolvedValueOnce([]) // INSERT INTO workouts
      .mockResolvedValueOnce([]); // INSERT INTO strava_sync_log

    mockFetch.mockResolvedValueOnce(
      new Response(makeStravaActivityJson({ type: 'Run' }), { status: 200 })
    );

    const response = await POST(
      makeWebhookPost(makeActivityEventJson('create'))
    );

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual({ ok: true });

    expect(mockFetch).toHaveBeenCalledWith(
      `https://www.strava.com/api/v3/activities/${ACTIVITY_ID}`,
      {
        headers: { Authorization: `Bearer ${VALID_AUTH_ROW.access_token}` },
      }
    );

    const queries = getSqlQueries();
    expect(queries[0]).toContain('FROM strava_auth');
    expect(queries[1]).toContain('SELECT id FROM workouts');
    expect(queries[2]).toContain('INSERT INTO workouts');
    expect(queries[2]).toContain('intensity');
    expect(queries[2]).toContain('perceived_effort');
    expect(queries[3]).toContain('INSERT INTO strava_sync_log');
    expect(queries[3]).toContain("'success'");

    // Verify webhook-synced workouts preserve transform fields (intensity, perceived_effort, pace_sec_per_km, name)
    const insertArgs = vi.mocked(sql).mock.calls[2].slice(1);
    expect(insertArgs[3]).toBe('high');
    expect(insertArgs[4]).toBe(5);
    const details = JSON.parse(String(insertArgs[5]));
    expect(details.name).toBe('Morning Run');
    expect(details.pace_sec_per_km).toBe(300);

    expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
  });

  it('handles activity update by updating existing running workout and revalidating', async () => {
    vi.mocked(sql)
      .mockResolvedValueOnce([VALID_AUTH_ROW]) // SELECT strava_auth
      .mockResolvedValueOnce([{ id: 77 }]) // SELECT existing workout -> found
      .mockResolvedValueOnce([]) // UPDATE workouts
      .mockResolvedValueOnce([]); // INSERT INTO strava_sync_log

    mockFetch.mockResolvedValueOnce(
      new Response(
        makeStravaActivityJson({
          type: 'TrailRun',
          name: 'Updated Trail Run',
        }),
        { status: 200 }
      )
    );

    const response = await POST(
      makeWebhookPost(makeActivityEventJson('update'))
    );

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual({ ok: true });

    const queries = getSqlQueries();
    expect(queries[1]).toContain('SELECT id FROM workouts');
    expect(queries[2]).toContain('UPDATE workouts');
    expect(queries[2]).toContain('intensity');
    expect(queries[2]).toContain('perceived_effort');
    expect(queries[3]).toContain('INSERT INTO strava_sync_log');

    const updateArgs = vi.mocked(sql).mock.calls[2].slice(1);
    expect(updateArgs[3]).toBe('high');
    expect(updateArgs[4]).toBe(5);
    const details = JSON.parse(String(updateArgs[5]));
    expect(details.name).toBe('Updated Trail Run');
    expect(details.pace_sec_per_km).toBe(300);

    expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
  });

  it('skips non-running activities without inserting or updating workouts', async () => {
    vi.mocked(sql).mockResolvedValueOnce([VALID_AUTH_ROW]); // SELECT strava_auth

    mockFetch.mockResolvedValueOnce(
      new Response(makeStravaActivityJson({ type: 'Ride' }), { status: 200 })
    );

    const response = await POST(
      makeWebhookPost(makeActivityEventJson('create'))
    );

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual({ ok: true });

    // Only the initial strava_auth lookup runs; no workout or sync_log writes
    expect(sql).toHaveBeenCalledTimes(1);
    expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
  });

  it('handles activity delete by deleting workout, logging delete, and revalidating', async () => {
    vi.mocked(sql)
      .mockResolvedValueOnce([VALID_AUTH_ROW]) // SELECT strava_auth
      .mockResolvedValueOnce([]) // DELETE FROM workouts
      .mockResolvedValueOnce([]); // INSERT INTO strava_sync_log

    const response = await POST(
      makeWebhookPost(makeActivityEventJson('delete'))
    );

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual({ ok: true });

    expect(mockFetch).not.toHaveBeenCalled();
    const queries = getSqlQueries();
    expect(queries[1]).toContain('DELETE FROM workouts');
    expect(queries[2]).toContain('INSERT INTO strava_sync_log');
    expect(queries[2]).toContain("'success'");
    expect(vi.mocked(sql).mock.calls[2].slice(1)).toEqual([
      ATHLETE_ID,
      ACTIVITY_ID,
      'delete',
    ]);
    expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
  });

  it('refreshes an expired token before fetching the activity', async () => {
    const expiredAuthRow = {
      ...VALID_AUTH_ROW,
      expires_at: '2020-01-01T00:00:00.000Z',
    };

    vi.mocked(sql)
      .mockResolvedValueOnce([expiredAuthRow]) // SELECT strava_auth
      .mockResolvedValueOnce([]) // UPDATE strava_auth
      .mockResolvedValueOnce([]) // SELECT existing workout
      .mockResolvedValueOnce([]) // INSERT INTO workouts
      .mockResolvedValueOnce([]); // INSERT INTO strava_sync_log

    mockFetch
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            token_type: 'Bearer',
            access_token: 'refreshed-access-token',
            refresh_token: 'refreshed-refresh-token',
            expires_at: 2000000000,
            expires_in: 21600,
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(makeStravaActivityJson({ type: 'VirtualRun' }), {
          status: 200,
        })
      );

    const response = await POST(
      makeWebhookPost(makeActivityEventJson('create'))
    );

    expect(response.status).toBe(200);
    expect(mockFetch).toHaveBeenNthCalledWith(
      1,
      'https://www.strava.com/oauth/token',
      expect.objectContaining({ method: 'POST' })
    );
    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      `https://www.strava.com/api/v3/activities/${ACTIVITY_ID}`,
      {
        headers: { Authorization: 'Bearer refreshed-access-token' },
      }
    );
    expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
  });

  it('logs sync error and skips activity fetch when token refresh response fails Zod validation', async () => {
    const expiredAuthRow = {
      ...VALID_AUTH_ROW,
      expires_at: '2020-01-01T00:00:00.000Z',
    };

    vi.mocked(sql)
      .mockResolvedValueOnce([expiredAuthRow]) // SELECT strava_auth
      .mockResolvedValueOnce([]); // INSERT INTO strava_sync_log (error)

    mockFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          access_token: 'missing-required-fields',
        }),
        { status: 200 }
      )
    );

    const response = await POST(
      makeWebhookPost(makeActivityEventJson('create'))
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const queries = getSqlQueries();
    expect(queries[1]).toContain('INSERT INTO strava_sync_log');
    expect(queries[1]).toContain("'error'");
    expect(revalidateWorkouts).toHaveBeenCalledTimes(1);
  });

  it('handles malformed JSON payloads gracefully with 200 ok:false to avoid Strava retries', async () => {
    const response = await POST(makeWebhookPost('{malformed-json'));

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual({ ok: false, error: 'Processing failed' });
    expect(sql).not.toHaveBeenCalled();
    expect(revalidateWorkouts).not.toHaveBeenCalled();
  });

  it('handles schema-invalid webhook payloads gracefully without leaking Zod errors', async () => {
    const response = await POST(
      makeWebhookPost(JSON.stringify({ object_type: 'unknown', bad: true }))
    );

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual({ ok: false, error: 'Processing failed' });
    expect(sql).not.toHaveBeenCalled();
    expect(revalidateWorkouts).not.toHaveBeenCalled();
  });
});
