'use client';

import { useEffect, useRef, useState } from 'react';
import { createPerceptionField } from './perception-field';

export function HeroVisual() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const field = createPerceptionField(canvas, () => setReady(true));
    return () => field.dispose();
  }, []);

  return (
    <div
      aria-hidden='true'
      className='bg-surface-2 shadow-ink/5 ring-rule relative isolate aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-xl ring-1 transition-colors max-lg:pointer-events-none max-lg:absolute max-lg:inset-0 max-lg:aspect-auto max-lg:rounded-none max-lg:shadow-none max-lg:ring-0 lg:aspect-square dark:bg-[#080a0c] dark:shadow-2xl dark:shadow-black/40 dark:ring-white/10'
    >
      {/* Static poster fallback: matches the shader's monochrome contour field. */}
      <div
        className='absolute inset-0 dark:hidden'
        style={{
          backgroundImage: [
            'radial-gradient(120% 90% at 25% 20%, rgba(255,255,255,0.65), transparent 55%)',
            'radial-gradient(90% 70% at 80% 75%, rgba(0,0,0,0.05), transparent 60%)',
            'repeating-radial-gradient(circle at 45% 45%, transparent 0 13px, rgba(20,20,20,0.16) 14px, transparent 15px 30px)',
          ].join(', '),
        }}
      />
      <div
        className='absolute inset-0 hidden dark:block'
        style={{
          backgroundImage: [
            'radial-gradient(120% 90% at 25% 20%, rgba(255,255,255,0.16), transparent 55%)',
            'radial-gradient(90% 70% at 80% 75%, rgba(255,255,255,0.09), transparent 60%)',
            'repeating-radial-gradient(circle at 45% 45%, transparent 0 13px, rgba(255,255,255,0.14) 14px, transparent 15px 30px)',
          ].join(', '),
        }}
      />
      <div className='site-dot-grid absolute inset-0 opacity-40 lg:opacity-60' />
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* On mobile the field sits behind the hero copy; soften it under the text. */}
      <div className='from-paper/55 via-paper/20 pointer-events-none absolute inset-0 bg-gradient-to-r to-transparent lg:hidden' />

      {/* Scrims keep the overlay labels legible over bright contour lines. */}
      <div className='from-paper/85 pointer-events-none absolute inset-x-0 top-0 hidden h-24 bg-gradient-to-b to-transparent lg:block dark:from-black/70' />
      <div className='from-paper/85 pointer-events-none absolute inset-x-0 bottom-0 hidden h-24 bg-gradient-to-t to-transparent lg:block dark:from-black/70' />

      <div className='pointer-events-none absolute inset-0 hidden flex-col justify-between p-5 lg:flex'>
        <div className='text-ink-muted flex items-center justify-between gap-4 font-mono text-[10px] tracking-[0.2em] uppercase dark:text-white/65'>
          <span>
            <span className='hidden sm:inline'>Fig. 01 — </span>Perception field
          </span>
          <span className='inline-flex items-center gap-2'>
            <span
              className={`size-1.5 rounded-full ${
                ready ? 'bg-ink dark:bg-white' : 'bg-ink/30 dark:bg-white/40'
              }`}
            />
            <span className='hidden sm:inline'>
              {ready ? 'WebGPU live' : 'Static'}
            </span>
          </span>
        </div>
        <div className='text-ink-muted flex items-end justify-between font-mono text-[10px] tracking-[0.2em] uppercase dark:text-white/65'>
          <span className='hidden sm:inline'>Move to disturb</span>
        </div>
      </div>
    </div>
  );
}
