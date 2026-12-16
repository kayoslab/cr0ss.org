'use client';

import type React from 'react';
import { useEffect, useState } from 'react';
import {
  Card,
  Field,
  NumField,
  SelectField,
  Spinner,
  TimeField,
} from '@/app/dashboard/settings/fields';
import type {
  CoffeeBrewingMethod,
  CoffeeLogPayload,
  CoffeeRow,
} from '@/app/dashboard/settings/types';
import { methodDefaults } from '@/app/dashboard/settings/types';
import {
  blurOnMouseDown,
  getCurrentTimeHM,
  jfetch,
  makeFormHotkeys,
  mkNumberKeydownHandler,
} from '@/app/dashboard/settings/utils';

type CoffeeLogSectionProps = {
  secret: string;
  secretOK: boolean;
  todayStr: string;
  coffees: CoffeeRow[];
  onMessage: (msg: string | null) => void;
};

export function CoffeeLogSection({
  secret,
  secretOK,
  todayStr,
  coffees,
  onMessage,
}: CoffeeLogSectionProps) {
  const [savingCoffee, setSavingCoffee] = useState(false);
  const [coffeeDate, setCoffeeDate] = useState<string>(todayStr);
  const [coffeeTime, setCoffeeTime] = useState<string>(() =>
    getCurrentTimeHM()
  );
  const [method, setMethod] = useState<CoffeeBrewingMethod>('espresso');
  const [amount, setAmount] = useState<number>(methodDefaults.espresso);
  const [coffeeId, setCoffeeId] = useState<string>(''); // Contentful ID; "0" when None

  // when method changes, prefill amount (user can edit afterward, so not derived)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- reset-on-dep-change pattern
  useEffect(() => setAmount(methodDefaults[method]), [method]);

  async function submitCoffee(e?: React.FormEvent) {
    e?.preventDefault();
    if (!secretOK) return onMessage('Enter a valid secret first.');
    setSavingCoffee(true);
    try {
      const payload: CoffeeLogPayload = {
        date: coffeeDate,
        time: coffeeTime,
        type: method,
        amount_ml: Number(amount) || 0,
        coffee_cf_id: coffeeId ? coffeeId : '0', // "None" → "0"
      };
      const res = await jfetch(
        '/api/habits/coffee',
        { method: 'POST', body: JSON.stringify(payload) },
        secret
      );
      if (res.ok) {
        onMessage('Coffee logged.');
        // Optional reset; keep date and method defaults reasonable
        setCoffeeTime(getCurrentTimeHM());
        setMethod('espresso');
        setAmount(methodDefaults.espresso);
        setCoffeeId('');
      } else onMessage(res.error || 'Failed to log coffee.');
    } finally {
      setSavingCoffee(false);
    }
  }

  return (
    <Card
      title='Log Coffee'
      footer={
        <button
          type='submit'
          form='form-coffee'
          {...blurOnMouseDown}
          className='flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-white hover:bg-emerald-800 disabled:opacity-50'
          disabled={!secretOK || savingCoffee}
        >
          {savingCoffee && <Spinner className='text-foreground/70' />}
          {savingCoffee ? 'Saving…' : 'Save Coffee'}
        </button>
      }
    >
      <form
        id='form-coffee'
        onSubmit={submitCoffee}
        onKeyDown={makeFormHotkeys(() => submitCoffee())}
        className='grid grid-cols-2 gap-4'
      >
        <Field
          label='Date'
          type='date'
          value={coffeeDate}
          onChange={(e) => setCoffeeDate((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape')
              (e.currentTarget as HTMLInputElement).blur();
          }}
        />
        <TimeField label='Time' value={coffeeTime} onChange={setCoffeeTime} />
        <SelectField
          label='Method'
          value={method}
          onChange={(v) => setMethod(v as CoffeeBrewingMethod)}
        >
          <option value='espresso'>espresso</option>
          <option value='v60'>v60</option>
          <option value='chemex'>chemex</option>
          <option value='moka'>moka</option>
          <option value='aero'>aero</option>
          <option value='cold_brew'>cold_brew</option>
          <option value='other'>other</option>
        </SelectField>
        <NumField
          label='Amount (mL)'
          value={amount}
          onCommit={setAmount}
          onKeyDown={mkNumberKeydownHandler({
            onSubmit: () => submitCoffee(),
            step: 10,
          })}
        />
        <SelectField
          label='Coffee (Contentful)'
          value={coffeeId}
          onChange={setCoffeeId}
        >
          <option value=''>— select —</option>
          {coffees.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} — {c.roaster}
            </option>
          ))}
          <option value='0'>None</option>
        </SelectField>
      </form>
    </Card>
  );
}
