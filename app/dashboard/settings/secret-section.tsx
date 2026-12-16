'use client';

import type React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, Spinner } from '@/app/dashboard/settings/fields';
import {
  blurOnMouseDown,
  cls,
  makeFormHotkeys,
} from '@/app/dashboard/settings/utils';

type SecretSectionProps = {
  secret: string;
  onSecretChange: (value: string) => void;
  secretOK: boolean;
  checking: boolean;
  onSubmit: (e?: React.FormEvent) => void;
};

export function SecretSection({
  secret,
  onSecretChange,
  secretOK,
  checking,
  onSubmit,
}: SecretSectionProps) {
  return (
    <Card
      title='API Secret'
      footer={
        <Button
          type='submit'
          form='form-secret'
          disabled={checking || !secret}
          {...blurOnMouseDown}
        >
          {checking && <Spinner className='text-foreground/70' />}
          {checking ? 'Checking…' : 'Save & Load'}
        </Button>
      }
    >
      <form
        id='form-secret'
        onSubmit={onSubmit}
        onKeyDown={makeFormHotkeys(() => onSubmit())}
        className='flex items-end gap-3'
      >
        <div className='flex-1 space-y-2'>
          <Label htmlFor='api-secret'>Secret</Label>
          <Input
            id='api-secret'
            type='password'
            value={secret}
            onChange={(e) => onSecretChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape')
                (e.currentTarget as HTMLInputElement).blur();
            }}
            placeholder='x-vercel-revalidation-key'
            autoComplete='off'
          />
        </div>
        <span
          className={cls(
            'text-sm',
            secretOK
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-muted-foreground'
          )}
        >
          {secretOK ? 'Valid' : 'Enter secret to unlock forms'}
        </span>
      </form>
    </Card>
  );
}
