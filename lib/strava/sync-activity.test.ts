import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StravaActivity, WorkoutUpsert } from '@/lib/db/validation';

vi.mock('@/lib/db/client', () => ({
  sql: vi.fn(),
}));

import { sql } from '@/lib/db/client';
import {
  STRAVA_RUNNING_TYPES,
  deleteStravaWorkout,
  isStravaRunningActivity,
  logStravaSyncError,
  logStravaSyncSuccess,
  syncStravaActivity,
  upsertStravaWorkout,
} from '@/lib/strava/sync-activity';

function makeActivity(overrides: Partial<StravaActivity> = {}): StravaActivity {
  return {
    id: '987654321012345',
    name: 'Tempo Run',
    type: 'Run',
    start_date: '2026-05-01T06:00:00Z',
    start_date_local: '2026-05-01T08:00:00Z',
    timezone: '(GMT+02:00) Europe/Berlin',
    distance: 10000,
    moving_time: 3000,
    elapsed_time: 3050,
    total_elevation_gain: 65,
    average_speed: 3.33,
    max_speed: 4.2,
    average_heartrate: 152,
    max_heartrate: 174,
    average_cadence: 86,
    description: 'Felt strong',
    ...overrides,
  };
}

function makeWorkout(overrides: Partial<WorkoutUpsert> = {}): WorkoutUpsert {
  return {
    date: '2026-05-01',
    workout_type: 'running',
    duration_min: 50,
    intensity: 'high',
    perceived_effort: 6,
    details: {
      distance_m: 10000,
      name: 'Tempo Run',
      pace_sec_per_km: 300,
    },
    notes: 'Felt strong',
    source: 'strava',
    external_id: '987654321012345',
    ...overrides,
  };
}

function getQueryText(callIndex: number): string {
  const [strings] = vi.mocked(sql).mock.calls[callIndex];
  return Array.isArray(strings) ? strings.join(' ') : String(strings);
}

