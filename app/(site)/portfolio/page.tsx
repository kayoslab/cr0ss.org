import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getAllProjects } from '@/lib/contentful/api/portfolio';
import { Container } from '@/components/site/container';
import { PageHeader } from '@/components/site/page-header';
import { SectionHeader } from '@/components/site/section-header';
import { StatePanel } from '@/components/site/state-panel';

export const metadata: Metadata = {
  title: 'Portfolio',
  description: 'Things I’ve been building.',
};

// Intro copy (repurposed from the retired About page).
const INTRO_PARAGRAPHS = [
  'With over 15 years in software engineering and a decade of experience in online retail, I focus on bridging the gap between technology and business with clarity, empathy, and long-term impact. I work with prospects and clients to design modern solutions that are not just technically sound, but culturally sustainable, solutions people want to adopt, own and grow with.',
  'My roots are in engineering, but my strength lies in building meaningful relationships and translating complex architecture into human terms. I’ve worked as a solutions architect and requirements engineer, always with a focus on empowering teams, whether it’s a marketer seeing new opportunities for engagement or an engineer excited by how easily they can ship a change.',
  'I leverage my expertise in e-commerce, cloud, and MACH (microservices, API-first, cloud-native, and headless) solutions to guide and advise clients on their digital transformation journeys. At the same time I believe composable commerce isn’t a silver bullet, it’s a shift that succeeds only when your people are ready to lead the way. Beyond client work, I care deeply about how digital commerce evolves, particularly the tension between fast retail and the growing need for ethical, personalized, customer-centric experiences.',
];

export default async function PortfolioPage() {
  const { items } = await getAllProjects();

  return (
    <Container className='pt-10 pb-24 sm:pt-14'>
      <PageHeader eyebrow='Portfolio' title='Who am I?' />
      <div className='text-lead text-ink-soft mt-6 max-w-[44rem] space-y-5 text-pretty'>
        {INTRO_PARAGRAPHS.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>

      <section aria-labelledby='projects-heading' className='mt-16'>
        <SectionHeader
          id='projects-heading'
          eyebrow='Selected work'
          title="Things I've been building"
        />

        {items.length > 0 ? (
          <div className='mt-8 grid gap-4 sm:grid-cols-2'>
            {items.map((project) => (
              <Link
                key={project.slug}
                href={`/portfolio/${project.slug}`}
                className='group border-rule bg-surface hover:border-rule-strong flex flex-col rounded-2xl border p-6 transition-colors'
              >
                <div className='flex items-start justify-between gap-4'>
                  <h3 className='text-h3 text-ink font-semibold break-words'>
                    {project.title}
                  </h3>
                  <ArrowUpRight
                    className='text-ink-muted group-hover:text-ink mt-1 size-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                    aria-hidden='true'
                  />
                </div>
                <p className='text-ink-soft mt-2 text-sm leading-relaxed text-pretty'>
                  {project.summary}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <StatePanel
            className='mt-8'
            title='No projects yet'
            description='New projects will appear here when they are published.'
          />
        )}
      </section>
    </Container>
  );
}
