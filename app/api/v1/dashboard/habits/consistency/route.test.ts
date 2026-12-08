import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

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

describe('GET /api/v1/dashboard/habits/consistency', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('Authentication', () => {
    it('should require authentication', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(sql).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency',
        { headers: { 'x-admin-secret': 'wrong-secret' } }
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(sql).not.toHaveBeenCalled();
    });

    it('should accept valid x-admin-secret', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
    });
  });

  describe('Query Parameters', () => {
    it('should default to 7 days when days param is omitted', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.period_days).toBe(7);
    });

    it.each([1, 30, 90])(
      'should accept valid days=%i parameter',
      async (days) => {
        vi.mocked(sql)
          .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
          .mockResolvedValueOnce([] as never)
          .mockResolvedValueOnce([] as never);

        const request = new Request(
          `http://localhost:3000/api/v1/dashboard/habits/consistency?days=${days}`,
          { headers: AUTH_HEADERS }
        );
        const response = await GET(request);
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(data.period_days).toBe(days);
      }
    );

    it.each(['0', '-5', '91', 'abc', '7.5'])(
      'should return 400 for invalid days=%s',
      async (days) => {
        const request = new Request(
          `http://localhost:3000/api/v1/dashboard/habits/consistency?days=${days}`,
          { headers: AUTH_HEADERS }
        );
        const response = await GET(request);

        expect(response.status).toBe(400);
        const data = await response.json();
        expect(data.error).toBe('Invalid query parameters');
        expect(data.code).toBe('VALIDATION_ERROR');
        expect(data.details).toBeDefined();
        expect(sql).not.toHaveBeenCalled();
      }
    );
  });

  describe('Response Data', () => {
    it('should return 0% consistency with default targets when DB is empty', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency?days=7',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        period_days: 7,
        habits: [
          { name: 'Steps', target: 8000, days_met: 0, consistency_pct: 0 },
          { name: 'Reading', target: 30, days_met: 0, consistency_pct: 0 },
          { name: 'Outdoors', target: 30, days_met: 0, consistency_pct: 0 },
          { name: 'Writing', target: 30, days_met: 0, consistency_pct: 0 },
          { name: 'Coding', target: 30, days_met: 0, consistency_pct: 0 },
        ],
      });
    });

    it('should calculate consistency percentages against default targets', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([] as never) // default targets
        .mockResolvedValueOnce([
          {
            steps: 10000,
            reading_minutes: 45,
            outdoor_minutes: 20,
            writing_minutes: 30,
            coding_minutes: 120,
          },
          {
            steps: 8000,
            reading_minutes: 15,
            outdoor_minutes: 35,
            writing_minutes: 0,
            coding_minutes: 60,
          },
          {
            steps: 5000,
            reading_minutes: 30,
            outdoor_minutes: 30,
            writing_minutes: 40,
            coding_minutes: 30,
          },
          {
            steps: 9000,
            reading_minutes: 0,
            outdoor_minutes: null,
            writing_minutes: 30,
            coding_minutes: 45,
          },
        ] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency?days=4',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        period_days: 4,
        habits: [
          { name: 'Steps', target: 8000, days_met: 3, consistency_pct: 75 },
          { name: 'Reading', target: 30, days_met: 2, consistency_pct: 50 },
          { name: 'Outdoors', target: 30, days_met: 2, consistency_pct: 50 },
          { name: 'Writing', target: 30, days_met: 3, consistency_pct: 75 },
          { name: 'Coding', target: 30, days_met: 4, consistency_pct: 100 },
        ],
      });
    });

    it('should use custom monthly_goals daily targets when configured', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([
          { kind: 'steps', target: '10000' },
          { kind: 'reading_minutes', target: '60' },
          { kind: 'outdoor_minutes', target: '45' },
          { kind: 'writing_minutes', target: '20' },
          { kind: 'coding_minutes', target: '90' },
        ] as never)
        .mockResolvedValueOnce([
          {
            steps: 9500,
            reading_minutes: 60,
            outdoor_minutes: 50,
            writing_minutes: 25,
            coding_minutes: 60,
          },
        ] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency?days=2',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.habits).toEqual([
        { name: 'Steps', target: 10000, days_met: 0, consistency_pct: 0 },
        { name: 'Reading', target: 60, days_met: 1, consistency_pct: 50 },
        { name: 'Outdoors', target: 45, days_met: 1, consistency_pct: 50 },
        { name: 'Writing', target: 20, days_met: 1, consistency_pct: 50 },
        { name: 'Coding', target: 90, days_met: 0, consistency_pct: 0 },
      ]);
    });
  });

  describe('Europe/Berlin Date Window', () => {
    it('should use Europe/Berlin calendar dates after Berlin midnight in CET (UTC+1)', async () => {
      vi.useFakeTimers();
      // 2025-12-04T23:30:00.000Z is 2025-12-05 00:30 in Europe/Berlin (still Dec 4 in UTC)
      vi.setSystemTime(new Date('2025-12-04T23:30:00.000Z'));

      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency?days=7',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      // 3rd SQL call is the days range query: WHERE date >= ${startStr}::date AND date <= ${endStr}::date
      const daysQueryArgs = vi.mocked(sql).mock.calls[2];
      expect(daysQueryArgs[1]).toBe('2025-11-29');
      expect(daysQueryArgs[2]).toBe('2025-12-05');
    });

    it('should query only the Berlin day when days=1 after Berlin midnight', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2025-12-04T23:30:00.000Z'));

      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency?days=1',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const daysQueryArgs = vi.mocked(sql).mock.calls[2];
      expect(daysQueryArgs[1]).toBe('2025-12-05');
      expect(daysQueryArgs[2]).toBe('2025-12-05');
    });

    it('should use Europe/Berlin calendar dates after Berlin midnight in CEST (UTC+2)', async () => {
      vi.useFakeTimers();
      // 2025-07-04T22:30:00.000Z is 2025-07-05 00:30 in Europe/Berlin (still Jul 4 in UTC)
      vi.setSystemTime(new Date('2025-07-04T22:30:00.000Z'));

      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-07-01' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency?days=7',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const daysQueryArgs = vi.mocked(sql).mock.calls[2];
      expect(daysQueryArgs[1]).toBe('2025-06-29');
      expect(daysQueryArgs[2]).toBe('2025-07-05');
    });
  });

  describe('Cache Headers', () => {
    it('should set private, no-store Cache-Control header', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return 500 without leaking raw error details on database failure', async () => {
      vi.mocked(sql).mockRejectedValueOnce(
        new Error('Database connection failed: sensitive host info')
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/consistency',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to fetch habits consistency',
        code: 'INTERNAL_ERROR',
      });
      expect(data.details).toBeUndefined();
    });
  });
});
