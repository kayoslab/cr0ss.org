import { describe, it, expect } from 'vitest';
import type { Document } from '@contentful/rich-text-types';
import {
  createHeadingId,
  getReadingTimeMinutes,
  getRichTextHeadings,
  getRichTextWordCount,
} from './rich-text-metrics';
import { createRichTextOptions, PAGE_STYLES } from './rich-text-renderer';
import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { render } from '@testing-library/react';

const text = (value: string) => ({
  nodeType: 'text',
  value,
  marks: [],
  data: {},
});

const paragraph = (value: string) => ({
  nodeType: 'paragraph',
  data: {},
  content: [text(value)],
});

const heading = (level: number, value: string) => ({
  nodeType: `heading-${level}`,
  data: {},
  content: [text(value)],
});

const document = (content: unknown[]) =>
  ({ nodeType: 'document', data: {}, content }) as unknown as Document;

describe('rich-text metrics', () => {
  it('counts words and computes reading time', () => {
    const doc = document([
      paragraph(Array.from({ length: 200 }, () => 'word').join(' ')),
      paragraph('A few more words'),
    ]);

    expect(getRichTextWordCount(doc)).toBe(204);
    expect(getReadingTimeMinutes(doc)).toBe(2);
    expect(getReadingTimeMinutes(document([]))).toBe(0);
  });

  it('extracts heading outlines with stable duplicate-safe ids and offset', () => {
    const doc = document([
      heading(1, 'The work behind the work'),
      paragraph('Body'),
      heading(1, 'The work behind the work'),
      heading(2, 'A Section!'),
    ]);

    const headings = getRichTextHeadings(doc, 1);
    expect(headings).toEqual([
      {
        id: 'the-work-behind-the-work',
        text: 'The work behind the work',
        level: 2,
      },
      {
        id: 'the-work-behind-the-work-2',
        text: 'The work behind the work',
        level: 2,
      },
      { id: 'a-section', text: 'A Section!', level: 3 },
    ]);
    expect(createHeadingId('A Section!', new Map())).toBe('a-section');
  });

  it('renders matching heading ids in the rich-text renderer', () => {
    const doc = document([heading(1, 'The work behind the work')]);
    const { container } = render(
      <>
        {documentToReactComponents(
          doc,
          createRichTextOptions({ assets: { block: [] } }, PAGE_STYLES, {
            enableCodeSnippets: false,
            headingOffset: 1,
          })
        )}
      </>
    );

    const el = container.querySelector('h2');
    expect(el).toHaveAttribute('id', 'the-work-behind-the-work');
    expect(el).toHaveClass('scroll-mt-24');
  });
});
