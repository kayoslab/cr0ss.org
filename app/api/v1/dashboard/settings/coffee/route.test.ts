import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/v1/dashboard/settings/coffee/route';

vi.mock('@/lib/contentful/api/coffee', () => ({
  getAllCoffeeDTO: vi.fn(),
}));

vi.mock('@/env', () => ({
  env: {
    DASHBOARD_API_SECRET: 'test-dashboard-secret-1234567890',
  },
}));

import { getAllCoffeeDTO } from '@/lib/contentful/api/coffee';

const AUTH_HEADERS = {
  'x-admin-secret': 'test-dashboard-secret-1234567890',
};

describe('GET /api/v1/dashboard/settings/coffee', () => {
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
        'http://localhost:3000/api/v1/dashboard/settings/coffee'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(getAllCoffeeDTO).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/settings/coffee',
        { headers: { 'x-admin-secret': 'wrong-secret' } }
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(getAllCoffeeDTO).not.toHaveBeenCalled();
    });

    it('should accept valid x-admin-secret', async () => {
      vi.mocked(getAllCoffeeDTO).mockResolvedValueOnce({ items: [] });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/settings/coffee',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
    });
  });

  describe('Query Parameters', () => {
    it('should default to page=1 and limit=20', async () => {
      vi.mocked(getAllCoffeeDTO).mockResolvedValueOnce({ items: [] });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/settings/coffee',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(getAllCoffeeDTO).toHaveBeenCalledWith(1, 20);
    });

    it('should forward custom page and limit parameters', async () => {
      vi.mocked(getAllCoffeeDTO).mockResolvedValueOnce({ items: [] });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/settings/coffee?page=2&limit=50',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(getAllCoffeeDTO).toHaveBeenCalledWith(2, 50);
    });

    it.each([
      'page=0',
      'page=-1',
      'page=1.5',
      'page=abc',
      'limit=0',
      'limit=101',
      'limit=10.5',
      'limit=xyz',
    ])('should return 400 for invalid query %s', async (query) => {
      const request = new Request(
        `http://localhost:3000/api/v1/dashboard/settings/coffee?${query}`,
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Invalid query parameters');
      expect(data.code).toBe('VALIDATION_ERROR');
      expect(getAllCoffeeDTO).not.toHaveBeenCalled();
    });
  });

  describe('Response Data', () => {
    it('should return empty items when no coffees exist', async () => {
      vi.mocked(getAllCoffeeDTO).mockResolvedValueOnce({ items: [] });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/settings/coffee',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({ items: [] });
    });

    it('should return populated coffee items', async () => {
      vi.mocked(getAllCoffeeDTO).mockResolvedValueOnce({
        items: [
          { id: 'cf-1', name: 'Ethiopia Worka', roaster: 'The Barn' },
          { id: 'cf-2', name: 'Kenya Nyeri', roaster: 'Bonanza' },
        ],
      });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/settings/coffee?page=1&limit=10',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        items: [
          { id: 'cf-1', name: 'Ethiopia Worka', roaster: 'The Barn' },
          { id: 'cf-2', name: 'Kenya Nyeri', roaster: 'Bonanza' },
        ],
      });
    });
  });

  describe('Cache Headers', () => {
    it('should set Cache-Control to private, no-store', async () => {
      vi.mocked(getAllCoffeeDTO).mockResolvedValueOnce({ items: [] });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/settings/coffee',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return non-leaking 500 when Contentful lookup fails', async () => {
      vi.mocked(getAllCoffeeDTO).mockRejectedValueOnce(
        new Error('Contentful GraphQL bearer token rejected')
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/settings/coffee',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to fetch coffee configuration',
        code: 'INTERNAL_ERROR',
      });
      expect(JSON.stringify(data)).not.toContain('bearer token');
    });
  });
});
