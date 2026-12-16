import { ButtonLink } from '@/components/site/button-link';

/**
 * The 404 body shared by app/not-found.tsx (unmatched URLs, rendered under
 * the root layout only) and app/(site)/not-found.tsx (`notFound()` from a
 * site route, rendered inside the site layout). Each wrapper supplies the
 * page chrome and <main> landmark.
 */
export function NotFoundContent() {
  return (
    <section className='mx-auto flex max-w-md flex-col items-center px-5 py-24 text-center'>
      <p className='text-meta text-ink-muted font-mono uppercase'>404</p>
      <h1 className='text-h2 text-ink mt-3 font-semibold'>Page not found</h1>
      <p className='text-muted-foreground mt-3'>
        The page you are looking for does not exist or has moved.
      </p>
      <div className='mt-8 flex flex-wrap justify-center gap-3'>
        <ButtonLink href='/' size='sm'>
          Go home
        </ButtonLink>
        <ButtonLink href='/blog' variant='secondary' size='sm'>
          Read the blog
        </ButtonLink>
      </div>
    </section>
  );
}
