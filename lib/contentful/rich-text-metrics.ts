import type { Document } from '@contentful/rich-text-types';

type RichTextNode = {
  nodeType?: string;
  value?: string;
  content?: RichTextNode[];
};

const HEADING_TYPES = new Set([
  'heading-1',
  'heading-2',
  'heading-3',
  'heading-4',
  'heading-5',
  'heading-6',
]);

export interface RichTextHeading {
  id: string;
  text: string;
  level: number;
}

function collectText(node: RichTextNode | null | undefined, parts: string[]) {
  if (!node) return;
  if (typeof node.value === 'string') parts.push(node.value);
  if (Array.isArray(node.content)) {
    for (const child of node.content) collectText(child, parts);
  }
}

export function richTextNodeText(node: unknown): string {
  const parts: string[] = [];
  collectText(node as RichTextNode, parts);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export function richTextPlainText(
  document: Document | null | undefined
): string {
  if (!document) return '';
  const parts: string[] = [];
  collectText(document as RichTextNode, parts);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export function getRichTextWordCount(
  document: Document | null | undefined
): number {
  const text = richTextPlainText(document);
  return text ? text.split(/\s+/).length : 0;
}

export function getReadingTimeMinutes(
  document: Document | null | undefined,
  wordsPerMinute = 200
): number {
  const words = getRichTextWordCount(document);
  return words === 0 ? 0 : Math.max(1, Math.ceil(words / wordsPerMinute));
}

export function createHeadingId(
  text: string,
  seen: Map<string, number>
): string {
  const base =
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section';
  const count = (seen.get(base) ?? 0) + 1;
  seen.set(base, count);
  return count === 1 ? base : `${base}-${count}`;
}

export function getRichTextHeadings(
  document: Document | null | undefined,
  headingOffset = 0
): RichTextHeading[] {
  if (!document) return [];
  const seen = new Map<string, number>();
  const headings: RichTextHeading[] = [];

  const walk = (nodes: RichTextNode[]) => {
    for (const node of nodes) {
      if (node.nodeType && HEADING_TYPES.has(node.nodeType)) {
        const text = richTextNodeText(node);
        const id = createHeadingId(text, seen);
        const sourceLevel = Number(node.nodeType.slice(-1));
        const level = Math.min(6, Math.max(1, sourceLevel + headingOffset));
        headings.push({ id, text, level });
      }
      if (Array.isArray(node.content)) walk(node.content);
    }
  };

  walk(document.content as RichTextNode[]);
  return headings;
}
