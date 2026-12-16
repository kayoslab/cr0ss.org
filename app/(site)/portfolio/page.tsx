import type { Metadata } from 'next';
import { getAllProjects } from '@/lib/contentful/api/portfolio';
import { Container } from '@/components/site/container';
import { PageHeader } from '@/components/site/page-header';
import { Prose } from '@/components/site/prose';
import { ReadingMeasure } from '@/components/site/reading-shell';
import { SectionHeader } from '@/components/site/section-header';
import { StatePanel } from '@/components/site/state-panel';
import { ProjectCard } from '@/components/portfolio/project-card';

export const metadata: Metadata = {
  title: 'Portfolio',
  description: 'Things I’ve been building.',
};

// Full biography moved below the work grid so the first project row stays above the fold.
const INTRO_PARAGRAPHS = [
  'With over 15 years in software engineering and a decade of experience in online retail, I focus on bridging the gap between technology and business with clarity, empathy, and long-term impact. I work with prospects and clients to design modern solutions that are not just technically sound, but culturally sustainable, solutions people want to adopt, own and grow with.',
  'My roots are in engineering, but my strength lies in building meaningful relationships and translating complex architecture into human terms. I’ve worked as a solutions architect and requirements engineer, always with a focus on empowering teams, whether it’s a marketer seeing new opportunities for engagement or an engineer excited by how easily they can ship a change.',
  'I leverage my expertise in e-commerce, cloud, and MACH (microservices, API-first, cloud-native, and headless) solutions to guide and advise clients on their digital transformation journeys. At the same time I believe composable commerce isn’t a silver bullet, it’s a shift that succeeds only when your people are ready to lead the way. Beyond client work, I care deeply about how digital commerce evolves, particularly the tension between fast retail and the growing need for ethical, personalized, customer-centric experiences.',
];

export default async function PortfolioPage() {
  const { items } = await getAllProjects();

  return (
    <Container className='pt-8 pb-24 sm:pt-10'>
      <PageHeader
        eyebrow='Portfolio'
        title='Selected work'
        description='Products, tools and experiments built across e-commerce, cloud and the web.'
      />

      <section aria-labelledby='projects-heading' className='mt-10'>
        <h2 id='projects-heading' className='sr-only'>
          Projects
        </h2>
        {items.length > 0 ? (
          <div className='grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
            {items.map((project, index) => (
              <ProjectCard
                key={project.slug}
                project={project}
                headingLevel={3}
                priority={index === 0}
                eager={index > 0 && index < 3}
              />
            ))}
          </div>
        ) : (
          <StatePanel
            title='No projects yet'
            description='New projects will appear here when they are published.'
          />
        )}
      </section>

      <section
        aria-labelledby='about-heading'
        className='border-rule mt-20 border-t pt-10'
      >
        <SectionHeader id='about-heading' eyebrow='About' title='Who am I?' />
        <ReadingMeasure className='mt-5'>
          <Prose size='lg'>
            {INTRO_PARAGRAPHS.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </Prose>
        </ReadingMeasure>
      </section>
    </Container>
  );
}
