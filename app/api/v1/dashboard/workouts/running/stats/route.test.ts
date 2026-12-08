import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/v1/dashboard/workouts/running/stats/route';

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

describe('GET /api/v1/dashboard/workouts/running/stats', () => {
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
        'http://localhost:3000/api/v1/dashboard/workouts/running/stats'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(sql).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/running/stats',
        { headers: { 'x-admin-secret': 'wrong-secret' } }
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(sql).not.toHaveBeenCalled();
    });

    it('should accept valid x-admin-secret', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ current_date: '2026-12-08' }] as never)
        .mockResolvedValueOnce([{ month_start: '2026-12-01' }] as never)
        .mockResolvedValueOnce([
          { total_runs: 0, total_distance_km: '0', total_duration_min: 0 },
        ] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([{ target_km: '0', current_km: '0' }] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/running/stats',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
    });
  });

  describe('Query Parameters', () => {
    it.each(['week', 'day', 'invalid', ''])(
      'should return 400 for invalid period=%s',
      async (period) => {
        const request = new Request(
          `http://localhost:3000/api/v1/dashboard/workouts/running/stats?period=${period}`,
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

    it('should default to period=month and include monthly_progress', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ current_date: '2026-12-08' }] as never)
        .mockResolvedValueOnce([{ month_start: '2026-12-01' }] as never)
        .mockResolvedValueOnce([
          { total_runs: 4, total_distance_km: '40', total_duration_min: 200 },
        ] as never)
        .mockResolvedValueOnce([
          { date: '2026-12-05', distance_km: '15.2' },
        ] as never)
        .mockResolvedValueOnce([
          { date: '2026-12-03', pace_sec_per_km: '275' },
        ] as never)
        .mockResolvedValueOnce([
          { target_km: '100', current_km: '40' },
        ] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/running/stats',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        period: 'month',
        total_runs: 4,
        total_distance_km: 40,
        total_duration_min: 200,
        avg_pace_sec_per_km: 300,
        personal_records: {
          longest_run_km: 15.2,
          longest_run_date: '2026-12-05',
          fastest_pace_sec_per_km: 275,
          fastest_pace_date: '2026-12-03',
        },
        monthly_progress: {
          target_km: 100,
          current_km: 40,
          remaining_km: 60,
          progress_pct: 40,
        },
      });
    });

    it('should support period=year without monthly_progress', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ current_date: '2026-12-08' }] as never)
        .mockResolvedValueOnce([{ year_start: '2026-01-01' }] as never)
        .mockResolvedValueOnce([
          {
            total_runs: 50,
            total_distance_km: '500',
            total_duration_min: 2500,
          },
        ] as never)
        .mockResolvedValueOnce([
          { date: '2026-09-20', distance_km: '21.1' },
        ] as never)
        .mockResolvedValueOnce([
          { date: '2026-06-12', pace_sec_per_km: '260' },
        ] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/running/stats?period=year',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.period).toBe('year');
      expect(data.total_runs).toBe(50);
      expect(data.avg_pace_sec_per_km).toBe(300);
      expect(data.monthly_progress).toBeUndefined();
    });

    it('should support period=all without querying month/year start or monthly_progress', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ current_date: '2026-12-08' }] as never)
        .mockResolvedValueOnce([
          {
            total_runs: 120,
            total_distance_km: '1200',
            total_duration_min: 6000,
          },
        ] as never)
        .mockResolvedValueOnce([
          { date: '2025-10-10', distance_km: '42.2' },
        ] as never)
        .mockResolvedValueOnce([
          { date: '2025-05-01', pace_sec_per_km: '250' },
        ] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/running/stats?period=all',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.period).toBe('all');
      expect(data.personal_records.longest_run_km).toBe(42.2);
      expect(data.monthly_progress).toBeUndefined();
      expect(sql).toHaveBeenCalledTimes(4);
    });
  });

  describe('Response Data', () => {
    it('should return zeroed stats and current date defaults when no runs exist', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ current_date: '2026-12-08' }] as never)
        .mockResolvedValueOnce([{ month_start: '2026-12-01' }] as never)
        .mockResolvedValueOnce([
          { total_runs: 0, total_distance_km: '0', total_duration_min: 0 },
        ] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([{ target_km: '0', current_km: '0' }] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/running/stats',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        period: 'month',
        total_runs: 0,
        total_distance_km: 0,
        total_duration_min: 0,
        avg_pace_sec_per_km: 0,
        personal_records: {
          longest_run_km: 0,
          longest_run_date: '2026-12-08',
          fastest_pace_sec_per_km: 0,
          fastest_pace_date: '2026-12-08',
        },
        monthly_progress: {
          target_km: 0,
          current_km: 0,
          remaining_km: 0,
          progress_pct: 0,
        },
      });
    });
  });

  describe('Cache Headers', () => {
    it('should set Cache-Control to private, no-store', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ current_date: '2026-12-08' }] as never)
        .mockResolvedValueOnce([
          { total_runs: 0, total_distance_km: '0', total_duration_min: 0 },
        ] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/running/stats?period=all',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return non-leaking 500 on database error', async () => {
      vi.mocked(sql).mockRejectedValueOnce(
        new Error('FATAL: connection timeout to neon pooler')
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/workouts/running/stats',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to fetch running stats',
        code: 'INTERNAL_ERROR',
      });
      expect(JSON.stringify(data)).not.toContain('neon pooler');
    });
  });
});
