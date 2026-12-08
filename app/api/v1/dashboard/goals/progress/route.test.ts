import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/v1/dashboard/goals/progress/route';

vi.mock('@/lib/db/client', () => {
  const sqlMock = vi.fn();
  Object.assign(sqlMock, {
    unsafe: vi.fn((query: string) => query),
  });
  return {
    sql: sqlMock,
  };
});

vi.mock('@/env', () => ({
  env: {
    DASHBOARD_API_SECRET: 'test-dashboard-secret-1234567890',
  },
}));

import { sql } from '@/lib/db/client';

const AUTH_HEADERS = {
  'x-admin-secret': 'test-dashboard-secret-1234567890',
};

describe('GET /api/v1/dashboard/goals/progress', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Authentication', () => {
    it('should require authentication', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/goals/progress'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(sql).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/goals/progress',
        { headers: { 'x-admin-secret': 'wrong-secret' } }
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(sql).not.toHaveBeenCalled();
    });

    it('should accept valid x-admin-secret', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2026-12-01' }] as never)
        .mockResolvedValueOnce([{ today: '2026-12-08' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/goals/progress',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
    });
  });

  describe('Query Parameters', () => {
    it.each(['weekly', 'yearly', 'all', ''])(
      'should return 400 for invalid period=%s',
      async (period) => {
        const request = new Request(
          `http://localhost:3000/api/v1/dashboard/goals/progress?period=${period}`,
          { headers: AUTH_HEADERS }
        );
        const response = await GET(request);

        expect(response.status).toBe(400);
        const data = await response.json();
        expect(data.error).toBe('Invalid query parameters');
        expect(data.code).toBe('VALIDATION_ERROR');
        expect(sql).not.toHaveBeenCalled();
      }
    );

    it('should query only daily goals when period=daily', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2026-12-01' }] as never)
        .mockResolvedValueOnce([{ today: '2026-12-08' }] as never)
        .mockResolvedValueOnce([
          { kind: 'steps', target: '10000' },
          { kind: 'reading_minutes', target: '30' },
        ] as never)
        .mockResolvedValueOnce([{ current: '12500' }] as never)
        .mockResolvedValueOnce([{ current: '15' }] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/goals/progress?period=daily',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        daily: [
          {
            goal: 'Steps',
            target: 10000,
            current: 12500,
            progress_pct: 100,
            unit: 'steps',
          },
          {
            goal: 'Reading Minutes',
            target: 30,
            current: 15,
            progress_pct: 50,
            unit: 'minutes',
          },
        ],
      });
      expect(data.monthly).toBeUndefined();
    });

    it('should query only monthly goals when period=monthly', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2026-12-01' }] as never)
        .mockResolvedValueOnce([{ today: '2026-12-08' }] as never)
        .mockResolvedValueOnce([
          { kind: 'running_distance_km', target: '100' },
          { kind: 'focus_minutes', target: '2000' },
        ] as never)
        .mockResolvedValueOnce([{ total: '42.5' }] as never)
        .mockResolvedValueOnce([{ total: '500' }] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/goals/progress?period=monthly',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        monthly: [
          {
            goal: 'Running Distance Km',
            target: 100,
            current: 42.5,
            progress_pct: 43,
            unit: 'km',
          },
          {
            goal: 'Focus Minutes',
            target: 2000,
            current: 500,
            progress_pct: 25,
            unit: 'minutes',
          },
        ],
      });
      expect(data.daily).toBeUndefined();
    });
  });

  describe('Response Data', () => {
    it('should return an empty object when no goals exist', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2026-12-01' }] as never)
        .mockResolvedValueOnce([{ today: '2026-12-08' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/goals/progress',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({});
    });

    it('should return both daily and monthly progress and ignore unknown goal kinds', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2026-12-01' }] as never)
        .mockResolvedValueOnce([{ today: '2026-12-08' }] as never)
        .mockResolvedValueOnce([
          { kind: 'steps', target: '10000' },
          { kind: 'unknown_metric', target: '50' },
        ] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([
          { kind: 'running_distance_km', target: '80' },
          { kind: 'invalid_monthly', target: '10' },
        ] as never)
        .mockResolvedValueOnce([{ total: '20' }] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/goals/progress',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        daily: [
          {
            goal: 'Steps',
            target: 10000,
            current: 0,
            progress_pct: 0,
            unit: 'steps',
          },
        ],
        monthly: [
          {
            goal: 'Running Distance Km',
            target: 80,
            current: 20,
            progress_pct: 25,
            unit: 'km',
          },
        ],
      });
    });
  });

  describe('Cache Headers', () => {
    it('should set Cache-Control to private, no-store', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2026-12-01' }] as never)
        .mockResolvedValueOnce([{ today: '2026-12-08' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/goals/progress',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return non-leaking 500 on database error', async () => {
      vi.mocked(sql).mockRejectedValueOnce(
        new Error('FATAL: password authentication failed')
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/goals/progress',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to fetch goals progress',
        code: 'INTERNAL_ERROR',
      });
      expect(JSON.stringify(data)).not.toContain('password authentication');
    });
  });
});
