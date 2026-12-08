import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/v1/dashboard/countries/route';
import type { VisitedCountryRecord } from '@/lib/db/countries';

vi.mock('@/lib/contentful/api/country', () => ({
  getAllCountries: vi.fn(),
}));

vi.mock('@/lib/db/countries', () => ({
  getVisitedCountriesMap: vi.fn(),
}));

vi.mock('@/env', () => ({
  env: {
    DASHBOARD_API_SECRET: 'test-dashboard-secret-1234567890',
  },
}));

import { getAllCountries } from '@/lib/contentful/api/country';
import { getVisitedCountriesMap } from '@/lib/db/countries';

const AUTH_HEADERS = {
  'x-admin-secret': 'test-dashboard-secret-1234567890',
};

function makeVisit(
  code: string,
  first: string,
  last: string,
  count: number
): VisitedCountryRecord {
  return {
    id: 1,
    country_code: code,
    first_visited: new Date(first),
    last_visited: new Date(last),
    visit_count: count,
    created_at: new Date(first),
    updated_at: new Date(last),
  };
}

describe('GET /api/v1/dashboard/countries', () => {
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
        'http://localhost:3000/api/v1/dashboard/countries'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(getAllCountries).not.toHaveBeenCalled();
      expect(getVisitedCountriesMap).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/countries',
        { headers: { 'x-admin-secret': 'wrong-secret' } }
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(getAllCountries).not.toHaveBeenCalled();
    });

    it('should accept valid x-admin-secret', async () => {
      vi.mocked(getAllCountries).mockResolvedValueOnce([]);
      vi.mocked(getVisitedCountriesMap).mockResolvedValueOnce(new Map());

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/countries',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
    });
  });

  describe('Query Parameters', () => {
    it.each(['yes', '1', 'all', ''])(
      'should return 400 for invalid visited=%s',
      async (visited) => {
        const request = new Request(
          `http://localhost:3000/api/v1/dashboard/countries?visited=${visited}`,
          { headers: AUTH_HEADERS }
        );
        const response = await GET(request);

        expect(response.status).toBe(400);
        const data = await response.json();
        expect(data.error).toBe('Invalid query parameters');
        expect(data.code).toBe('VALIDATION_ERROR');
        expect(getAllCountries).not.toHaveBeenCalled();
      }
    );

    it('should filter to only visited countries when visited=true', async () => {
      vi.mocked(getAllCountries).mockResolvedValueOnce([
        { id: 'de', name: 'Germany', data: { path: 'M0 0' } },
        { id: 'jp', name: 'Japan', data: { path: 'M1 1' } },
        { id: 'fr', name: 'France', data: { path: 'M2 2' } },
      ]);
      vi.mocked(getVisitedCountriesMap).mockResolvedValueOnce(
        new Map([
          ['DE', makeVisit('DE', '2024-01-10', '2025-05-01', 12)],
          ['JP', makeVisit('JP', '2025-10-01', '2025-10-15', 2)],
        ])
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/countries?visited=true',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        countries: [
          {
            id: 'jp',
            name: 'Japan',
            path: 'M1 1',
            visited: true,
            firstVisited: '2025-10-01',
            lastVisited: '2025-10-15',
            visitCount: 2,
          },
          {
            id: 'de',
            name: 'Germany',
            path: 'M0 0',
            visited: true,
            firstVisited: '2024-01-10',
            lastVisited: '2025-05-01',
            visitCount: 12,
          },
        ],
        total: 2,
        visited_count: 2,
      });
    });

    it('should filter to only unvisited countries when visited=false', async () => {
      vi.mocked(getAllCountries).mockResolvedValueOnce([
        { id: 'DE', name: 'Germany', data: { path: 'M0 0' } },
        { id: 'FR', name: 'France', data: { path: 'M2 2' } },
      ]);
      vi.mocked(getVisitedCountriesMap).mockResolvedValueOnce(
        new Map([['DE', makeVisit('DE', '2024-01-10', '2025-05-01', 12)]])
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/countries?visited=false',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        countries: [{ id: 'FR', name: 'France', path: 'M2 2', visited: false }],
        total: 1,
        visited_count: 0,
      });
    });
  });

  describe('Response Data', () => {
    it('should return empty counts when no countries exist', async () => {
      vi.mocked(getAllCountries).mockResolvedValueOnce([]);
      vi.mocked(getVisitedCountriesMap).mockResolvedValueOnce(new Map());

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/countries',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        countries: [],
        total: 0,
        visited_count: 0,
      });
    });

    it('should return visited countries sorted by lastVisited followed by unvisited by default', async () => {
      vi.mocked(getAllCountries).mockResolvedValueOnce([
        { id: 'FR', name: 'France', data: { path: 'M2 2' } },
        { id: 'DE', name: 'Germany', data: { path: 'M0 0' } },
        { id: 'JP', name: 'Japan', data: { path: 'M1 1' } },
      ]);
      vi.mocked(getVisitedCountriesMap).mockResolvedValueOnce(
        new Map([
          ['DE', makeVisit('DE', '2024-01-10', '2025-05-01', 12)],
          ['JP', makeVisit('JP', '2025-10-01', '2025-10-15', 2)],
        ])
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/countries',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.total).toBe(3);
      expect(data.visited_count).toBe(2);
      expect(data.countries.map((c: { id: string }) => c.id)).toEqual([
        'JP',
        'DE',
        'FR',
      ]);
    });
  });

  describe('Cache Headers', () => {
    it('should set Cache-Control to private, no-store', async () => {
      vi.mocked(getAllCountries).mockResolvedValueOnce([]);
      vi.mocked(getVisitedCountriesMap).mockResolvedValueOnce(new Map());

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/countries',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return non-leaking 500 when fetching countries fails', async () => {
      vi.mocked(getAllCountries).mockRejectedValueOnce(
        new Error('Contentful token expired')
      );
      vi.mocked(getVisitedCountriesMap).mockResolvedValueOnce(new Map());

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/countries',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to fetch countries',
        code: 'INTERNAL_ERROR',
      });
      expect(JSON.stringify(data)).not.toContain('Contentful token');
    });
  });
});
