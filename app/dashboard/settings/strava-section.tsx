'use client';

import { useEffect, useState } from 'react';
import { Card, Spinner } from '@/app/dashboard/settings/fields';
import type { StravaStatus } from '@/app/dashboard/settings/types';
import { cls, jfetch } from '@/app/dashboard/settings/utils';

type StravaSectionProps = {
  secret: string;
  secretOK: boolean;
  onMessage: (msg: string | null) => void;
};

export function StravaSection({
  secret,
  secretOK,
  onMessage,
}: StravaSectionProps) {
  const [loadingStrava, setLoadingStrava] = useState(false);
  const [syncingStrava, setSyncingStrava] = useState(false);
  const [stravaStatus, setStravaStatus] = useState<StravaStatus | null>(null);

  async function fetchStravaStatus() {
    if (!secretOK) return;
    setLoadingStrava(true);
    try {
      const res = await jfetch<StravaStatus>(
        '/api/strava/auth/status',
        { method: 'GET' },
        secret
      );

      if (res.ok && res.json) {
        setStravaStatus(res.json);
      } else {
        setStravaStatus({ connected: false });
      }
    } catch (e: unknown) {
      console.error('Failed to fetch Strava status:', e);
      setStravaStatus({ connected: false });
    } finally {
      setLoadingStrava(false);
    }
  }

  async function handleStravaConnect() {
    if (!secretOK) return onMessage('Enter a valid secret first.');
    setLoadingStrava(true);
    try {
      const res = await jfetch<{ authUrl: string }>(
        '/api/strava/auth/connect',
        { method: 'GET' },
        secret
      );

      if (res.ok && res.json && res.json.authUrl) {
        window.open(res.json.authUrl, '_blank', 'width=600,height=800');
        onMessage(
          'Opening Strava authorization window. After connecting, check status below.'
        );
      } else {
        onMessage(res.error || 'Failed to generate Strava authorization URL.');
      }
    } finally {
      setLoadingStrava(false);
    }
  }

  async function handleStravaDisconnect() {
    if (!secretOK) return onMessage('Enter a valid secret first.');
    if (!confirm('Disconnect Strava? This will stop automatic workout sync.'))
      return;

    setLoadingStrava(true);
    try {
      const res = await jfetch<{ ok: boolean }>(
        '/api/strava/auth/disconnect',
        { method: 'POST' },
        secret
      );

      if (res.ok) {
        onMessage('Strava disconnected successfully.');
        setStravaStatus({ connected: false });
      } else {
        onMessage(res.error || 'Failed to disconnect Strava.');
      }
    } finally {
      setLoadingStrava(false);
    }
  }

  async function handleStravaSync() {
    if (!secretOK) return onMessage('Enter a valid secret first.');
    setSyncingStrava(true);
    try {
      const res = await jfetch<{
        ok: boolean;
        synced: number;
        errors: number;
        total: number;
      }>(
        '/api/strava/sync',
        {
          method: 'POST',
          body: JSON.stringify({ daysBack: 30 }),
        },
        secret
      );

      if (res.ok && res.json) {
        onMessage(
          `Strava sync complete: ${res.json.synced} workouts synced (${res.json.errors} errors).`
        );
        fetchStravaStatus();
      } else {
        onMessage(res.error || 'Failed to sync Strava activities.');
      }
    } finally {
      setSyncingStrava(false);
    }
  }

  // Fetch Strava status when secret is validated
  useEffect(() => {
    if (secretOK) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- triggers fetch side-effect, not derived state
      fetchStravaStatus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secretOK]);

  return (
    <Card title='Strava Integration'>
      <div className='space-y-4'>
        <p className='text-muted-foreground text-sm'>
          Connect your Strava account to automatically import running and other
          workout activities.
        </p>

        {!secretOK ? (
          <div className='rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40'>
            <p className='text-sm text-amber-800 dark:text-amber-300'>
              Please enter and validate your API secret above to manage Strava
              integration.
            </p>
          </div>
        ) : loadingStrava ? (
          <div className='text-muted-foreground flex items-center gap-2 text-sm'>
            <Spinner className='text-foreground/70' />
            Loading Strava status...
          </div>
        ) : stravaStatus?.connected ? (
          <div className='space-y-3'>
            <div className='flex items-center gap-2'>
              <div className='h-2 w-2 rounded-full bg-green-500' />
              <span className='text-sm font-medium text-green-700 dark:text-green-300'>
                Connected
              </span>
            </div>

            {stravaStatus.athlete && (
              <div className='text-muted-foreground text-sm'>
                Athlete:{' '}
                <span className='font-medium'>
                  {stravaStatus.athlete.name || `ID ${stravaStatus.athlete.id}`}
                </span>
              </div>
            )}

            {stravaStatus.lastSync && (
              <div className='text-muted-foreground text-sm'>
                Last sync: {new Date(stravaStatus.lastSync).toLocaleString()}
              </div>
            )}

            <div className='flex gap-2'>
              <button
                onClick={handleStravaSync}
                disabled={syncingStrava || !secretOK}
                className={cls(
                  'flex items-center gap-2 rounded-md px-4 py-2',
                  'bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50'
                )}
              >
                {syncingStrava && <Spinner className='text-foreground/70' />}
                {syncingStrava ? 'Syncing...' : 'Sync Now'}
              </button>

              <button
                onClick={() => fetchStravaStatus()}
                disabled={loadingStrava || !secretOK}
                className={cls(
                  'rounded-md px-4 py-2',
                  'border-input text-foreground hover:bg-muted/50 border disabled:opacity-50'
                )}
              >
                Refresh Status
              </button>

              <button
                onClick={handleStravaDisconnect}
                disabled={loadingStrava || !secretOK}
                className={cls(
                  'rounded-md px-4 py-2',
                  'border border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/40'
                )}
              >
                Disconnect
              </button>
            </div>
          </div>
        ) : (
          <div className='space-y-3'>
            <div className='flex items-center gap-2'>
              <div className='bg-muted-foreground h-2 w-2 rounded-full' />
              <span className='text-muted-foreground text-sm font-medium'>
                Not connected
              </span>
            </div>

            <button
              onClick={handleStravaConnect}
              disabled={loadingStrava || !secretOK}
              className={cls(
                'flex items-center gap-2 rounded-md px-4 py-2',
                'bg-orange-600 text-white hover:bg-orange-500 disabled:opacity-50'
              )}
            >
              {loadingStrava && <Spinner className='text-foreground/70' />}
              Connect Strava
            </button>
          </div>
        )}

        <p className='text-muted-foreground text-xs'>
          New activities will be automatically imported via webhook. Use "Sync
          Now" to import recent activities (last 30 days).
        </p>
      </div>
    </Card>
  );
}
