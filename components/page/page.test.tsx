import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { Page } from './page';
import type { PageProps } from '@/lib/contentful/api/props/page';

const paragraph = (value: string) => ({
  nodeType: 'paragraph',
  data: {},
  content: [{ nodeType: 'text', value, marks: [], data: {} }],
});

function makePage(overrides: Partial<PageProps> = {}): PageProps {
  return {
    sys: { id: 'contact' },
    slug: 'contact',
    title: 'Contact',
    date: new Date('2026-01-01'),
    heroImage: {
      sys: { id: 'hero' },
      url: 'https://images.ctfassets.net/space/id/hash/headshot.png',
    },
    details: {
      json: {
        nodeType: 'document',
        data: {},
        content: [paragraph('Get in touch.')],
      } as unknown as PageProps['details']['json'],
      links: { assets: { block: [] } },
    },
    ...overrides,
  };
}

describe('Page', () => {
  it('renders a square hero beside the rich text', () => {
    const { getByRole, getByText } = render(<Page page={makePage()} />);

    expect(
      getByRole('heading', { level: 1, name: 'Contact' })
    ).toBeInTheDocument();
    expect(getByText('Get in touch.')).toBeInTheDocument();

    const img = getByRole('img', { name: 'Contact' });
    expect(img).toHaveClass('aspect-square', 'object-cover');
    expect(img.closest('.grid')).toBeInTheDocument();

    const src = new URL(img.getAttribute('src') ?? '');
    expect(src.searchParams.get('fit')).toBe('fill');
    expect(src.searchParams.get('w')).toBe(src.searchParams.get('h'));
  });

  it('keeps the prose centered at reading measure when there is no hero image', () => {
    const { container, queryByRole } = render(
      <Page page={makePage({ heroImage: undefined })} />
    );

    expect(queryByRole('img')).not.toBeInTheDocument();
    const measure = container.querySelector('.prose')?.parentElement;
    expect(measure).toHaveClass('max-w-measure', 'mx-auto');
  });
});
