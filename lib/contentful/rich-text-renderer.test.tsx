import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import type { Document } from '@contentful/rich-text-types';
import { createRichTextOptions, PAGE_STYLES } from './rich-text-renderer';

const document = {
  nodeType: 'document',
  data: {},
  content: [
    {
      nodeType: 'paragraph',
      data: {},
      content: [
        {
          nodeType: 'text',
          value: 'Line one\nLine two\nLine three',
          marks: [],
          data: {},
        },
      ],
    },
  ],
} as unknown as Document;

describe('createRichTextOptions', () => {
  it('renders soft line breaks inside text nodes as <br> elements', () => {
    const { container } = render(
      <>
        {documentToReactComponents(
          document,
          createRichTextOptions({ assets: { block: [] } }, PAGE_STYLES, {
            enableCodeSnippets: false,
            headingOffset: 1,
          })
        )}
      </>
    );

    const paragraph = container.querySelector('p');
    expect(paragraph).not.toBeNull();
    expect(paragraph?.querySelectorAll('br')).toHaveLength(2);
    expect(paragraph?.textContent).toBe('Line oneLine twoLine three');
  });
});
