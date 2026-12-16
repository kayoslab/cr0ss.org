'use client';

import React, { useEffect, useState } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { GoalPeriod } from '@/app/dashboard/settings/types';
import {
  cls,
  getCurrentTimeHM,
  normalize,
  parseHM,
} from '@/app/dashboard/settings/utils';

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cls(
        'inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent align-[-0.125em]',
        className
      )}
      aria-label='loading'
    />
  );
}

export function Card({
  title,
  children,
  footer,
}: {
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className='border-border bg-card rounded-lg border p-4'>
      <div className='text-foreground mb-3 text-sm font-medium'>{title}</div>
      {children}
      {footer && <div className='pt-3'>{footer}</div>}
    </section>
  );
}

export function GoalField({
  label,
  value,
  period,
  onValueChange,
  onPeriodChange,
  onKeyDown,
}: {
  label: string;
  value: number;
  period: GoalPeriod;
  onValueChange: (v: number) => void;
  onPeriodChange: (p: GoalPeriod) => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
}) {
  const id = React.useId();
  return (
    <div className='grid grid-cols-[1fr_auto] items-end gap-3'>
      <div className='flex flex-col space-y-2'>
        <Label htmlFor={id}>{label}</Label>
        <Input
          id={id}
          type='number'
          value={value}
          onChange={(e) => onValueChange(Number(e.target.value))}
          onKeyDown={onKeyDown}
        />
      </div>
      <Select
        value={period}
        onValueChange={(v: string) => onPeriodChange(v as GoalPeriod)}
      >
        <SelectTrigger className='w-[120px]' aria-label={`${label} period`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='daily'>Daily</SelectItem>
          <SelectItem value='monthly'>Monthly</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

/** Generic text input (also used for date fields). */
export function Field(
  props: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }
) {
  const generatedId = React.useId();
  const { label, id: providedId, ...rest } = props;
  const id = providedId ?? generatedId;
  return (
    <div className='flex flex-col space-y-2'>
      {label && <Label htmlFor={id}>{label}</Label>}
      <Input {...rest} id={id} />
    </div>
  );
}

/**
 * Numeric text field with internal string state to avoid focus loss and Safari scroll jumps.
 * Commits numeric value on blur or Enter. Supports ↑/↓ and ⌘/Ctrl+Enter via onKeyDown prop.
 */
export function NumField({
  label,
  value,
  onCommit,
  placeholder,
  onKeyDown, // optional: allow parent to wire hotkeys/step
}: {
  label: string;
  value: number;
  onCommit: (v: number) => void;
  placeholder?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
  const id = React.useId();
  const [text, setText] = useState<string>(() =>
    Number.isFinite(value) ? String(value) : ''
  );
  const [prevValue, setPrevValue] = useState(value);

  // Derived state pattern - update text when value changes
  if (value !== prevValue) {
    setPrevValue(value);
    const next = Number.isFinite(value) ? String(value) : '';
    setText(next);
  }

  const commit = () => {
    const raw = text.replace(',', '.').trim();
    if (raw === '' || raw === '-') {
      onCommit(0);
      return;
    }
    const num = Number(raw);
    onCommit(Number.isFinite(num) ? num : 0);
  };

  return (
    <div className='flex flex-col space-y-2'>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type='text'
        inputMode='decimal'
        pattern='^-?[0-9]*([.,][0-9]+)?$'
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          // Enter commits value (don't submit form yet)
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
            return;
          }
          // Let parent hotkeys handle ↑/↓, Esc, ⌘/Ctrl+Enter etc.
          onKeyDown?.(e);
        }}
      />
    </div>
  );
}

/** Labeled select using shadcn-ui Select. */
export function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  // Extract option values and labels from children
  const allOptions = React.Children.toArray(children).filter(
    (
      child
    ): child is React.ReactElement<{
      value: string;
      children: React.ReactNode;
    }> => React.isValidElement(child) && child.type === 'option'
  );

  // Find placeholder (option with empty value)
  const placeholderOption = allOptions.find((opt) => opt.props.value === '');
  const placeholder = placeholderOption
    ? String(placeholderOption.props.children)
    : 'Select...';

  // Filter out empty value options (Radix UI doesn't allow empty string values)
  const options = allOptions.filter((opt) => opt.props.value !== '');
  const id = React.useId();

  return (
    <div className='flex flex-col space-y-2'>
      <Label htmlFor={id}>{label}</Label>
      <Select value={value || undefined} onValueChange={onChange}>
        <SelectTrigger id={id} aria-label={label}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.props.value} value={opt.props.value}>
              {opt.props.children}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** 24h time field (HH:mm) without native pickers.
 * - Always 24h across browsers (Chrome/Safari/iOS)
 * - No page scroll jumps (no native spinner)
 * - Validates & normalizes on blur
 * - ↑/↓ to adjust minutes (⇧ = ±5)
 */
export function TimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string; // expected "HH:mm"
  onChange: (v: string) => void;
}) {
  const id = React.useId();
  const [text, setText] = useState<string>(() => normalize(value));

  // keep local text in sync when parent updates externally
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync local edit buffer when parent value changes
    if (value !== text) setText(normalize(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // allow typing partial values like "1", "12:", "12:3"
  function handleChange(raw: string) {
    // strip non-digits/colon, limit to 5 chars
    const cleaned = raw.replace(/[^\d:]/g, '').slice(0, 5);
    // enforce single colon at pos 2 if present
    const parts = cleaned.split(':');
    let next = cleaned;
    if (parts.length > 2) {
      next = `${parts[0]}:${parts[1]}`;
    }
    setText(next);
  }

  function commit() {
    onChange(normalize(text));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    // Enter commits but does NOT submit the parent form
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
      return;
    }
    // Escape just blurs (no grey overlay because it's not native)
    if (e.key === 'Escape') {
      (e.currentTarget as HTMLInputElement).blur();
      return;
    }
    // ↑/↓ adjust minutes; Shift = ±5
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const step = e.shiftKey ? 5 : 1;
      const dir = e.key === 'ArrowUp' ? 1 : -1;
      const { hh, mm } = parseHM(text);
      const total = (hh * 60 + mm + dir * step + 24 * 60) % (24 * 60);
      const nh = Math.floor(total / 60);
      const nm = total % 60;
      const next = `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
      setText(next);
      // also commit to parent so charts/forms see live value
      onChange(next);
    }
  }

  return (
    <div className='flex flex-col space-y-2'>
      <Label htmlFor={id}>{label}</Label>
      <div className='flex gap-2'>
        <Input
          id={id}
          type='text'
          inputMode='numeric'
          pattern='^\d{2}:\d{2}$'
          placeholder='HH:mm'
          value={text}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={commit}
          onKeyDown={onKeyDown}
          className='font-mono'
          aria-label={`${label}, 24-hour time, format HH colon mm`}
        />
        <Button
          type='button'
          variant='outline'
          onClick={() => {
            const curr = getCurrentTimeHM();
            setText(curr);
            onChange(curr);
          }}
        >
          Now
        </Button>
      </div>
    </div>
  );
}
