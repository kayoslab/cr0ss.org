import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { SearchResult } from './search-result';
import type { AlgoliaHit } from '@/lib/algolia/client';

describe('SearchResult', () => {
  const mockHit: AlgoliaHit = {
    objectID: '1',
    title: 'Test Post',
    summary: 'This is a test summary',
    categories: ['tech', 'programming'],
    url: '/test-post',
  };

  const mockOnClick = vi.fn();

  beforeEach(() => {
    mockOnClick.mockClear();
  });

  it('should render the hit title', () => {
    const { getByText } = render(
      <SearchResult hit={mockHit} onClick={mockOnClick} isSelected={false} />
    );

    expect(getByText('Test Post')).toBeInTheDocument();
  });

  it('should render the summary when provided', () => {
    const { getByText } = render(
      <SearchResult hit={mockHit} onClick={mockOnClick} isSelected={false} />
    );

    expect(getByText('This is a test summary')).toBeInTheDocument();
  });

  it('should not render summary section when summary is missing', () => {
    const hitWithoutSummary = { ...mockHit, summary: undefined };

    const { queryByText } = render(
      <SearchResult
        hit={hitWithoutSummary}
        onClick={mockOnClick}
        isSelected={false}
      />
    );

    expect(queryByText('This is a test summary')).not.toBeInTheDocument();
  });

  it('should render categories when provided', () => {
    const { getByText } = render(
      <SearchResult hit={mockHit} onClick={mockOnClick} isSelected={false} />
    );

    expect(getByText('tech')).toBeInTheDocument();
    expect(getByText('programming')).toBeInTheDocument();
  });

  it('should not render categories when empty', () => {
    const hitWithoutCategories = { ...mockHit, categories: [] };

    const { container } = render(
      <SearchResult
        hit={hitWithoutCategories}
        onClick={mockOnClick}
        isSelected={false}
      />
    );

    expect(container.querySelectorAll('.rounded-full')).toHaveLength(0);
  });

  it('should call onClick with hit when clicked', () => {
    const { getByRole } = render(
      <SearchResult hit={mockHit} onClick={mockOnClick} isSelected={false} />
    );

    const option = getByRole('option');
    fireEvent.click(option);

    expect(mockOnClick).toHaveBeenCalledWith(mockHit);
    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  it('should apply selected styling when isSelected is true', () => {
    const { getByRole } = render(
      <SearchResult hit={mockHit} onClick={mockOnClick} isSelected={true} />
    );

    const option = getByRole('option');
    expect(option).toHaveAttribute('aria-selected', 'true');
    expect(option).toHaveClass('bg-surface-2');
  });

  it('should apply hover styling when isSelected is false', () => {
    const { getByRole } = render(
      <SearchResult hit={mockHit} onClick={mockOnClick} isSelected={false} />
    );

    const option = getByRole('option');
    expect(option).toHaveAttribute('aria-selected', 'false');
    expect(option).toHaveClass('hover:bg-surface-2/70');
  });

  it('should render as a button element with option semantics', () => {
    const { container, getByRole } = render(
      <SearchResult hit={mockHit} onClick={mockOnClick} isSelected={false} />
    );

    expect(getByRole('option').tagName).toBe('BUTTON');
    expect(container.querySelector('button')).toHaveAttribute('type', 'button');
  });

  it('should limit displayed categories to 2 and show overflow count', () => {
    const hitWithManyCategories = {
      ...mockHit,
      categories: ['tech', 'programming', 'react', 'typescript'],
    };

    const { getByText, queryByText } = render(
      <SearchResult
        hit={hitWithManyCategories}
        onClick={mockOnClick}
        isSelected={false}
      />
    );

    expect(getByText('tech')).toBeInTheDocument();
    expect(getByText('programming')).toBeInTheDocument();

    expect(queryByText('react')).not.toBeInTheDocument();
    expect(queryByText('typescript')).not.toBeInTheDocument();

    expect(getByText('+2')).toBeInTheDocument();
  });

  it('should have correct text alignment', () => {
    const { getByRole } = render(
      <SearchResult hit={mockHit} onClick={mockOnClick} isSelected={false} />
    );

    expect(getByRole('option')).toHaveClass('text-left');
  });

  it('should render with minimal data (only title)', () => {
    const minimalHit: AlgoliaHit = {
      objectID: '2',
      title: 'Minimal Post',
      categories: [],
      url: '/minimal',
    };

    const { getByText, queryByText } = render(
      <SearchResult hit={minimalHit} onClick={mockOnClick} isSelected={false} />
    );

    expect(getByText('Minimal Post')).toBeInTheDocument();
    expect(queryByText(/This is/)).not.toBeInTheDocument();
  });

  it('should render thumbnail when image is provided', () => {
    const hitWithImage: AlgoliaHit = {
      ...mockHit,
      image: 'https://example.com/image.jpg',
    };

    const { container } = render(
      <SearchResult
        hit={hitWithImage}
        onClick={mockOnClick}
        isSelected={false}
      />
    );

    const img = container.querySelector('img');
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('alt', '');
  });

  it('should not render thumbnail when no image', () => {
    const { container } = render(
      <SearchResult hit={mockHit} onClick={mockOnClick} isSelected={false} />
    );

    expect(container.querySelector('img')).not.toBeInTheDocument();
  });

  it('should render a decorative arrow indicator', () => {
    const { container } = render(
      <SearchResult hit={mockHit} onClick={mockOnClick} isSelected={false} />
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('should apply selected styling to the arrow when selected', () => {
    const { container } = render(
      <SearchResult hit={mockHit} onClick={mockOnClick} isSelected={true} />
    );

    expect(container.querySelector('svg')).toHaveClass('text-ink');
  });
});
