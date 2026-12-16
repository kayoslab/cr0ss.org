import { Options } from '@contentful/rich-text-react-renderer';
import { BLOCKS, INLINES, Block, Inline } from '@contentful/rich-text-types';
import { Fragment } from 'react';
import Link from 'next/link';
import { createHeadingId, richTextNodeText } from './rich-text-metrics';
import { cn } from '@/lib/utils';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash';
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css';
import diff from 'react-syntax-highlighter/dist/esm/languages/prism/diff';
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json';
import markdown from 'react-syntax-highlighter/dist/esm/languages/prism/markdown';
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python';
import sql from 'react-syntax-highlighter/dist/esm/languages/prism/sql';
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx';
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript';
import yaml from 'react-syntax-highlighter/dist/esm/languages/prism/yaml';

// The default export bundles every highlight.js grammar (~2.8 MB) yet the
// theme is a Prism one, so most tokens never matched. Register only Prism
// grammars for the languages the content uses; anything else renders plain.
for (const [name, grammar] of Object.entries({
  bash,
  css,
  diff,
  javascript,
  json,
  markdown,
  python,
  sql,
  tsx,
  typescript,
  yaml,
})) {
  SyntaxHighlighter.registerLanguage(name, grammar);
}
SyntaxHighlighter.registerLanguage('ts', typescript);
SyntaxHighlighter.registerLanguage('js', javascript);
SyntaxHighlighter.registerLanguage('shell', bash);
SyntaxHighlighter.registerLanguage('sh', bash);
SyntaxHighlighter.registerLanguage('yml', yaml);
SyntaxHighlighter.registerLanguage('py', python);
import { LightboxImage } from '@/components/blog/lightbox-image';

/**
 * Type definitions for Contentful rich-text content
 */
export interface ContentfulAsset {
  sys: {
    id: string;
  };
  url: string;
  title?: string;
  description?: string;
  fileName?: string;
}

export interface ContentfulCodeSnippet {
  sys: {
    id: string;
  };
  __typename: string;
  codeSnippet: string;
  language: string;
}

export interface ContentfulLinks {
  assets: {
    block: ContentfulAsset[];
  };
  entries?: {
    block?: ContentfulCodeSnippet[];
  };
}

export interface RichTextStyleConfig {
  heading1?: string;
  heading2?: string;
  heading3?: string;
  heading4?: string;
  heading5?: string;
  heading6?: string;
  paragraph?: string;
  quote?: string;
  ulList?: string;
  olList?: string;
  listItem?: string;
  hyperlink?: string;
}

/**
 * Default editorial styles shared by blog articles and pages. The Tailwind
 * typography plugin handles the base rhythm; these classes tune the tokens.
 */
const EDITORIAL_STYLES: RichTextStyleConfig = {
  heading1:
    'mt-10 mb-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl',
  heading2:
    'mt-8 mb-3 text-2xl font-semibold tracking-tight text-ink sm:text-3xl',
  heading3: 'mt-6 mb-2.5 text-xl font-semibold tracking-tight text-ink',
  heading4: 'mt-5 mb-2 text-lg font-semibold text-ink',
  heading5: 'mt-5 mb-2 text-base font-semibold text-ink',
  heading6: 'mt-4 mb-2 text-sm font-semibold tracking-wide text-ink uppercase',
  paragraph: 'mb-5 leading-relaxed',
  quote: 'my-8 border-l-2 border-rule-strong pl-5 text-lg text-ink italic',
  ulList: 'my-5 list-disc pl-5',
  olList: 'my-5 list-decimal pl-5',
  listItem: 'my-1',
  hyperlink:
    'font-medium text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink',
};

export const BLOG_ARTICLE_STYLES = EDITORIAL_STYLES;
export const PAGE_STYLES = EDITORIAL_STYLES;

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Creates rich-text rendering options for Contentful content
 * @param links - Contentful links object containing assets and entries
 * @param styles - Custom style configuration
 * @param options - Additional options for rendering
 */
