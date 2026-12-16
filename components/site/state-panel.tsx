import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StatePanelProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function StatePanel({
  title,
  description,
  action,
  className,
}: StatePanelProps) {
  return (
    <div
      className={cn(
        'border-rule-strong bg-surface/60 rounded-2xl border border-dashed px-6 py-14 text-center',
        className
      )}
    >
      <h2 className='text-h3 text-ink font-semibold'>{title}</h2>
      {description && (
        <p className='text-ink-soft mx-auto mt-2 max-w-md text-sm leading-relaxed text-pretty'>
          {description}
        </p>
      )}
      {action && <div className='mt-6 flex justify-center'>{action}</div>}
    </div>
  );
}
