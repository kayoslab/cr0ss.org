import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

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

describe('GET /api/v1/dashboard/habits/trends', () => {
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
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=steps'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(sql).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=steps',
        { headers: { 'x-admin-secret': 'wrong-secret' } }
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(sql).not.toHaveBeenCalled();
    });

    it('should accept valid x-admin-secret', async () => {
      vi.mocked(sql).mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=steps',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
    });
  });

  describe('Query Parameters', () => {
    it('should return 400 when habits parameter is missing', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Missing required parameter: habits');
      expect(data.code).toBe('VALIDATION_ERROR');
      expect(sql).not.toHaveBeenCalled();
    });

    it('should return 400 when habits contains only commas and whitespace', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=,%20,',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Invalid habits parameter');
      expect(data.code).toBe('VALIDATION_ERROR');
      expect(sql).not.toHaveBeenCalled();
    });

    it('should return 400 for unknown habit column names', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=steps,nonexistent_col',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Invalid habit names');
      expect(data.code).toBe('VALIDATION_ERROR');
      expect(String(data.details)).toContain('nonexistent_col');
      expect(sql).not.toHaveBeenCalled();
    });

    it.each(['0', '-1', '91', 'invalid', '14.5'])(
      'should return 400 for invalid days=%s',
      async (days) => {
        const request = new Request(
          `http://localhost:3000/api/v1/dashboard/habits/trends?habits=steps&days=${days}`,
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

    it('should default days to 14 and accept custom valid days with trimmed habit names', async () => {
      vi.mocked(sql).mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=%20steps%20,%20focus_minutes%20&days=30',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(sql.unsafe).toHaveBeenCalledWith(
        'COALESCE(steps, 0)::int as steps, COALESCE(focus_minutes, 0)::int as focus_minutes'
      );
    });
  });

  describe('Response Data', () => {
    it('should return empty trends array when DB returns no rows', async () => {
      vi.mocked(sql).mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=steps,reading_minutes',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({ trends: [] });
    });

    it('should map populated rows into daily habit trend series', async () => {
      vi.mocked(sql).mockResolvedValueOnce([
        { date: '2025-12-03', steps: 9500, reading_minutes: 40 },
        { date: '2025-12-04', steps: 11200, reading_minutes: 0 },
        { date: '2025-12-05', steps: null, reading_minutes: 30 },
      ] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=steps,reading_minutes&days=7',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        trends: [
          {
            date: '2025-12-03',
            values: { steps: 9500, reading_minutes: 40 },
          },
          {
            date: '2025-12-04',
            values: { steps: 11200, reading_minutes: 0 },
          },
          {
            date: '2025-12-05',
            values: { steps: 0, reading_minutes: 30 },
          },
        ],
      });
    });
  });

  describe('Europe/Berlin Date Window', () => {
    it('should use Europe/Berlin calendar dates after Berlin midnight in CET (UTC+1)', async () => {
      vi.useFakeTimers();
      // 2025-12-04T23:30:00.000Z is 2025-12-05 00:30 in Europe/Berlin (still Dec 4 in UTC)
      vi.setSystemTime(new Date('2025-12-04T23:30:00.000Z'));
      vi.mocked(sql).mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=steps&days=14',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      // SQL template params: [strings, unsafe(columns), startStr, endStr]
      const daysQueryArgs = vi.mocked(sql).mock.calls[0];
      expect(daysQueryArgs[2]).toBe('2025-11-22');
      expect(daysQueryArgs[3]).toBe('2025-12-05');
    });

    it('should use Europe/Berlin calendar dates after Berlin midnight in CEST (UTC+2)', async () => {
      vi.useFakeTimers();
      // 2025-07-04T22:30:00.000Z is 2025-07-05 00:30 in Europe/Berlin (still Jul 4 in UTC)
      vi.setSystemTime(new Date('2025-07-04T22:30:00.000Z'));
      vi.mocked(sql).mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=steps&days=7',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      const daysQueryArgs = vi.mocked(sql).mock.calls[0];
      expect(daysQueryArgs[2]).toBe('2025-06-29');
      expect(daysQueryArgs[3]).toBe('2025-07-05');
    });
  });

  describe('Cache Headers', () => {
    it('should set private, no-store Cache-Control header', async () => {
      vi.mocked(sql).mockResolvedValueOnce([] as never);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=steps',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return 500 without leaking raw error details on database failure', async () => {
      vi.mocked(sql).mockRejectedValueOnce(
        new Error('Postgres syntax error near secret table')
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/habits/trends?habits=steps',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to fetch habits trends',
        code: 'INTERNAL_ERROR',
      });
      expect(data.details).toBeUndefined();
    });
  });
});
