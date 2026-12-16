import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ProseProps {
  children: ReactNode;
  size?: 'sm' | 'base' | 'lg';
  className?: string;
}

export function Prose({ children, size = 'base', className }: ProseProps) {
  return (
    <div
      className={cn(
        'prose text-ink max-w-none',
        size === 'sm' ? 'prose-sm' : size === 'lg' ? 'prose-lg' : 'prose-base',
        className
      )}
    >
      {children}
    </div>
  );
}
