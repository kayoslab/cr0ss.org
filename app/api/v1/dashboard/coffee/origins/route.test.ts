import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/v1/dashboard/coffee/origins/route';

vi.mock('@/lib/db/queries', () => ({
  qCoffeeOriginThisWeek: vi.fn(),
  qCoffeeEventsForDayWithLookback: vi.fn(),
}));

vi.mock('@/env', () => ({
  env: {
    DASHBOARD_API_SECRET: 'test-dashboard-secret-1234567890',
  },
}));

import { qCoffeeOriginThisWeek } from '@/lib/db/queries';

const AUTH_HEADERS = {
  'x-admin-secret': 'test-dashboard-secret-1234567890',
};

describe('GET /api/v1/dashboard/coffee/origins', () => {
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
        'http://localhost:3000/api/v1/dashboard/coffee/origins'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(qCoffeeOriginThisWeek).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/coffee/origins',
        { headers: { 'x-admin-secret': 'wrong-secret' } }
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(qCoffeeOriginThisWeek).not.toHaveBeenCalled();
    });

    it('should accept valid x-admin-secret', async () => {
      vi.mocked(qCoffeeOriginThisWeek).mockResolvedValueOnce([]);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/coffee/origins',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
    });
  });

  describe('Response Data', () => {
    it('should return an empty origins array when no coffee was logged this week', async () => {
      vi.mocked(qCoffeeOriginThisWeek).mockResolvedValueOnce([]);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/coffee/origins',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({ origins: [] });
    });

    it('should return populated coffee origin counts', async () => {
      vi.mocked(qCoffeeOriginThisWeek).mockResolvedValueOnce([
        { name: 'Ethiopia', value: 5 },
        { name: 'Colombia', value: 3 },
      ]);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/coffee/origins',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        origins: [
          { name: 'Ethiopia', value: 5 },
          { name: 'Colombia', value: 3 },
        ],
      });
    });
  });

  describe('Cache Headers', () => {
    it('should set Cache-Control to private, no-store', async () => {
      vi.mocked(qCoffeeOriginThisWeek).mockResolvedValueOnce([]);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/coffee/origins',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return non-leaking 500 on query error', async () => {
      vi.mocked(qCoffeeOriginThisWeek).mockRejectedValueOnce(
        new Error('sensitive neon connection string leaked')
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/coffee/origins',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to fetch coffee origins',
        code: 'INTERNAL_ERROR',
      });
      expect(JSON.stringify(data)).not.toContain('sensitive');
    });
  });
});