describe('lib/strava/sync-activity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.mocked(sql).mockResolvedValue([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('isStravaRunningActivity', () => {
    it.each(STRAVA_RUNNING_TYPES)('accepts running type %s', (type) => {
      expect(isStravaRunningActivity({ type })).toBe(true);
    });

    it.each(['Ride', 'Swim', 'Hike', 'Workout', 'Yoga'])(
      'rejects non-running type %s',
      (type) => {
        expect(isStravaRunningActivity({ type })).toBe(false);
      }
    );
  });

  describe('upsertStravaWorkout', () => {
    it('inserts a new workout when no matching external_id exists', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([]) // SELECT existing
        .mockResolvedValueOnce([]); // INSERT

      const workout = makeWorkout();
      const outcome = await upsertStravaWorkout(workout);

      expect(outcome).toBe('inserted');
      expect(sql).toHaveBeenCalledTimes(2);
      expect(getQueryText(0)).toContain('SELECT id FROM workouts');
      expect(getQueryText(1)).toContain('INSERT INTO workouts');

      const insertArgs = vi.mocked(sql).mock.calls[1].slice(1);
      expect(insertArgs).toEqual([
        '2026-05-01',
        'running',
        50,
        'high',
        6,
        JSON.stringify(workout.details),
        'Felt strong',
        '987654321012345',
      ]);
    });

    it('updates an existing workout when external_id already exists', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ id: 42 }]) // SELECT existing
        .mockResolvedValueOnce([]); // UPDATE

      const workout = makeWorkout({
        intensity: undefined,
        perceived_effort: undefined,
        notes: undefined,
      });
      const outcome = await upsertStravaWorkout(workout);

      expect(outcome).toBe('updated');
      expect(sql).toHaveBeenCalledTimes(2);
      expect(getQueryText(1)).toContain('UPDATE workouts');

      const updateArgs = vi.mocked(sql).mock.calls[1].slice(1);
      expect(updateArgs).toEqual([
        '2026-05-01',
        'running',
        50,
        null,
        null,
        JSON.stringify(workout.details),
        null,
        '987654321012345',
      ]);
    });
  });

  describe('deleteStravaWorkout', () => {
    it('deletes the matching Strava workout by external_id', async () => {
      await deleteStravaWorkout('123456');

      expect(sql).toHaveBeenCalledTimes(1);
      expect(getQueryText(0)).toContain('DELETE FROM workouts');
      expect(vi.mocked(sql).mock.calls[0].slice(1)).toEqual(['123456']);
    });
  });

  describe('sync log helpers', () => {
    it('logs sync success with athlete, activity, and event type', async () => {
      await logStravaSyncSuccess({
        athleteId: '111',
        activityId: '222',
        eventType: 'update',
      });

      expect(sql).toHaveBeenCalledTimes(1);
      expect(getQueryText(0)).toContain('INSERT INTO strava_sync_log');
      expect(getQueryText(0)).toContain("'success'");
      expect(vi.mocked(sql).mock.calls[0].slice(1)).toEqual([
        '111',
        '222',
        'update',
      ]);
    });

    it('logs Error message on sync error', async () => {
      await logStravaSyncError({
        athleteId: '111',
        activityId: '222',
        eventType: 'create',
        error: new Error('Strava rate limit'),
      });

      expect(sql).toHaveBeenCalledTimes(1);
      expect(getQueryText(0)).toContain('INSERT INTO strava_sync_log');
      expect(getQueryText(0)).toContain("'error'");
      expect(vi.mocked(sql).mock.calls[0].slice(1)).toEqual([
        '111',
        '222',
        'create',
        'Strava rate limit',
      ]);
    });

    it('falls back to "Unknown error" for non-Error failures', async () => {
      await logStravaSyncError({
        athleteId: '111',
        activityId: '222',
        eventType: 'delete',
        error: 'unexpected string failure',
      });

      expect(vi.mocked(sql).mock.calls[0].slice(1)).toEqual([
        '111',
        '222',
        'delete',
        'Unknown error',
      ]);
    });
  });

  describe('syncStravaActivity', () => {
    it('skips non-running activities without touching the database', async () => {
      const result = await syncStravaActivity({
        athleteId: '111',
        activity: makeActivity({ type: 'Ride' }),
        eventType: 'create',
      });

      expect(result).toBe('skipped');
      expect(sql).not.toHaveBeenCalled();
    });

    it('transforms, inserts, and logs running activities with intensity, perceived_effort, pace_sec_per_km, and name', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([]) // SELECT existing
        .mockResolvedValueOnce([]) // INSERT workout
        .mockResolvedValueOnce([]); // INSERT strava_sync_log

      const result = await syncStravaActivity({
        athleteId: '111',
        activity: makeActivity(),
        eventType: 'create',
      });

      expect(result).toBe('inserted');
      expect(sql).toHaveBeenCalledTimes(3);

      const insertArgs = vi.mocked(sql).mock.calls[1].slice(1);
      expect(insertArgs[3]).toBe('high'); // intensity from avg HR 152
      expect(insertArgs[4]).toBe(5); // perceived_effort from avg speed & elev
      const details = JSON.parse(String(insertArgs[5]));
      expect(details.name).toBe('Tempo Run');
      expect(details.pace_sec_per_km).toBe(300);

      expect(vi.mocked(sql).mock.calls[2].slice(1)).toEqual([
        '111',
        '987654321012345',
        'create',
      ]);
    });

    it('updates existing running workouts and logs update events', async () => {
      vi.mocked(sql)
        .mockResolvedValueOnce([{ id: 77 }]) // SELECT existing
        .mockResolvedValueOnce([]) // UPDATE workout
        .mockResolvedValueOnce([]); // INSERT strava_sync_log

      const result = await syncStravaActivity({
        athleteId: '111',
        activity: makeActivity({
          type: 'TrailRun',
          name: 'Updated Trail Run',
        }),
        eventType: 'update',
      });

      expect(result).toBe('updated');
      expect(getQueryText(1)).toContain('UPDATE workouts');
      const updateArgs = vi.mocked(sql).mock.calls[1].slice(1);
      expect(updateArgs[3]).toBe('high');
      expect(updateArgs[4]).toBe(5);
      const details = JSON.parse(String(updateArgs[5]));
      expect(details.name).toBe('Updated Trail Run');
      expect(details.pace_sec_per_km).toBe(300);

      expect(vi.mocked(sql).mock.calls[2].slice(1)).toEqual([
        '111',
        '987654321012345',
        'update',
      ]);
    });
  });
});
