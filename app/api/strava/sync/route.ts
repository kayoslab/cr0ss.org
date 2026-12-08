import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiError, validationError } from '@/lib/api/responses';
import { assertSecret } from '@/lib/auth/secret';
import { rateLimit } from '@/lib/rate/limit';
import { revalidateWorkouts } from '@/lib/cache/revalidate';
import { assertStravaConfigured } from '@/lib/strava/config';
import {
  getStravaAuth,
  refreshAccessTokenIfNeeded,
  fetchStravaActivities,
  updateLastSync,
} from '@/lib/strava/client';
import {
  logStravaSyncError,
  syncStravaActivity,
} from '@/lib/strava/sync-activity';
import type { ApiError } from '@/lib/api/responses';

const ZStravaSyncBody = z.object({
  daysBack: z.number().int().min(1).max(365).default(30),
});

type StravaSyncBody = z.infer<typeof ZStravaSyncBody>;

function isStatusError(
  error: unknown
): error is { status: number; message?: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof (error as { status?: unknown }).status === 'number'
  );
}

async function parseSyncBody(
  request: Request
): Promise<
  | { success: true; data: StravaSyncBody }
  | { success: false; response: NextResponse<ApiError> }
> {
  const rawBody = await request.text();
  if (rawBody.trim() === '') {
    return { success: true, data: ZStravaSyncBody.parse({}) };
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return {
      success: false,
      response: apiError(
        'Invalid JSON in request body',
        400,
        undefined,
        'INVALID_JSON'
      ),
    };
  }

  const parsed = ZStravaSyncBody.safeParse(body);
  if (!parsed.success) {
    return {
      success: false,
      response: validationError('Validation failed', parsed.error.flatten()),
    };
  }

  return { success: true, data: parsed.data };
}

/**
 * POST /api/strava/sync
 *
 * Manually triggers a sync of recent Strava activities.
 * This is useful for:
 * - Initial sync after connecting Strava
 * - Catching up on missed activities (if webhook was down)
 * - User-initiated sync
 */
export async function POST(request: Request) {
  try {
    assertStravaConfigured();

    // Verify authentication
    assertSecret(request);

    // Apply rate limiting
    const rateLimitResult = await rateLimit(request, 'strava-sync', {
      windowSec: 300, // 5 minutes
      max: 3, // Max 3 syncs per 5 minutes
    });

    if (!rateLimitResult.ok) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait before syncing again.' },
        {
          status: 429,
          headers: { 'Retry-After': rateLimitResult.retryAfterSec.toString() },
        }
      );
    }

    // Validate optional request body before touching DB or upstream Strava APIs
    const parsedBody = await parseSyncBody(request);
    if (!parsedBody.success) {
      return parsedBody.response;
    }

    // Get Strava auth
    const auth = await getStravaAuth();

    if (!auth) {
      return NextResponse.json(
        { error: 'Strava not connected' },
        { status: 404 }
      );
    }

    // Refresh token if needed
    const accessToken = await refreshAccessTokenIfNeeded(auth);

    const { daysBack } = parsedBody.data;

    // Calculate "after" timestamp (activities after this date)
    const afterTimestamp =
      Math.floor(Date.now() / 1000) - daysBack * 24 * 60 * 60;

    console.log(`Syncing Strava activities from last ${daysBack} days...`);

    // Fetch recent activities
    const activities = await fetchStravaActivities(
      accessToken,
      afterTimestamp,
      100
    );

    console.log(`Found ${activities.length} activities to sync`);

    let synced = 0;
    let skipped = 0;
    let errors = 0;

    // Process each activity
    for (const activity of activities) {
      try {
        const result = await syncStravaActivity({
          athleteId: auth.athlete_id,
          activity,
          eventType: 'create',
        });
        if (result === 'skipped') {
          skipped++;
        } else {
          synced++;
        }
      } catch (error) {
        console.error(`Failed to sync activity ${activity.id}:`, error);

        await logStravaSyncError({
          athleteId: auth.athlete_id,
          activityId: activity.id,
          eventType: 'create',
          error,
        });

        errors++;
      }
    }

    // Update last sync timestamp
    await updateLastSync(auth.athlete_id);

    // Revalidate workouts cache
    revalidateWorkouts();

    return NextResponse.json({
      ok: true,
      synced,
      skipped,
      errors,
      total: activities.length,
    });
  } catch (error) {
    if (error instanceof Response) {
      return error;
    }

    if (isStatusError(error)) {
      const message =
        error.message ??
        (error.status === 401 ? 'Unauthorized' : 'Request failed');
      return NextResponse.json({ error: message }, { status: error.status });
    }

    console.error('Strava sync error:', error);
    return NextResponse.json(
      { error: 'Failed to sync activities' },
      { status: 500 }
    );
  }
}
