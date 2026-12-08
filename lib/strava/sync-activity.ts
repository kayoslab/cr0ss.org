import { sql } from '@/lib/db/client';
import type { StravaActivity, WorkoutUpsert } from '@/lib/db/validation';
import { transformStravaActivityToWorkout } from '@/lib/strava/transform';

export const STRAVA_RUNNING_TYPES = ['Run', 'TrailRun', 'VirtualRun'] as const;

export type StravaSyncEventType = 'create' | 'update' | 'delete';

export type UpsertWorkoutResult = 'inserted' | 'updated';

export type SyncActivityResult = 'inserted' | 'updated' | 'skipped';

/**
 * Returns true when a Strava activity belongs to a running type synced into `workouts`.
 */
export function isStravaRunningActivity(
  activity: Pick<StravaActivity, 'type'>
): boolean {
  return (STRAVA_RUNNING_TYPES as readonly string[]).includes(activity.type);
}

/**
 * Inserts or updates a Strava-sourced workout matched by `(external_id, source = 'strava')`.
 */
export async function upsertStravaWorkout(
  workout: WorkoutUpsert
): Promise<UpsertWorkoutResult> {
  const existingWorkout = await sql`
    SELECT id FROM workouts
    WHERE external_id = ${workout.external_id}
      AND source = 'strava'
    LIMIT 1
  `;

  if (existingWorkout.length > 0) {
    await sql`
      UPDATE workouts
      SET
        date = ${workout.date},
        workout_type = ${workout.workout_type},
        duration_min = ${workout.duration_min},
        intensity = ${workout.intensity ?? null},
        perceived_effort = ${workout.perceived_effort ?? null},
        details = ${JSON.stringify(workout.details)},
        notes = ${workout.notes ?? null},
        synced_at = now()
      WHERE external_id = ${workout.external_id}
        AND source = 'strava'
    `;
    return 'updated';
  }

  await sql`
    INSERT INTO workouts (
      date,
      workout_type,
      duration_min,
      intensity,
      perceived_effort,
      details,
      notes,
      source,
      external_id,
      synced_at
    )
    VALUES (
      ${workout.date},
      ${workout.workout_type},
      ${workout.duration_min},
      ${workout.intensity ?? null},
      ${workout.perceived_effort ?? null},
      ${JSON.stringify(workout.details)},
      ${workout.notes ?? null},
      'strava',
      ${workout.external_id},
      now()
    )
  `;
  return 'inserted';
}

/**
 * Deletes a Strava-sourced workout by its Strava activity ID.
 */
export async function deleteStravaWorkout(activityId: string): Promise<void> {
  await sql`
    DELETE FROM workouts
    WHERE external_id = ${activityId}
      AND source = 'strava'
  `;
}

/**
 * Records a successful Strava sync event in `strava_sync_log`.
 */
export async function logStravaSyncSuccess(params: {
  athleteId: string;
  activityId: string;
  eventType: StravaSyncEventType;
}): Promise<void> {
  await sql`
    INSERT INTO strava_sync_log (
      athlete_id,
      activity_id,
      event_type,
      status
    )
    VALUES (
      ${params.athleteId},
      ${params.activityId},
      ${params.eventType},
      'success'
    )
  `;
}

/**
 * Records a failed Strava sync event in `strava_sync_log`.
 */
export async function logStravaSyncError(params: {
  athleteId: string;
  activityId: string;
  eventType: StravaSyncEventType;
  error: unknown;
}): Promise<void> {
  const errorMessage =
    params.error instanceof Error ? params.error.message : 'Unknown error';

  await sql`
    INSERT INTO strava_sync_log (
      athlete_id,
      activity_id,
      event_type,
      status,
      error_message
    )
    VALUES (
      ${params.athleteId},
      ${params.activityId},
      ${params.eventType},
      'error',
      ${errorMessage}
    )
  `;
}

/**
 * Filters, transforms, upserts, and logs a single Strava activity.
 * Non-running activities are skipped without writing to the database.
 */
export async function syncStravaActivity(params: {
  athleteId: string;
  activity: StravaActivity;
  eventType: 'create' | 'update';
}): Promise<SyncActivityResult> {
  const { athleteId, activity, eventType } = params;

  if (!isStravaRunningActivity(activity)) {
    console.log(
      `Skipping non-running activity ${activity.id}: ${activity.type}`
    );
    return 'skipped';
  }

  const workout = transformStravaActivityToWorkout(activity);
  const outcome = await upsertStravaWorkout(workout);

  await logStravaSyncSuccess({
    athleteId,
    activityId: activity.id,
    eventType,
  });

  return outcome;
}
