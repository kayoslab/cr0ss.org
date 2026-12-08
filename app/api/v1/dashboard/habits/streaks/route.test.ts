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

describe('GET /api/v1/dashboard/habits/streaks', () => {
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
        'http://localhost:3000/api/v1/dashboard/habits/streaks'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(sql).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/streaks',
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
        'http://localhost:3000/api/v1/dashboard/habits/streaks',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
    });
  });

  describe('Response Data', () => {
    it('should return zero streaks with default targets when DB is empty', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/streaks',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        streaks: [
          { habit: 'Steps', target: 8000, current: 0, longest: 0 },
          { habit: 'Reading', target: 30, current: 0, longest: 0 },
          { habit: 'Outdoors', target: 30, current: 0, longest: 0 },
          { habit: 'Writing', target: 30, current: 0, longest: 0 },
          { habit: 'Coding', target: 30, current: 0, longest: 0 },
        ],
      });
    });

    it('should calculate current and longest streaks from descending day rows', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([] as never) // default targets
        .mockResolvedValueOnce([
          // Most recent day first (ORDER BY date DESC)
          {
            date: '2025-12-05',
            steps: 9000, // met
            reading_minutes: 10, // missed
            outdoor_minutes: 30, // met
            writing_minutes: 0, // missed
            coding_minutes: 60, // met
          },
          {
            date: '2025-12-04',
            steps: 7000, // missed
            reading_minutes: 45, // met
            outdoor_minutes: 40, // met
            writing_minutes: 0, // missed
            coding_minutes: 45, // met
          },
          {
            date: '2025-12-03',
            steps: 10000, // met
            reading_minutes: 30, // met
            outdoor_minutes: 0, // missed
            writing_minutes: 0, // missed
            coding_minutes: 30, // met
          },
          {
            date: '2025-12-02',
            steps: 8500, // met
            reading_minutes: 60, // met
            outdoor_minutes: 35, // met
            writing_minutes: null, // missed
            coding_minutes: 30, // met
          },
        ] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/streaks',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        streaks: [
          { habit: 'Steps', target: 8000, current: 1, longest: 2 },
          { habit: 'Reading', target: 30, current: 0, longest: 3 },
          { habit: 'Outdoors', target: 30, current: 2, longest: 2 },
          { habit: 'Writing', target: 30, current: 0, longest: 0 },
          { habit: 'Coding', target: 30, current: 4, longest: 4 },
        ],
      });
    });

    it('should apply custom monthly_goals targets when configured', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([
          { kind: 'steps', target: '12000' },
          { kind: 'reading_minutes', target: '20' },
          { kind: 'outdoor_minutes', target: '60' },
          { kind: 'writing_minutes', target: '15' },
          { kind: 'coding_minutes', target: '120' },
        ] as never)
        .mockResolvedValueOnce([
          {
            date: '2025-12-05',
            steps: 10000, // below 12000
            reading_minutes: 25, // meets 20
            outdoor_minutes: 60, // meets 60
            writing_minutes: 15, // meets 15
            coding_minutes: 90, // below 120
          },
        ] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/streaks',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.streaks).toEqual([
        { habit: 'Steps', target: 12000, current: 0, longest: 0 },
        { habit: 'Reading', target: 20, current: 1, longest: 1 },
        { habit: 'Outdoors', target: 60, current: 1, longest: 1 },
        { habit: 'Writing', target: 15, current: 1, longest: 1 },
        { habit: 'Coding', target: 120, current: 0, longest: 0 },
      ]);
    });
  });

  describe('Cache Headers', () => {
    it('should set private, no-store Cache-Control header', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ month_start: '2025-12-01' }] as never)
        .mockResolvedValueOnce([] as never)
        .mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/streaks',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return 500 without leaking raw error details on database failure', async () => {
      vi.mocked(sql).mockRejectedValueOnce(
        new Error('Neon socket closed unexpectedly')
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/streaks',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to fetch habits streaks',
        code: 'INTERNAL_ERROR',
      });
      expect(data.details).toBeUndefined();
    });
  });
});