export function createRichTextOptions(
  links: ContentfulLinks,
  styles: RichTextStyleConfig = BLOG_ARTICLE_STYLES,
  options: { enableCodeSnippets?: boolean; headingOffset?: number } = {
    enableCodeSnippets: true,
  }
): Options {
  const headingOffset = options.headingOffset ?? 0;
  const seenHeadings = new Map<string, number>();
  const heading = (
    level: HeadingLevel,
    children: React.ReactNode,
    node?: Block | Inline
  ) => {
    const adjusted = Math.min(6, Math.max(1, level + headingOffset));
    const HeadingTag = `h${adjusted}` as
      'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
    const key = `heading${adjusted}` as
      | 'heading1'
      | 'heading2'
      | 'heading3'
      | 'heading4'
      | 'heading5'
      | 'heading6';
    const id = node
      ? createHeadingId(richTextNodeText(node), seenHeadings)
      : undefined;
    return (
      <HeadingTag id={id} className={cn(styles[key], 'scroll-mt-24')}>
        {children}
      </HeadingTag>
    );
  };

  // Create an asset map for quick lookups
  const assetMap = new Map<string, ContentfulAsset>();
  if (links?.assets?.block) {
    for (const asset of links.assets.block) {
      assetMap.set(asset.sys.id, asset);
    }
  }

  const renderNode: Options['renderNode'] = {
    [BLOCKS.HEADING_1]: (node: Block | Inline, children: React.ReactNode) => {
      return heading(1, children, node);
    },
    [BLOCKS.HEADING_2]: (node: Block | Inline, children: React.ReactNode) => {
      return heading(2, children, node);
    },
    [BLOCKS.HEADING_3]: (node: Block | Inline, children: React.ReactNode) => {
      return heading(3, children, node);
    },
    [BLOCKS.HEADING_4]: (node: Block | Inline, children: React.ReactNode) => {
      return heading(4, children, node);
    },
    [BLOCKS.HEADING_5]: (node: Block | Inline, children: React.ReactNode) => {
      return heading(5, children, node);
    },
    [BLOCKS.HEADING_6]: (node: Block | Inline, children: React.ReactNode) => {
      return heading(6, children, node);
    },
    [BLOCKS.PARAGRAPH]: (node: Block | Inline, children: React.ReactNode) => {
      return <p className={styles.paragraph}>{children}</p>;
    },
    [BLOCKS.QUOTE]: (node: Block | Inline, children: React.ReactNode) => {
      return <blockquote className={styles.quote}>{children}</blockquote>;
    },
    [BLOCKS.UL_LIST]: (node: Block | Inline, children: React.ReactNode) => {
      return <ul className={styles.ulList}>{children}</ul>;
    },
    [BLOCKS.OL_LIST]: (node: Block | Inline, children: React.ReactNode) => {
      return <ol className={styles.olList}>{children}</ol>;
    },
    [BLOCKS.LIST_ITEM]: (node: Block | Inline, children: React.ReactNode) => {
      return <li className={styles.listItem}>{children}</li>;
    },
    [BLOCKS.TABLE]: (node: Block | Inline, children: React.ReactNode) => {
      return (
        <div className='border-rule my-6 overflow-x-auto rounded-xl border'>
          <table className='w-full border-collapse text-left text-sm'>
            <tbody>{children}</tbody>
          </table>
        </div>
      );
    },
    [BLOCKS.EMBEDDED_ASSET]: (node: Block | Inline) => {
      const assetId = (node as Block).data?.target?.sys?.id;
      if (!assetId) return null;

      const asset = assetMap.get(assetId);
      if (!asset) {
        console.warn('Asset not found:', assetId);
        return null;
      }

      return (
        <div className='my-6'>
          <LightboxImage
            src={asset.url}
            alt={asset.description || asset.title || 'Embedded asset'}
          />
        </div>
      );
    },
    [BLOCKS.EMBEDDED_ENTRY]: (node: Block | Inline) => {
      if (!options.enableCodeSnippets) return null;

      const entryId = (node as Block).data?.target?.sys?.id;
      if (!entryId) return null;

      // Find the entry in the links
      const entry = links?.entries?.block?.find(
        (entry) => entry?.sys?.id === entryId
      );

      if (!entry) {
        console.warn('Entry not found:', entryId);
        return null;
      }

      // Check if it's a code snippet content type
      if (entry.__typename === 'CodeSnippet') {
        const { codeSnippet, language } = entry;
        return (
          <SyntaxHighlighter
            style={vscDarkPlus}
            language={language?.toLowerCase() || 'text'}
            showLineNumbers={true}
            wrapLines={true}
            customStyle={{
              margin: '2em 0',
              padding: '1em',
              borderRadius: '0.5em',
            }}
          >
            {codeSnippet}
          </SyntaxHighlighter>
        );
      }

      return null;
    },
    [INLINES.HYPERLINK]: (node: Block | Inline, children: React.ReactNode) => {
      const uri = (node as Inline).data?.uri;
      if (!uri) return <>{children}</>;

      const isExternal = uri.startsWith('http');
      return (
        <Link
          href={uri}
          className={styles.hyperlink}
          target={isExternal ? '_blank' : '_self'}
          rel={isExternal ? 'noopener noreferrer' : ''}
          style={{ wordWrap: 'break-word' }}
        >
          {children}
          {isExternal && <span className='sr-only'> (opens in new tab)</span>}
        </Link>
      );
    },
  };

  // Contentful stores soft line breaks (Shift+Enter) as "\n" inside text
  // nodes. Browsers collapse that whitespace, so turn it into real <br>s.
  const renderText: NonNullable<Options['renderText']> = (text) => {
    const lines = text.split(/\r?\n/);
    if (lines.length === 1) return text;

    return lines.map((line, index) => (
      <Fragment key={index}>
        {line}
        {index < lines.length - 1 && <br />}
      </Fragment>
    ));
  };

  return { renderNode, renderText };
}
