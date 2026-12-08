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

vi.mock('@/lib/user/profile', () => ({
  getBodyProfile: vi.fn(),
}));

vi.mock('@/lib/db/queries', () => ({
  qSleepVsFocusScatter: vi.fn(),
  qCoffeeInRange: vi.fn(),
}));

import { sql } from '@/lib/db/client';
import { getBodyProfile } from '@/lib/user/profile';
import { qSleepVsFocusScatter, qCoffeeInRange } from '@/lib/db/queries';

const AUTH_HEADERS = {
  'x-admin-secret': 'test-dashboard-secret-1234567890',
};

describe('GET /api/v1/dashboard/habits/sleep-quality', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.mocked(getBodyProfile).mockResolvedValue({
      weight_kg: 75,
      half_life_hours: 5,
      caffeine_sensitivity: 1.0,
      bioavailability: 0.9,
    });
    vi.mocked(qSleepVsFocusScatter).mockResolvedValue([]);
    vi.mocked(qCoffeeInRange).mockResolvedValue([]);
    vi.mocked(sql).mockResolvedValue([] as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Authentication', () => {
    it('should require authentication', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/sleep-quality'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(qSleepVsFocusScatter).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/sleep-quality',
        { headers: { 'x-admin-secret': 'invalid-secret' } }
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(qSleepVsFocusScatter).not.toHaveBeenCalled();
    });

    it('should accept valid x-admin-secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/sleep-quality',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(qSleepVsFocusScatter).toHaveBeenCalledWith(60);
    });
  });

  describe('Response Data', () => {
    it('should return empty data array when no sleep records exist', async () => {
      vi.mocked(qSleepVsFocusScatter).mockResolvedValueOnce([]);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/sleep-quality',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({ data: [] });
      expect(qCoffeeInRange).not.toHaveBeenCalled();
      expect(sql).not.toHaveBeenCalled();
    });

    it('should calculate residual midnight caffeine, previous-day workout flag, and filter empty points', async () => {
      vi.mocked(qSleepVsFocusScatter).mockResolvedValueOnce([
        { date: '2025-12-05', sleep_score: 82, focus_minutes: 150 },
        { date: '2025-12-06', sleep_score: 0, focus_minutes: 0 }, // filtered out (0 sleep & 0 caffeine)
        { date: '2025-12-07', sleep_score: 91, focus_minutes: 180 },
      ]);

      // Berlin midnight for 2025-12-05 (CET = UTC+1) is 2025-12-04T23:00:00.000Z.
      // An espresso (default 38ml * 2.1 mg/ml * 0.9 * 1.0 = 71.82 mg) 5h earlier
      // (exactly 1 half-life at 18:00Z) leaves 35.91 mg -> rounds to 36 mg.
      vi.mocked(qCoffeeInRange).mockResolvedValueOnce([
        {
          date: '2025-12-04',
          time: '2025-12-04T18:00:00.000Z',
          type: 'espresso',
          amount_ml: 0, // falls back to espresso default shotMl (38ml)
        },
      ]);

      // Workout on 2025-12-04 marks 2025-12-05 as prev_day_workout: true
      vi.mocked(sql).mockResolvedValueOnce([{ date: '2025-12-04' }] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/sleep-quality',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        data: [
          {
            date: '2025-12-05',
            sleep_score: 82,
            prev_caffeine_mg: 36,
            prev_day_workout: true,
          },
          {
            date: '2025-12-07',
            sleep_score: 91,
            prev_caffeine_mg: 0,
            prev_day_workout: false,
          },
        ],
      });
    });

    it('should drop entries that have both zero sleep_score and zero residual caffeine', async () => {
      vi.mocked(qSleepVsFocusScatter).mockResolvedValueOnce([
        { date: '2025-12-05', sleep_score: 0, focus_minutes: 0 },
        { date: '2025-12-06', sleep_score: 88, focus_minutes: 120 },
      ]);
      vi.mocked(qCoffeeInRange).mockResolvedValueOnce([]);
      vi.mocked(sql).mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/sleep-quality',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        data: [
          {
            date: '2025-12-06',
            sleep_score: 88,
            prev_caffeine_mg: 0,
            prev_day_workout: false,
          },
        ],
      });
    });
  });

  describe('Cache Headers', () => {
    it('should set private, no-store Cache-Control header', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/sleep-quality',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return 500 without leaking raw error details on database failure', async () => {
      vi.mocked(qSleepVsFocusScatter).mockRejectedValueOnce(
        new Error('Database timeout on days table')
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/sleep-quality',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to fetch sleep quality data',
        code: 'INTERNAL_ERROR',
      });
      expect(data.details).toBeUndefined();
    });
  });
});
