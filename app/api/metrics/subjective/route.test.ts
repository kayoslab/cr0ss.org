import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST } from './route';

vi.mock('@/lib/rate/limit', () => ({
  rateLimit: vi.fn(),
}));

vi.mock('@/lib/auth/secret', () => ({
  assertSecret: vi.fn(),
}));

vi.mock('@/lib/db/client', () => {
  const sqlMock = vi.fn(() => Promise.resolve([]));
  Object.assign(sqlMock, {
    unsafe: vi.fn((query: string) => query),
  });
  return {
    sql: sqlMock,
  };
});

vi.mock('@/lib/cache/revalidate', () => ({
  revalidateDashboard: vi.fn(),
  revalidateCoffee: vi.fn(),
  revalidateHabits: vi.fn(),
  revalidateWorkouts: vi.fn(),
  revalidateShared: vi.fn(),
}));

vi.mock('@/lib/obs/trace', () => ({
  wrapTrace: <T extends (...args: unknown[]) => unknown>(
    _name: string,
    fn: T
  ): T => fn,
}));

import { rateLimit } from '@/lib/rate/limit';
import { assertSecret } from '@/lib/auth/secret';
import { sql } from '@/lib/db/client';
import { revalidateDashboard } from '@/lib/cache/revalidate';

function makePostRequest(body: unknown): Request {
  return new Request('http://localhost:3000/api/metrics/subjective', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('GET /api/metrics/subjective', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(rateLimit).mockResolvedValue({ ok: true });
    vi.mocked(assertSecret).mockImplementation(() => {});
    vi.mocked(sql).mockResolvedValue([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Authentication', () => {
    it('returns 401 when assertSecret throws an Unauthorized Response', async () => {
      vi.mocked(assertSecret).mockImplementation(() => {
        throw new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      });

      const request = new Request(
        'http://localhost:3000/api/metrics/subjective?date=2026-01-15'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(assertSecret).toHaveBeenCalledWith(request);
      const data = await response.json();
      expect(data).toEqual({ error: 'Unauthorized' });
      expect(rateLimit).not.toHaveBeenCalled();
      expect(sql).not.toHaveBeenCalled();
    });
  });

  describe('Rate Limiting', () => {
    it('returns 429 with Retry-After header when rate limit is exceeded', async () => {
      vi.mocked(rateLimit).mockResolvedValue({ ok: false, retryAfterSec: 45 });

      const request = new Request(
        'http://localhost:3000/api/metrics/subjective?date=2026-01-15'
      );
      const response = await GET(request);

      expect(response.status).toBe(429);
      expect(response.headers.get('Retry-After')).toBe('45');
      expect(rateLimit).toHaveBeenCalledWith(
        request,
        'get-subjective-metrics',
        {
          windowSec: 60,
          max: 30,
        }
      );
      expect(sql).not.toHaveBeenCalled();
    });
  });

  describe('Data Fetching', () => {
    it('returns stored subjective metrics for an explicit date query param', async () => {
      const mockRow = {
        date: '2026-01-15',
        mood: 8,
        energy: 7,
        stress: 3,
        focus_quality: 9,
        notes: 'Solid deep-work morning',
      };
      vi.mocked(sql).mockResolvedValueOnce([mockRow]);

      const request = new Request(
        'http://localhost:3000/api/metrics/subjective?date=2026-01-15'
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual(mockRow);
      expect(sql).toHaveBeenCalledTimes(1);
    });

    it('returns null metric defaults when no row exists for the requested date', async () => {
      vi.mocked(sql).mockResolvedValueOnce([]);

      const request = new Request(
        'http://localhost:3000/api/metrics/subjective?date=2026-01-20'
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual({
        date: '2026-01-20',
        mood: null,
        energy: null,
        stress: null,
        focus_quality: null,
        notes: null,
      });
    });

    it('defaults to today in Europe/Berlin when date query param is omitted', async () => {
      const mockRow = {
        date: '2026-02-10',
        mood: 7,
        energy: 8,
        stress: 4,
        focus_quality: 8,
        notes: null,
      };
      vi.mocked(sql)
        .mockResolvedValueOnce([{ d: '2026-02-10T00:00:00.000Z' }])
        .mockResolvedValueOnce([mockRow]);

      const request = new Request(
        'http://localhost:3000/api/metrics/subjective'
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual(mockRow);
      expect(sql).toHaveBeenCalledTimes(2);
    });
  });

  describe('Error Handling', () => {
    it('returns 500 without leaking raw database error details', async () => {
      vi.mocked(sql).mockRejectedValueOnce(new Error('connection refused'));

      const request = new Request(
        'http://localhost:3000/api/metrics/subjective?date=2026-01-15'
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      });
    });
  });
});

describe('POST /api/metrics/subjective', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(rateLimit).mockResolvedValue({ ok: true });
    vi.mocked(assertSecret).mockImplementation(() => {});
    vi.mocked(sql).mockResolvedValue([]);
    vi.mocked(revalidateDashboard).mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Authentication', () => {
    it('returns 401 when unauthenticated', async () => {
      vi.mocked(assertSecret).mockImplementation(() => {
        throw new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      });

      const request = makePostRequest({ date: '2026-01-15', mood: 8 });
      const response = await POST(request);

      expect(response.status).toBe(401);
      expect(assertSecret).toHaveBeenCalledWith(request);
      expect(sql).not.toHaveBeenCalled();
      expect(revalidateDashboard).not.toHaveBeenCalled();
    });
  });

  describe('Rate Limiting', () => {
    it('returns 429 with Retry-After header when rate limit is exceeded', async () => {
      vi.mocked(rateLimit).mockResolvedValue({ ok: false, retryAfterSec: 60 });

      const request = makePostRequest({ date: '2026-01-15', mood: 8 });
      const response = await POST(request);

      expect(response.status).toBe(429);
      expect(response.headers.get('Retry-After')).toBe('60');
      expect(rateLimit).toHaveBeenCalledWith(
        request,
        'post-subjective-metrics',
        {
          windowSec: 60,
          max: 30,
        }
      );
      expect(sql).not.toHaveBeenCalled();
    });
  });

  describe('Validation', () => {
    it.each([
      ['missing date', { mood: 7 }],
      ['invalid date string', { date: 'not-a-date', mood: 7 }],
      ['mood below min (0)', { date: '2026-01-15', mood: 0 }],
      ['mood above max (11)', { date: '2026-01-15', mood: 11 }],
      ['energy out of bounds', { date: '2026-01-15', energy: -1 }],
      ['stress out of bounds', { date: '2026-01-15', stress: 12 }],
      ['non-integer focus_quality', { date: '2026-01-15', focus_quality: 7.5 }],
      ['non-string notes', { date: '2026-01-15', notes: 123 }],
    ])('returns 400 for invalid body (%s)', async (_label, payload) => {
      const response = await POST(makePostRequest(payload));

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Validation failed');
      expect(data.code).toBe('VALIDATION_ERROR');
      expect(data.details).toBeDefined();
      expect(sql).not.toHaveBeenCalled();
      expect(revalidateDashboard).not.toHaveBeenCalled();
    });

    it('returns 400 for malformed JSON body', async () => {
      const response = await POST(makePostRequest('{broken-json'));

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Invalid JSON in request body',
        code: 'INVALID_JSON',
      });
      expect(sql).not.toHaveBeenCalled();
      expect(revalidateDashboard).not.toHaveBeenCalled();
    });
  });

  describe('Upsert Paths', () => {
    it('upserts only provided columns on partial update and revalidates dashboard', async () => {
      const updatedRow = {
        date: '2026-01-15',
        mood: 8,
        energy: 6,
        stress: 4,
        focus_quality: 7,
        notes: 'Good focus',
      };
      vi.mocked(sql)
        .mockResolvedValueOnce([]) // INSERT ... ON CONFLICT DO UPDATE
        .mockResolvedValueOnce([updatedRow]); // readMetrics

      const response = await POST(
        makePostRequest({
          date: '2026-01-15',
          mood: 8,
          notes: 'Good focus',
        })
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual(updatedRow);
      expect(sql.unsafe).toHaveBeenCalledWith(
        'mood = EXCLUDED.mood, notes = EXCLUDED.notes'
      );
      expect(revalidateDashboard).toHaveBeenCalledTimes(1);
    });

    it('upserts all subjective metric columns when all fields are provided', async () => {
      const fullRow = {
        date: '2026-01-16',
        mood: 9,
        energy: 8,
        stress: 2,
        focus_quality: 10,
        notes: 'Peak day',
      };
      vi.mocked(sql).mockResolvedValueOnce([]).mockResolvedValueOnce([fullRow]);

      const response = await POST(makePostRequest(fullRow));

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual(fullRow);
      expect(sql.unsafe).toHaveBeenCalledWith(
        'mood = EXCLUDED.mood, energy = EXCLUDED.energy, stress = EXCLUDED.stress, focus_quality = EXCLUDED.focus_quality, notes = EXCLUDED.notes'
      );
      expect(revalidateDashboard).toHaveBeenCalledTimes(1);
    });

    it('uses a no-op conflict update clause when only date is provided', async () => {
      vi.mocked(sql).mockResolvedValueOnce([]).mockResolvedValueOnce([]); // readMetrics -> returns null defaults

      const response = await POST(makePostRequest({ date: '2026-01-17' }));

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual({
        date: '2026-01-17',
        mood: null,
        energy: null,
        stress: null,
        focus_quality: null,
        notes: null,
      });
      expect(sql.unsafe).toHaveBeenCalledWith('mood = subjective_metrics.mood');
      expect(revalidateDashboard).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Handling', () => {
    it('returns 500 and skips revalidateDashboard when database upsert fails', async () => {
      vi.mocked(sql).mockRejectedValueOnce(new Error('insert failed'));

      const response = await POST(
        makePostRequest({ date: '2026-01-15', mood: 7 })
      );

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      });
      expect(revalidateDashboard).not.toHaveBeenCalled();
    });
  });
});
