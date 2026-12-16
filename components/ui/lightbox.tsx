'use client';

import { useRef } from 'react';
import { X } from 'lucide-react';
import { ContentfulImage } from '@/components/ui/contentful-image';

interface LightboxProps {
  src: string;
  alt: string;
  children: React.ReactNode;
}

/**
 * Wraps an image in a native modal <dialog>, which gives focus trapping,
 * Escape, inert background and focus restoration without a portal.
 */
export function Lightbox({ src, alt, children }: LightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type='button'
        onClick={open}
        className='focus-visible:outline-focus block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-2px]'
        aria-label={`View ${alt || 'image'} in fullscreen`}
      >
        {children}
      </button>
      <dialog
        ref={dialogRef}
        aria-label={`Enlarged image: ${alt}`}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className='m-auto max-h-none max-w-none bg-transparent p-0 text-white backdrop:bg-neutral-950/90 backdrop:backdrop-blur-sm'
      >
        <div className='relative flex max-h-[92vh] max-w-[92vw] flex-col items-center p-4'>
          <button
            type='button'
            onClick={close}
            className='absolute top-0 right-0 z-10 inline-flex size-10 items-center justify-center rounded-full bg-neutral-950/60 text-white/80 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
            aria-label='Close lightbox'
          >
            <X className='size-6' aria-hidden='true' />
          </button>
          <ContentfulImage
            src={src}
            alt={alt}
            width={0}
            height={0}
            sizes='90vw'
            className='h-auto max-h-[82vh] w-auto max-w-full rounded-xl object-contain'
            style={{ width: 'auto', height: 'auto' }}
          />
          {alt && (
            <p className='mt-3 text-center text-sm text-white/75'>{alt}</p>
          )}
        </div>
      </dialog>
    </>
  );
}
