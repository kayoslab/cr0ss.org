import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/v1/dashboard/location/route';
import type { LocationHistoryRecord } from '@/lib/db/location';

vi.mock('@/lib/db/location', () => ({
  getCurrentLocation: vi.fn(),
}));

vi.mock('@/env', () => ({
  env: {
    DASHBOARD_API_SECRET: 'test-dashboard-secret-1234567890',
  },
}));

import { getCurrentLocation } from '@/lib/db/location';

const AUTH_HEADERS = {
  'x-admin-secret': 'test-dashboard-secret-1234567890',
};

describe('GET /api/v1/dashboard/location', () => {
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
        'http://localhost:3000/api/v1/dashboard/location'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(getCurrentLocation).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/location',
        { headers: { 'x-admin-secret': 'wrong-secret' } }
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(getCurrentLocation).not.toHaveBeenCalled();
    });
  });

  describe('Response Data', () => {
    it('should return 404 NOT_FOUND when no location data exists', async () => {
      vi.mocked(getCurrentLocation).mockResolvedValueOnce(null);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/location',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data).toEqual({
        error: 'No location data available',
        code: 'NOT_FOUND',
      });
    });

    it('should return populated location with weather and coerce numeric values', async () => {
      const record: LocationHistoryRecord = {
        id: 1,
        logged_at: new Date('2026-12-08T08:30:00.000Z'),
        latitude: 52.52,
        longitude: 13.405,
        temp_celsius: 4.2,
        feels_like_celsius: 1.5,
        humidity: 82,
        cloudiness: 75,
        weather_main: 'Clouds',
        weather_description: 'broken clouds',
        wind_speed_mps: 3.6,
        weather_raw: null,
        country_code: 'DE',
        created_at: new Date('2026-12-08T08:30:00.000Z'),
      };
      vi.mocked(getCurrentLocation).mockResolvedValueOnce(record);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/location',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        latitude: 52.52,
        longitude: 13.405,
        logged_at: '2026-12-08T08:30:00.000Z',
        temp_celsius: 4.2,
        feels_like_celsius: 1.5,
        humidity: 82,
        cloudiness: 75,
        weather_main: 'Clouds',
        weather_description: 'broken clouds',
      });
    });

    it('should handle nullable weather fields', async () => {
      const record: LocationHistoryRecord = {
        id: 2,
        logged_at: new Date('2026-12-08T09:00:00.000Z'),
        latitude: 48.1351,
        longitude: 11.582,
        temp_celsius: null,
        feels_like_celsius: null,
        humidity: null,
        cloudiness: null,
        weather_main: null,
        weather_description: null,
        wind_speed_mps: null,
        weather_raw: null,
        country_code: 'DE',
        created_at: new Date('2026-12-08T09:00:00.000Z'),
      };
      vi.mocked(getCurrentLocation).mockResolvedValueOnce(record);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/location',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        latitude: 48.1351,
        longitude: 11.582,
        logged_at: '2026-12-08T09:00:00.000Z',
        temp_celsius: null,
        feels_like_celsius: null,
        humidity: null,
        cloudiness: null,
        weather_main: null,
        weather_description: null,
      });
    });
  });

  describe('Cache Headers', () => {
    it('should set Cache-Control to private, no-store on 200 responses', async () => {
      vi.mocked(getCurrentLocation).mockResolvedValueOnce({
        id: 1,
        logged_at: new Date('2026-12-08T08:30:00.000Z'),
        latitude: 52.52,
        longitude: 13.405,
        temp_celsius: 4.2,
        feels_like_celsius: 1.5,
        humidity: 82,
        cloudiness: 75,
        weather_main: 'Clouds',
        weather_description: 'broken clouds',
        wind_speed_mps: 3.6,
        weather_raw: null,
        country_code: 'DE',
        created_at: new Date('2026-12-08T08:30:00.000Z'),
      });

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/location',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return non-leaking 500 on database error', async () => {
      vi.mocked(getCurrentLocation).mockRejectedValueOnce(
        new Error('secret db host unreachable')
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/location',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to fetch location',
        code: 'INTERNAL_ERROR',
      });
      expect(JSON.stringify(data)).not.toContain('secret db host');
    });
  });
});
