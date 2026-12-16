'use client';

import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { BodySection } from '@/app/dashboard/settings/body-section';
import { CoffeeLogSection } from '@/app/dashboard/settings/coffee-log-section';
import { CoffeeTableSection } from '@/app/dashboard/settings/coffee-table-section';
import { DaySection } from '@/app/dashboard/settings/day-section';
import { GoalsSection } from '@/app/dashboard/settings/goals-section';
import { SecretSection } from '@/app/dashboard/settings/secret-section';
import { StravaSection } from '@/app/dashboard/settings/strava-section';
import type {
  BodyProfile,
  CoffeeRow,
  DayPayload,
  Goals,
} from '@/app/dashboard/settings/types';
import { emptyDay, emptyGoals } from '@/app/dashboard/settings/types';
import { jfetch } from '@/app/dashboard/settings/utils';
import { WorkoutSection } from '@/app/dashboard/settings/workout-section';

export default function SettingsClient({ coffees }: { coffees: CoffeeRow[] }) {
  // secret gate
  const [secret, setSecret] = useState<string>('');
  const [secretOK, setSecretOK] = useState<boolean>(false);
  const [checking, setChecking] = useState(false);

  // feedback
  const [msg, setMsg] = useState<string | null>(null);

  // shared hydrated models
  const [body, setBody] = useState<BodyProfile | null>(null);
  const [goals, setGoals] = useState<Goals>(emptyGoals);
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [day, setDay] = useState<DayPayload>(emptyDay(todayStr));

  // load secret from localStorage
  useEffect(() => {
    const s = localStorage.getItem('dashboard_secret');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot hydration from external store
    if (s) setSecret(s);
  }, []);

  async function handleSaveSecret(e?: React.FormEvent) {
    e?.preventDefault();
    setMsg(null);
    setChecking(true);
    try {
      const check = await jfetch<{ ok: boolean }>(
        '/api/auth/check',
        { method: 'GET' },
        secret
      );
      if (!check.ok) throw new Error(check.error || 'Secret invalid');

      localStorage.setItem('dashboard_secret', secret);
      setSecretOK(true);

      const [bodyRes, goalsRes, dayRes] = await Promise.all([
        jfetch<BodyProfile>('/api/habits/body', { method: 'GET' }, secret),
        jfetch<Goals>('/api/habits/goal', { method: 'GET' }, secret),
        jfetch<DayPayload>(
          `/api/habits/day?date=${todayStr}`,
          { method: 'GET' },
          secret
        ),
      ]);

      if (bodyRes.ok && bodyRes.json) setBody(bodyRes.json);
      if (goalsRes.ok && goalsRes.json)
        setGoals({ ...emptyGoals, ...goalsRes.json });
      if (dayRes.ok && dayRes.json) setDay({ ...dayRes.json });
      else setDay(emptyDay(todayStr));

      setMsg('Secret saved. Data loaded.');
    } catch (e: unknown) {
      setSecretOK(false);
      setMsg(e instanceof Error ? e.message : 'Could not validate the secret.');
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className='w-full space-y-8 px-4 py-8'>
      <h1 className='text-foreground text-xl font-semibold'>
        Dashboard Settings
      </h1>

      {/* status region for SR announcement */}
      <div role='status' aria-live='polite' className='sr-only'>
        {msg || ''}
      </div>

      <SecretSection
        secret={secret}
        onSecretChange={setSecret}
        secretOK={secretOK}
        checking={checking}
        onSubmit={handleSaveSecret}
      />

      <BodySection
        secret={secret}
        secretOK={secretOK}
        body={body}
        onBodyChange={setBody}
        onMessage={setMsg}
      />

      <GoalsSection
        secret={secret}
        secretOK={secretOK}
        goals={goals}
        onGoalsChange={setGoals}
        onMessage={setMsg}
      />

      <StravaSection secret={secret} secretOK={secretOK} onMessage={setMsg} />

      <CoffeeTableSection coffees={coffees} />

      <DaySection
        secret={secret}
        secretOK={secretOK}
        todayStr={todayStr}
        day={day}
        onDayChange={setDay}
        onMessage={setMsg}
      />

      <CoffeeLogSection
        secret={secret}
        secretOK={secretOK}
        todayStr={todayStr}
        coffees={coffees}
        onMessage={setMsg}
      />

      <WorkoutSection
        secret={secret}
        secretOK={secretOK}
        todayStr={todayStr}
        onMessage={setMsg}
      />

      {msg && <div className='text-muted-foreground text-sm'>{msg}</div>}
    </div>
  );
}
