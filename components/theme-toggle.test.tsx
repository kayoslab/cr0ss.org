import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, screen, within } from '@testing-library/react';

const themeState = vi.hoisted(() => ({
  theme: 'system' as 'system' | 'light' | 'dark',
  setTheme: vi.fn(),
}));

vi.mock('next-themes', () => ({
  useTheme: () => ({
    theme: themeState.theme,
    setTheme: themeState.setTheme,
  }),
}));

import { ThemeToggle } from './theme-toggle';

describe('ThemeToggle', () => {
  beforeEach(() => {
    themeState.theme = 'system';
    themeState.setTheme.mockClear();
  });

  it('shows the selected theme and opens all three choices', () => {
    const { container } = render(<ThemeToggle />);
    const trigger = screen.getByRole('button', {
      name: 'Color theme: System',
    });

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(container.querySelector('svg.lucide-monitor')).toBeInTheDocument();

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const menu = screen.getByRole('group', { name: 'Color theme' });
    const options = within(menu).getAllByRole('button');
    expect(options.map((option) => option.textContent)).toEqual([
      'System',
      'Light',
      'Dark',
    ]);
    expect(
      within(menu).getByRole('button', { name: 'System' })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(within(menu).getByRole('button', { name: 'Light' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('renders the matching icon for system, light and dark', () => {
    const { container, rerender } = render(<ThemeToggle />);
    expect(container.querySelector('svg.lucide-monitor')).toBeInTheDocument();

    themeState.theme = 'light';
    rerender(<ThemeToggle />);
    expect(container.querySelector('svg.lucide-sun')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Color theme: Light' })
    ).toBeInTheDocument();

    themeState.theme = 'dark';
    rerender(<ThemeToggle />);
    expect(container.querySelector('svg.lucide-moon')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Color theme: Dark' })
    ).toBeInTheDocument();
  });

  it('sets the chosen theme and closes the menu', () => {
    render(<ThemeToggle />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Color theme: System' })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Light' }));
    expect(themeState.setTheme).toHaveBeenCalledWith('light');
    expect(screen.queryByRole('group', { name: 'Color theme' })).toBeNull();
  });

  it('selects the system theme explicitly', () => {
    themeState.theme = 'dark';
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole('button', { name: 'Color theme: Dark' }));
    fireEvent.click(screen.getByRole('button', { name: 'System' }));

    expect(themeState.setTheme).toHaveBeenCalledWith('system');
  });

  it('closes on Escape and outside pointer down', () => {
    render(<ThemeToggle />);
    const trigger = screen.getByRole('button', { name: 'Color theme: System' });

    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('group', { name: 'Color theme' })).toBeNull();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('group', { name: 'Color theme' })).toBeNull();
  });
});
