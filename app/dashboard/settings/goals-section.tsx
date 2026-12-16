'use client';

import type React from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, GoalField, Spinner } from '@/app/dashboard/settings/fields';
import type { Goals } from '@/app/dashboard/settings/types';
import {
  blurOnMouseDown,
  jfetch,
  makeFormHotkeys,
  mkNumberKeydownHandler,
} from '@/app/dashboard/settings/utils';

type GoalsSectionProps = {
  secret: string;
  secretOK: boolean;
  goals: Goals;
  onGoalsChange: React.Dispatch<React.SetStateAction<Goals>>;
  onMessage: (msg: string | null) => void;
};

export function GoalsSection({
  secret,
  secretOK,
  goals,
  onGoalsChange,
  onMessage,
}: GoalsSectionProps) {
  const [savingGoals, setSavingGoals] = useState(false);

  async function submitGoals(e?: React.FormEvent) {
    e?.preventDefault();
    if (!secretOK) return onMessage('Enter a valid secret first.');
    setSavingGoals(true);
    try {
      const payload = goals;
      const res = await jfetch(
        '/api/habits/goal',
        { method: 'POST', body: JSON.stringify(payload) },
        secret
      );
      onMessage(res.ok ? 'Goals saved.' : res.error || 'Failed to save goals.');
    } finally {
      setSavingGoals(false);
    }
  }

  return (
    <Card
      title='Goal Data (this month)'
      footer={
        <Button
          type='submit'
          form='form-goals'
          {...blurOnMouseDown}
          disabled={!secretOK || savingGoals}
        >
          {savingGoals && <Spinner className='text-foreground/70' />}
          {savingGoals ? 'Saving…' : 'Save Goals'}
        </Button>
      }
    >
      <form
        id='form-goals'
        onSubmit={submitGoals}
        onKeyDown={makeFormHotkeys(() => submitGoals())}
        className='space-y-6'
      >
        <div className='space-y-4'>
          <GoalField
            label='Running Distance (km)'
            value={goals.running_distance_km.target}
            period={goals.running_distance_km.period}
            onValueChange={(v) =>
              onGoalsChange((g) => ({
                ...g,
                running_distance_km: { ...g.running_distance_km, target: v },
              }))
            }
            onPeriodChange={(p) =>
              onGoalsChange((g) => ({
                ...g,
                running_distance_km: { ...g.running_distance_km, period: p },
              }))
            }
            onKeyDown={mkNumberKeydownHandler({
              onSubmit: () => submitGoals(),
              step: 0.5,
            })}
          />
          <GoalField
            label='Steps'
            value={goals.steps.target}
            period={goals.steps.period}
            onValueChange={(v) =>
              onGoalsChange((g) => ({ ...g, steps: { ...g.steps, target: v } }))
            }
            onPeriodChange={(p) =>
              onGoalsChange((g) => ({ ...g, steps: { ...g.steps, period: p } }))
            }
            onKeyDown={mkNumberKeydownHandler({
              onSubmit: () => submitGoals(),
              step: 100,
            })}
          />
          <GoalField
            label='Reading (min)'
            value={goals.reading_minutes.target}
            period={goals.reading_minutes.period}
            onValueChange={(v) =>
              onGoalsChange((g) => ({
                ...g,
                reading_minutes: { ...g.reading_minutes, target: v },
              }))
            }
            onPeriodChange={(p) =>
              onGoalsChange((g) => ({
                ...g,
                reading_minutes: { ...g.reading_minutes, period: p },
              }))
            }
            onKeyDown={mkNumberKeydownHandler({
              onSubmit: () => submitGoals(),
              step: 5,
            })}
          />
          <GoalField
            label='Outdoors (min)'
            value={goals.outdoor_minutes.target}
            period={goals.outdoor_minutes.period}
            onValueChange={(v) =>
              onGoalsChange((g) => ({
                ...g,
                outdoor_minutes: { ...g.outdoor_minutes, target: v },
              }))
            }
            onPeriodChange={(p) =>
              onGoalsChange((g) => ({
                ...g,
                outdoor_minutes: { ...g.outdoor_minutes, period: p },
              }))
            }
            onKeyDown={mkNumberKeydownHandler({
              onSubmit: () => submitGoals(),
              step: 5,
            })}
          />
          <GoalField
            label='Writing (min)'
            value={goals.writing_minutes.target}
            period={goals.writing_minutes.period}
            onValueChange={(v) =>
              onGoalsChange((g) => ({
                ...g,
                writing_minutes: { ...g.writing_minutes, target: v },
              }))
            }
            onPeriodChange={(p) =>
              onGoalsChange((g) => ({
                ...g,
                writing_minutes: { ...g.writing_minutes, period: p },
              }))
            }
            onKeyDown={mkNumberKeydownHandler({
              onSubmit: () => submitGoals(),
              step: 5,
            })}
          />
          <GoalField
            label='Coding (min)'
            value={goals.coding_minutes.target}
            period={goals.coding_minutes.period}
            onValueChange={(v) =>
              onGoalsChange((g) => ({
                ...g,
                coding_minutes: { ...g.coding_minutes, target: v },
              }))
            }
            onPeriodChange={(p) =>
              onGoalsChange((g) => ({
                ...g,
                coding_minutes: { ...g.coding_minutes, period: p },
              }))
            }
            onKeyDown={mkNumberKeydownHandler({
              onSubmit: () => submitGoals(),
              step: 5,
            })}
          />
          <GoalField
            label='Focus (min)'
            value={goals.focus_minutes.target}
            period={goals.focus_minutes.period}
            onValueChange={(v) =>
              onGoalsChange((g) => ({
                ...g,
                focus_minutes: { ...g.focus_minutes, target: v },
              }))
            }
            onPeriodChange={(p) =>
              onGoalsChange((g) => ({
                ...g,
                focus_minutes: { ...g.focus_minutes, period: p },
              }))
            }
            onKeyDown={mkNumberKeydownHandler({
              onSubmit: () => submitGoals(),
              step: 5,
            })}
          />
        </div>
      </form>
    </Card>
  );
}
