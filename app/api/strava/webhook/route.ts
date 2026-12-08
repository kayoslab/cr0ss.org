import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ZStravaWebhookEvent } from '@/lib/db/validation';
import { rateLimit } from '@/lib/rate/limit';
import { revalidateWorkouts } from '@/lib/cache/revalidate';
import { getStravaConfig } from '@/lib/strava/config';
import { readStravaJson } from '@/lib/strava/json';
import {
  fetchStravaActivity,
  getStravaAuth,
  refreshAccessTokenIfNeeded,
} from '@/lib/strava/client';
import type { StravaAuth } from '@/lib/strava/client';
import {
  deleteStravaWorkout,
  logStravaSyncError,
  logStravaSyncSuccess,
  syncStravaActivity,
} from '@/lib/strava/sync-activity';

function isValidVerifyToken(
  provided: string | null,
  expected: string
): boolean {
  if (provided === null) return false;
  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * GET /api/strava/webhook
 *
 * Webhook subscription verification endpoint.
 * Strava sends a GET request with a challenge parameter to verify the endpoint.
 */
export async function GET(request: Request) {
  try {
    const config = getStravaConfig();

    const { searchParams } = new URL(request.url);

    const mode = searchParams.get('hub.mode');
    const token = searchParams.get('hub.verify_token');
    const challenge = searchParams.get('hub.challenge');

    // Verify the token matches our configured token in constant time
    if (
      mode === 'subscribe' &&
      isValidVerifyToken(token, config.webhookVerifyToken)
    ) {
      console.log('Strava webhook verification successful');

      // Respond with the challenge to complete verification
      return NextResponse.json({
        'hub.challenge': challenge,
      });
    }

    console.error('Strava webhook verification failed: invalid token');
    return NextResponse.json(
      { error: 'Invalid verification token' },
      { status: 403 }
    );
  } catch (error) {
    console.error('Strava webhook verification error:', error);
    return NextResponse.json(
      { error: 'Webhook verification failed' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/strava/webhook
 *
 * Receives webhook events from Strava when activities are created, updated, or deleted.
 */
export async function POST(request: Request) {
  try {
    getStravaConfig(); // Verify Strava is configured

    // Apply rate limiting (webhooks shouldn't count against API limits)
    const rateLimitResult = await rateLimit(request, 'strava-webhook', {
      windowSec: 60,
      max: 100,
    });

    if (!rateLimitResult.ok) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        {
          status: 429,
          headers: { 'Retry-After': rateLimitResult.retryAfterSec.toString() },
        }
      );
    }

    const body = await readStravaJson(request);

    // Validate webhook event structure
    const event = ZStravaWebhookEvent.parse(body);

    console.log('Received Strava webhook event:', {
      type: event.object_type,
      id: event.object_id,
      aspect: event.aspect_type,
      owner: event.owner_id,
    });

    // Only process activity events
    if (event.object_type !== 'activity') {
      return NextResponse.json({
        ok: true,
        message: 'Event ignored (not an activity)',
      });
    }

    // Check if we have auth for this athlete
    const auth = await getStravaAuth(event.owner_id);

    if (!auth) {
      console.log('No auth found for athlete:', event.owner_id);
      return NextResponse.json({ ok: true, message: 'Athlete not connected' });
    }

    // Handle different event types
    switch (event.aspect_type) {
      case 'create':
      case 'update':
        await handleActivitySync(
          {
            object_id: event.object_id,
            owner_id: event.owner_id,
            aspect_type: event.aspect_type,
          },
          auth
        );
        break;

      case 'delete':
        await handleActivityDelete(event);
        break;
    }

    // Revalidate workouts cache
    revalidateWorkouts();

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Strava webhook processing error:', error);

    // Return 200 to prevent Strava from retrying
    return NextResponse.json({ ok: false, error: 'Processing failed' });
  }
}

/**
 * Syncs an activity from Strava to the database
 */
async function handleActivitySync(
  event: {
    object_id: string;
    owner_id: string;
    aspect_type: 'create' | 'update';
  },
  auth: StravaAuth
) {
  try {
    const accessToken = await refreshAccessTokenIfNeeded(auth);
    const activity = await fetchStravaActivity(event.object_id, accessToken);
    const result = await syncStravaActivity({
      athleteId: event.owner_id,
      activity,
      eventType: event.aspect_type,
    });

    if (result !== 'skipped') {
      console.log(`Successfully synced activity ${event.object_id}`);
    }
  } catch (error) {
    console.error('Activity sync error:', error);

    await logStravaSyncError({
      athleteId: event.owner_id,
      activityId: event.object_id,
      eventType: event.aspect_type,
      error,
    });
  }
}

/**
 * Deletes an activity from the database
 */
async function handleActivityDelete(event: {
  object_id: string;
  owner_id: string;
}) {
  try {
    await deleteStravaWorkout(event.object_id);
    await logStravaSyncSuccess({
      athleteId: event.owner_id,
      activityId: event.object_id,
      eventType: 'delete',
    });

    console.log(`Successfully deleted activity ${event.object_id}`);
  } catch (error) {
    console.error('Activity deletion error:', error);

    await logStravaSyncError({
      athleteId: event.owner_id,
      activityId: event.object_id,
      eventType: 'delete',
      error,
    });
  }
}
