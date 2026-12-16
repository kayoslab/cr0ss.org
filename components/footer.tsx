import Link from 'next/link';
import { CurrentYear } from '@/components/current-year';
import { Container } from '@/components/site/container';
import {
  GitHubIcon,
  InstagramIcon,
  LinkedInIcon,
} from '@/components/social-icons';

const socialLinks = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/cr0ss.mind/',
    Icon: InstagramIcon,
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/cr0ss/',
    Icon: LinkedInIcon,
  },
  { label: 'GitHub', href: 'https://github.com/kayoslab', Icon: GitHubIcon },
];

export default function Footer() {
  return (
    <footer className='border-rule mt-auto border-t'>
      <Container className='flex flex-col gap-5 py-10 sm:flex-row sm:items-center sm:justify-between'>
        <p className='text-ink-muted text-sm'>
          © <CurrentYear /> Simon Krüger
          <span aria-hidden='true' className='text-rule-strong mx-2'>
            ·
          </span>
          {/* Impressum must stay reachable from every page. */}
          <Link
            href='/page/imprint'
            className='decoration-ink-muted/40 hover:text-ink hover:decoration-ink underline underline-offset-4 transition-colors'
          >
            Imprint
          </Link>
        </p>
        <ul className='flex items-center gap-1'>
          {socialLinks.map(({ label, href, Icon }) => (
            <li key={label}>
              <a
                href={href}
                aria-label={label}
                title={label}
                rel='me noopener'
                target='_blank'
                className='text-ink-muted hover:bg-surface hover:text-ink inline-flex size-10 items-center justify-center rounded-full transition-colors'
              >
                <Icon className='size-5' aria-hidden='true' />
                <span className='sr-only'>(opens in new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </Container>
    </footer>
  );
}
