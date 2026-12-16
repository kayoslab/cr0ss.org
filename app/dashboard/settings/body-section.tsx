'use client';

import type React from 'react';
import { useEffect, useState } from 'react';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  NumField,
  SelectField,
  Spinner,
} from '@/app/dashboard/settings/fields';
import type {
  BodyFormState,
  BodyProfile,
} from '@/app/dashboard/settings/types';
import {
  blurOnMouseDown,
  jfetch,
  makeFormHotkeys,
  mkNumberKeydownHandler,
} from '@/app/dashboard/settings/utils';

type BodySectionProps = {
  secret: string;
  secretOK: boolean;
  body: BodyProfile | null;
  onBodyChange: (profile: BodyProfile) => void;
  onMessage: (msg: string | null) => void;
};

export function BodySection({
  secret,
  secretOK,
  body,
  onBodyChange,
  onMessage,
}: BodySectionProps) {
  const [savingBody, setSavingBody] = useState(false);

  // body form (controlled, stringy to preserve cursor)
  const [bodyForm, setBodyForm] = useState<BodyFormState>({
    weight_kg: '',
    height_cm: '',
    body_fat_percentage: '',
    muscle_percentage: '',
    vd_l_per_kg: '',
    half_life_hours: '',
    caffeine_sensitivity: '',
    bioavailability: '',
    age: '',
    sex: '',
    notes: '',
  });

  // sync body -> bodyForm when loaded or updated
  useEffect(() => {
    if (!body) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate editable form from fetched data
    setBodyForm({
      weight_kg: body.weight_kg?.toString() ?? '',
      height_cm: body.height_cm?.toString() ?? '',
      body_fat_percentage: body.body_fat_percentage?.toString() ?? '',
      muscle_percentage: body.muscle_percentage?.toString() ?? '',
      vd_l_per_kg: body.vd_l_per_kg?.toString() ?? '',
      half_life_hours: body.half_life_hours?.toString() ?? '',
      caffeine_sensitivity: body.caffeine_sensitivity?.toString() ?? '',
      bioavailability: body.bioavailability?.toString() ?? '',
      age: body.age?.toString() ?? '',
      sex: body.sex?.toString() ?? '',
      notes: body.notes?.toString() ?? '',
    });
  }, [body]);

  async function submitBody(e?: React.FormEvent) {
    e?.preventDefault();
    if (!secretOK) return onMessage('Enter a valid secret first.');
    setSavingBody(true);
    try {
      const payload: Record<string, string> = {
        weight_kg: bodyForm.weight_kg,
        height_cm: bodyForm.height_cm,
        body_fat_percentage: bodyForm.body_fat_percentage,
        muscle_percentage: bodyForm.muscle_percentage,
        vd_l_per_kg: bodyForm.vd_l_per_kg,
        half_life_hours: bodyForm.half_life_hours,
        caffeine_sensitivity: bodyForm.caffeine_sensitivity,
        bioavailability: bodyForm.bioavailability,
        age: bodyForm.age,
        sex: bodyForm.sex,
        notes: bodyForm.notes,
      };
      const res = await jfetch<{ ok: boolean; profile?: BodyProfile }>(
        '/api/habits/body',
        { method: 'POST', body: JSON.stringify(payload) },
        secret
      );
      if (res.ok && res.json && res.json.profile) {
        const profile = res.json.profile;
        onBodyChange(profile); // triggers bodyForm sync via useEffect
        onMessage('Body profile saved.');
      } else if (res.ok) {
        const ref = await jfetch<BodyProfile>(
          '/api/habits/body',
          { method: 'GET' },
          secret
        );
        if (ref.ok && ref.json) onBodyChange(ref.json);
        onMessage('Body profile saved.');
      } else {
        onMessage(res.error || 'Failed to save body profile.');
      }
    } finally {
      setSavingBody(false);
    }
  }

  return (
    <Card
      title='Body Data'
      footer={
        <Button
          type='submit'
          form='form-body'
          {...blurOnMouseDown}
          disabled={!secretOK || savingBody}
        >
          {savingBody && <Spinner className='text-foreground/70' />}
          {savingBody ? 'Saving…' : 'Save Body'}
        </Button>
      }
    >
      <form
        id='form-body'
        onSubmit={submitBody}
        onKeyDown={makeFormHotkeys(() => submitBody())}
        className='space-y-6'
      >
        {/* Core Metrics Section */}
        <div>
          <h3 className='text-foreground mb-3 text-sm font-medium'>
            Core Metrics
          </h3>
          <div className='grid grid-cols-2 gap-4'>
            <NumField
              label='Weight (kg)'
              value={Number(bodyForm.weight_kg) || 0}
              onCommit={(v) =>
                setBodyForm((f) => ({ ...f, weight_kg: String(v) }))
              }
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitBody(),
                step: 0.1,
              })}
            />
            <NumField
              label='Height (cm)'
              value={Number(bodyForm.height_cm) || 0}
              onCommit={(v) =>
                setBodyForm((f) => ({ ...f, height_cm: String(v) }))
              }
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitBody(),
                step: 1,
              })}
            />
            <NumField
              label='Body Fat (%)'
              value={Number(bodyForm.body_fat_percentage) || 0}
              onCommit={(v) =>
                setBodyForm((f) => ({ ...f, body_fat_percentage: String(v) }))
              }
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitBody(),
                step: 0.1,
              })}
            />
            <NumField
              label='Muscle (%)'
              value={Number(bodyForm.muscle_percentage) || 0}
              onCommit={(v) =>
                setBodyForm((f) => ({ ...f, muscle_percentage: String(v) }))
              }
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitBody(),
                step: 0.1,
              })}
            />
          </div>
        </div>

        {/* Caffeine Metabolism Section */}
        <div>
          <h3 className='text-foreground mb-3 text-sm font-medium'>
            Caffeine Metabolism
          </h3>
          <div className='grid grid-cols-2 gap-4'>
            <NumField
              label='Vd (L/kg lean mass)'
              value={Number(bodyForm.vd_l_per_kg) || 0}
              onCommit={(v) =>
                setBodyForm((f) => ({ ...f, vd_l_per_kg: String(v) }))
              }
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitBody(),
                step: 0.1,
              })}
            />
            <NumField
              label='Half-life (h)'
              value={Number(bodyForm.half_life_hours) || 0}
              onCommit={(v) =>
                setBodyForm((f) => ({ ...f, half_life_hours: String(v) }))
              }
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitBody(),
                step: 0.1,
              })}
            />
            <NumField
              label='Sensitivity (×)'
              value={Number(bodyForm.caffeine_sensitivity) || 0}
              onCommit={(v) =>
                setBodyForm((f) => ({
                  ...f,
                  caffeine_sensitivity: String(v),
                }))
              }
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitBody(),
                step: 0.1,
              })}
            />
            <NumField
              label='Bioavailability (0–1)'
              value={Number(bodyForm.bioavailability) || 0}
              onCommit={(v) =>
                setBodyForm((f) => ({ ...f, bioavailability: String(v) }))
              }
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitBody(),
                step: 0.05,
              })}
            />
          </div>
        </div>

        {/* Optional Demographics Section */}
        <div>
          <h3 className='text-foreground mb-3 text-sm font-medium'>Optional</h3>
          <div className='grid grid-cols-2 gap-4'>
            <NumField
              label='Age'
              value={Number(bodyForm.age) || 0}
              onCommit={(v) => setBodyForm((f) => ({ ...f, age: String(v) }))}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitBody(),
                step: 1,
              })}
            />
            <SelectField
              label='Sex'
              value={bodyForm.sex}
              onChange={(v) => setBodyForm((f) => ({ ...f, sex: v }))}
            >
              <option value=''>— select —</option>
              <option value='male'>Male</option>
              <option value='female'>Female</option>
              <option value='other'>Other</option>
            </SelectField>
          </div>
          <div className='mt-4 space-y-2'>
            <Label htmlFor='body-notes'>Notes</Label>
            <Textarea
              id='body-notes'
              value={bodyForm.notes}
              onChange={(e) =>
                setBodyForm((f) => ({ ...f, notes: e.target.value }))
              }
              onKeyDown={(e) => {
                if (e.key === 'Escape')
                  (e.currentTarget as HTMLTextAreaElement).blur();
              }}
              rows={2}
              placeholder='Measurement notes, scale used, time of day, etc.'
            />
          </div>
        </div>
      </form>
      <p className='text-muted-foreground mt-2 text-xs'>
        Body fat % improves caffeine calculations. Vd is per kg lean body mass
        (~0.6 L/kg).
      </p>
    </Card>
  );
}
