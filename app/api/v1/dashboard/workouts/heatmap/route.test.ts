import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/v1/dashboard/workouts/heatmap/route';

vi.mock('@/lib/db/client', () => {
  const sqlMock = vi.fn();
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

function addDays(ymd: string, offset: number): string {
  const date = new Date(`${ymd}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function mockHeatmapQueries({
  currentDate,
  rows = [],
}: {
  currentDate: string;
  rows?: Array<{ date: string; workout_type: string; duration_min: number }>;
}) {
  let computedStart = currentDate;
  vi.mocked(sql).mockImplementation((async (
    strings: TemplateStringsArray,
    ...values: unknown[]
  ) => {
    const query = strings.join(' ');
    if (query.includes('as current_date')) {
      return [{ current_date: currentDate }];
    }
    if (query.includes('as start_date')) {
      const days = Number(values[1]);
      computedStart = addDays(currentDate, -(days - 1));
      return [{ start_date: computedStart }];
    }
    if (query.includes('FROM workouts')) {
      return rows;
    }
    if (query.includes('as date')) {
      const offset = Number(values[1]);
      return [{ date: addDays(computedStart, offset) }];
    }
    return [];
  }) as never);
}

describe('GET /api/v1/dashboard/workouts/heatmap', () => {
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
        'http://localhost:3000/api/v1/dashboard/workouts/heatmap'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(sql).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/heatmap',
        { headers: { 'x-admin-secret': 'wrong-secret' } }
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(sql).not.toHaveBeenCalled();
    });

    it('should accept valid x-admin-secret', async () => {
      mockHeatmapQueries({ currentDate: '2026-12-08' });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/heatmap?days=3',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
    });
  });

  describe('Query Parameters', () => {
    it('should default to 60 days', async () => {
      mockHeatmapQueries({ currentDate: '2026-12-08' });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/heatmap',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.heatmap).toHaveLength(60);
      expect(data.heatmap[0].date).toBe('2026-10-10');
      expect(data.heatmap[59].date).toBe('2026-12-08');
    });

    it('should filter by workout_type when provided', async () => {
      mockHeatmapQueries({
        currentDate: '2026-12-08',
        rows: [
          { date: '2026-12-07', workout_type: 'running', duration_min: 45 },
        ],
      });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/heatmap?days=3&workout_type=running',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const workoutsCall = vi
        .mocked(sql)
        .mock.calls.find(([strings]) =>
          Array.isArray(strings)
            ? strings.join(' ').includes('FROM workouts')
            : false
        );
      expect(workoutsCall).toBeDefined();
      expect(workoutsCall?.slice(1)).toContain('running');
    });

    it.each(['0', '-5', '366', '10.5', 'invalid'])(
      'should return 400 for invalid days=%s',
      async (days) => {
        const request = new Request(
          `http://localhost:3000/api/v1/dashboard/workouts/heatmap?days=${days}`,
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
  });

  describe('Response Data', () => {
    it('should return zeroed stats and dense day entries when no workouts exist', async () => {
      mockHeatmapQueries({ currentDate: '2026-12-08', rows: [] });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/heatmap?days=3',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        heatmap: [
          { date: '2026-12-06', duration_min: 0, workouts: [] },
          { date: '2026-12-07', duration_min: 0, workouts: [] },
          { date: '2026-12-08', duration_min: 0, workouts: [] },
        ],
        stats: {
          active_days: 0,
          total_duration_min: 0,
          avg_duration_min: 0,
        },
      });
    });

    it('should aggregate multiple workouts per day and compute active day stats', async () => {
      mockHeatmapQueries({
        currentDate: '2026-12-08',
        rows: [
          { date: '2026-12-06', workout_type: 'running', duration_min: 40 },
          { date: '2026-12-06', workout_type: 'strength', duration_min: 30 },
          { date: '2026-12-08', workout_type: 'bouldering', duration_min: 80 },
        ],
      });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/heatmap?days=3',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        heatmap: [
          {
            date: '2026-12-06',
            duration_min: 70,
            workouts: [
              { type: 'running', duration_min: 40 },
              { type: 'strength', duration_min: 30 },
            ],
          },
          { date: '2026-12-07', duration_min: 0, workouts: [] },
          {
            date: '2026-12-08',
            duration_min: 80,
            workouts: [{ type: 'bouldering', duration_min: 80 }],
          },
        ],
        stats: {
          active_days: 2,
          total_duration_min: 150,
          avg_duration_min: 75,
        },
      });
    });
  });

  describe('Cache Headers', () => {
    it('should set Cache-Control to private, no-store', async () => {
      mockHeatmapQueries({ currentDate: '2026-12-08' });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/heatmap?days=2',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return non-leaking 500 on database error', async () => {
      vi.mocked(sql).mockRejectedValueOnce(
        new Error('relation workouts does not exist')
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/heatmap?days=3',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to fetch workouts heatmap',
        code: 'INTERNAL_ERROR',
      });
      expect(JSON.stringify(data)).not.toContain('relation workouts');
    });
  });
});
