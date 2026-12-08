import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import SettingsClient from '@/app/dashboard/settings/settings.client';

describe('SettingsClient', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders all settings cards and coffee table rows', () => {
    render(
      <SettingsClient
        coffees={[
          { id: 'cf-1', name: 'Ethiopia Worka', roaster: 'The Barn' },
          { id: 'cf-2', name: 'Colombia Huila', roaster: 'Bonanza' },
        ]}
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Dashboard Settings' })
    ).toBeInTheDocument();
    expect(screen.getByText('API Secret')).toBeInTheDocument();
    expect(screen.getByText('Body Data')).toBeInTheDocument();
    expect(screen.getByText('Goal Data (this month)')).toBeInTheDocument();
    expect(screen.getByText('Strava Integration')).toBeInTheDocument();
    expect(
      screen.getByText('Coffee Data (latest 20 from Contentful)')
    ).toBeInTheDocument();
    expect(screen.getByText('Log Day')).toBeInTheDocument();
    expect(screen.getByText('Log Coffee')).toBeInTheDocument();
    expect(screen.getByText('Log Workout')).toBeInTheDocument();

    expect(screen.getByText('Ethiopia Worka')).toBeInTheDocument();
    expect(screen.getByText('Bonanza')).toBeInTheDocument();
    expect(
      screen.getByText('Enter secret to unlock forms')
    ).toBeInTheDocument();
  });

  it('validates secret, hydrates body/goals/day, and fetches Strava status', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        const url = String(input);
        if (url === '/api/auth/check') {
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }
        if (url === '/api/habits/body') {
          return new Response(JSON.stringify({ weight_kg: 74.5 }), {
            status: 200,
          });
        }
        if (url === '/api/habits/goal') {
          return new Response(
            JSON.stringify({ steps: { target: 10000, period: 'daily' } }),
            { status: 200 }
          );
        }
        if (url.startsWith('/api/habits/day?date=')) {
          return new Response(
            JSON.stringify({
              date: '2026-12-08',
              sleep_score: 88,
              focus_minutes: 120,
              steps: 9000,
              reading_minutes: 30,
              outdoor_minutes: 45,
              writing_minutes: 20,
              coding_minutes: 180,
            }),
            { status: 200 }
          );
        }
        if (url === '/api/strava/auth/status') {
          return new Response(
            JSON.stringify({
              connected: true,
              athlete: { id: '42', name: 'Simon' },
              lastSync: null,
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ error: 'Not found' }), {
          status: 404,
        });
      });

    render(<SettingsClient coffees={[]} />);

    const secretInput = screen.getByPlaceholderText(
      'x-vercel-revalidation-key'
    );
    fireEvent.change(secretInput, { target: { value: 'valid-secret-123' } });

    const saveButton = screen.getByRole('button', { name: 'Save & Load' });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText('Valid')).toBeInTheDocument();
    });

    expect(localStorage.getItem('dashboard_secret')).toBe('valid-secret-123');
    expect(screen.getAllByText('Secret saved. Data loaded.').length).toBe(2);

    await waitFor(() => {
      expect(screen.getByText('Connected')).toBeInTheDocument();
      expect(screen.getByText('Simon')).toBeInTheDocument();
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/auth/check',
      expect.objectContaining({ method: 'GET' })
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/strava/auth/status',
      expect.objectContaining({ method: 'GET' })
    );
  });
});
