import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/v1/dashboard/insights/route';
import type { DiscoveredCorrelation } from '@/lib/insights/correlation-discovery';

vi.mock('@/lib/insights/correlation-discovery', () => ({
  discoverCorrelations: vi.fn(),
}));

vi.mock('@/env', () => ({
  env: {
    DASHBOARD_API_SECRET: 'test-dashboard-secret-1234567890',
  },
}));

import { discoverCorrelations } from '@/lib/insights/correlation-discovery';

const AUTH_HEADERS = {
  'x-admin-secret': 'test-dashboard-secret-1234567890',
};

const SAMPLE_CORRELATION: DiscoveredCorrelation = {
  metricA: {
    key: 'sleepScore',
    label: 'Sleep Score',
    description: 'Sleep quality score (0-100)',
    unit: 'points',
  },
  metricB: {
    key: 'focusMinutes',
    label: 'Focus Time',
    description: 'Deep focus work time',
    unit: 'minutes',
  },
  correlation: {
    r: 0.62,
    pValue: 0.004,
    n: 45,
    confidence: 'strong',
    strength: 'moderate',
  },
  dateRange: {
    start: '2026-09-09',
    end: '2026-12-08',
  },
  interpretation: 'Higher Sleep Score is associated with more Focus Time.',
};

describe('GET /api/v1/dashboard/insights', () => {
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
        'http://localhost:3000/api/v1/dashboard/insights'
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(discoverCorrelations).not.toHaveBeenCalled();
    });

    it('should reject an invalid secret', async () => {
      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/insights',
        { headers: { 'x-admin-secret': 'wrong-secret' } }
      );
      const response = await GET(request);

      expect(response.status).toBe(401);
      expect(discoverCorrelations).not.toHaveBeenCalled();
    });

    it('should accept valid x-admin-secret', async () => {
      vi.mocked(discoverCorrelations).mockResolvedValueOnce([]);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/insights',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(200);
    });
  });

  describe('Query Parameters', () => {
    it('should apply default days=90, p_value_threshold=0.1, min_abs_r=0.3', async () => {
      vi.mocked(discoverCorrelations).mockResolvedValueOnce([]);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/insights',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(discoverCorrelations).toHaveBeenCalledWith({
        days: 90,
        pValueThreshold: 0.1,
        minAbsR: 0.3,
      });
      expect(data.metadata).toEqual({
        days_analyzed: 90,
        min_correlation: 0.3,
        p_value_threshold: 0.1,
      });
    });

    it('should pass custom validated parameters to discoverCorrelations', async () => {
      vi.mocked(discoverCorrelations).mockResolvedValueOnce([]);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/insights?days=30&p_value_threshold=0.05&min_abs_r=0.5',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(discoverCorrelations).toHaveBeenCalledWith({
        days: 30,
        pValueThreshold: 0.05,
        minAbsR: 0.5,
      });
      expect(data.metadata).toEqual({
        days_analyzed: 30,
        min_correlation: 0.5,
        p_value_threshold: 0.05,
      });
    });

    it.each([
      'days=6',
      'days=366',
      'days=14.5',
      'days=abc',
      'p_value_threshold=-0.1',
      'p_value_threshold=1.1',
      'min_abs_r=-0.2',
      'min_abs_r=1.5',
    ])('should return 400 for invalid query %s', async (query) => {
      const request = new Request(
        `http://localhost:3000/api/v1/dashboard/insights?${query}`,
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Invalid query parameters');
      expect(data.code).toBe('VALIDATION_ERROR');
      expect(discoverCorrelations).not.toHaveBeenCalled();
    });
  });

  describe('Response Data', () => {
    it('should return empty correlations when none meet thresholds', async () => {
      vi.mocked(discoverCorrelations).mockResolvedValueOnce([]);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/insights',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        correlations: [],
        metadata: {
          days_analyzed: 90,
          min_correlation: 0.3,
          p_value_threshold: 0.1,
        },
      });
    });

    it('should return populated correlations and metadata', async () => {
      vi.mocked(discoverCorrelations).mockResolvedValueOnce([
        SAMPLE_CORRELATION,
      ]);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/insights?days=60&p_value_threshold=0.01&min_abs_r=0.4',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        correlations: [SAMPLE_CORRELATION],
        metadata: {
          days_analyzed: 60,
          min_correlation: 0.4,
          p_value_threshold: 0.01,
        },
      });
    });
  });

  describe('Cache Headers', () => {
    it('should set Cache-Control to private, no-store', async () => {
      vi.mocked(discoverCorrelations).mockResolvedValueOnce([]);

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/insights',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    });
  });

  describe('Error Handling', () => {
    it('should return non-leaking 500 when correlation discovery fails', async () => {
      vi.mocked(discoverCorrelations).mockRejectedValueOnce(
        new Error('internal SQL stack trace detail')
      );

      const request = new Request(
        'http://localhost:3000/api/v1/dashboard/insights',
        { headers: AUTH_HEADERS }
      );
      const response = await GET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toEqual({
        error: 'Failed to discover correlations',
        code: 'INTERNAL_ERROR',
      });
      expect(JSON.stringify(data)).not.toContain('SQL stack trace');
    });
  });
});
