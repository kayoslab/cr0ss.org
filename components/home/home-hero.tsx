import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { ButtonLink } from '@/components/site/button-link';
import { Container } from '@/components/site/container';
import { Eyebrow } from '@/components/site/eyebrow';
import { HeroVisual } from './hero-visual';

export function HomeHero() {
  return (
    <section className='relative isolate overflow-hidden'>
      <div
        aria-hidden='true'
        className='site-dot-grid pointer-events-none absolute inset-0 -z-10 opacity-70'
      />
      <Container className='relative grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:py-20'>
        <div className='relative z-10 max-w-2xl'>
          <Eyebrow>Simon Krüger</Eyebrow>
          <h1 className='text-display text-ink mt-5 font-semibold text-balance'>
            Bridging technology and business.
          </h1>
          <p className='text-lead text-ink-soft mt-6 max-w-lg text-pretty'>
            Notes on software, commerce and the systems behind digital products.
          </p>
          <div className='mt-8 flex flex-wrap items-center gap-3'>
            <ButtonLink href='/blog'>
              Read the blog
              <ArrowRight className='size-4' aria-hidden='true' />
            </ButtonLink>
            <ButtonLink href='/portfolio' variant='secondary'>
              See the portfolio
              <ArrowUpRight className='size-4' aria-hidden='true' />
            </ButtonLink>
          </div>
        </div>
        <HeroVisual />
      </Container>
    </section>
  );
}
