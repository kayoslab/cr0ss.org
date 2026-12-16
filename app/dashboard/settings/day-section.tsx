'use client';

import type React from 'react';
import { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Card, NumField, Spinner } from '@/app/dashboard/settings/fields';
import type { DayPayload } from '@/app/dashboard/settings/types';
import { emptyDay } from '@/app/dashboard/settings/types';
import {
  blurOnMouseDown,
  cls,
  jfetch,
  makeFormHotkeys,
  mkNumberKeydownHandler,
} from '@/app/dashboard/settings/utils';

type DaySectionProps = {
  secret: string;
  secretOK: boolean;
  todayStr: string;
  day: DayPayload;
  onDayChange: React.Dispatch<React.SetStateAction<DayPayload>>;
  onMessage: (msg: string | null) => void;
};

export function DaySection({
  secret,
  secretOK,
  todayStr,
  day,
  onDayChange,
  onMessage,
}: DaySectionProps) {
  const [savingDay, setSavingDay] = useState(false);
  const [loadingDay, setLoadingDay] = useState(false);

  async function fetchDayData(dateStr: string) {
    if (!secretOK) return;
    setLoadingDay(true);
    try {
      const res = await jfetch<DayPayload>(
        `/api/habits/day?date=${dateStr}`,
        { method: 'GET' },
        secret
      );
      if (res.ok && res.json) {
        onDayChange({ ...res.json });
      } else {
        // If no data found, use empty day
        onDayChange(emptyDay(dateStr));
      }
    } catch (e: unknown) {
      console.error('Failed to fetch day data:', e);
      onDayChange(emptyDay(dateStr));
    } finally {
      setLoadingDay(false);
    }
  }

  async function submitDay(e?: React.FormEvent) {
    e?.preventDefault();
    if (!secretOK) return onMessage('Enter a valid secret first.');
    setSavingDay(true);
    try {
      const numericKeys: (keyof DayPayload)[] = [
        'sleep_score',
        'focus_minutes',
        'steps',
        'reading_minutes',
        'outdoor_minutes',
        'writing_minutes',
        'coding_minutes',
      ];
      const valid = numericKeys.every((k) => Number.isFinite(Number(day[k])));
      if (!valid) {
        onMessage('Day: please enter only numbers for numeric fields.');
        return;
      }
      const res = await jfetch<DayPayload>(
        '/api/habits/day',
        { method: 'POST', body: JSON.stringify(day) },
        secret
      );
      if (res.ok && res.json) {
        // Update state with the full response from server
        onDayChange({ ...res.json });
        onMessage('Day logged.');
      } else {
        onMessage(res.error || 'Failed to log day.');
      }
    } finally {
      setSavingDay(false);
    }
  }

  return (
    <Card
      title='Log Day'
      footer={
        <button
          type='submit'
          form='form-day'
          {...blurOnMouseDown}
          className='flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-white hover:bg-emerald-800 disabled:opacity-50'
          disabled={!secretOK || savingDay}
        >
          {savingDay && <Spinner className='text-foreground/70' />}
          {savingDay ? 'Saving…' : 'Save Day'}
        </button>
      }
    >
      <form
        id='form-day'
        onSubmit={submitDay}
        onKeyDown={makeFormHotkeys(() => submitDay())}
        className='grid grid-cols-2 gap-4'
      >
        <div className='flex flex-col'>
          <Label htmlFor='day-date'>Date</Label>
          <div className='flex gap-2'>
            <input
              id='day-date'
              type='date'
              value={day.date}
              onChange={(e) => {
                const newDate = (e.target as HTMLInputElement).value;
                onDayChange((d) => ({ ...d, date: newDate }));
                fetchDayData(newDate);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape')
                  (e.currentTarget as HTMLInputElement).blur();
              }}
              className={cls(
                'border-input flex-1 rounded-md border',
                'bg-card px-3 py-2'
              )}
              disabled={loadingDay}
            />
            <button
              type='button'
              onClick={() => {
                onDayChange((d) => ({ ...d, date: todayStr }));
                fetchDayData(todayStr);
              }}
              disabled={loadingDay}
              className='border-input hover:bg-muted/50 rounded-md border px-3 py-2 text-sm whitespace-nowrap disabled:opacity-50'
            >
              {loadingDay ? (
                <Spinner className='text-foreground/70' />
              ) : (
                'Today'
              )}
            </button>
          </div>
        </div>
        <NumField
          label='Sleep score'
          value={day.sleep_score}
          onCommit={(v) => onDayChange((d) => ({ ...d, sleep_score: v }))}
          onKeyDown={mkNumberKeydownHandler({
            onSubmit: () => submitDay(),
            step: 1,
          })}
        />
        <NumField
          label='Focus (min)'
          value={day.focus_minutes}
          onCommit={(v) => onDayChange((d) => ({ ...d, focus_minutes: v }))}
          onKeyDown={mkNumberKeydownHandler({
            onSubmit: () => submitDay(),
            step: 5,
          })}
        />
        <NumField
          label='Steps'
          value={day.steps}
          onCommit={(v) => onDayChange((d) => ({ ...d, steps: v }))}
          onKeyDown={mkNumberKeydownHandler({
            onSubmit: () => submitDay(),
            step: 100,
          })}
        />
        <NumField
          label='Reading (min)'
          value={day.reading_minutes}
          onCommit={(v) => onDayChange((d) => ({ ...d, reading_minutes: v }))}
          onKeyDown={mkNumberKeydownHandler({
            onSubmit: () => submitDay(),
            step: 5,
          })}
        />
        <NumField
          label='Outdoors (min)'
          value={day.outdoor_minutes}
          onCommit={(v) => onDayChange((d) => ({ ...d, outdoor_minutes: v }))}
          onKeyDown={mkNumberKeydownHandler({
            onSubmit: () => submitDay(),
            step: 5,
          })}
        />
        <NumField
          label='Writing (min)'
          value={day.writing_minutes}
          onCommit={(v) => onDayChange((d) => ({ ...d, writing_minutes: v }))}
          onKeyDown={mkNumberKeydownHandler({
            onSubmit: () => submitDay(),
            step: 5,
          })}
        />
        <NumField
          label='Coding (min)'
          value={day.coding_minutes}
          onCommit={(v) => onDayChange((d) => ({ ...d, coding_minutes: v }))}
          onKeyDown={mkNumberKeydownHandler({
            onSubmit: () => submitDay(),
            step: 5,
          })}
        />
      </form>
    </Card>
  );
}
