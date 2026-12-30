import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { HealthStatus } from './health-status';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('checks the API through the same origin and reports the service name', async () => {
  const fetch = vi.fn(async () => Response.json({ status: 'ok', service: 'rune-and-reason-be' }));
  vi.stubGlobal('fetch', fetch);
  render(<HealthStatus />);
  expect(screen.getByText('Checking API…')).toBeInTheDocument();
  expect(await screen.findByText('rune-and-reason-be: ok')).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith('/api/health', expect.objectContaining({ cache: 'no-store' }));
});

it.each([
  () => Response.json({ status: 'offline' }),
  () => new Response(null, { status: 503 }),
  () => Promise.reject(new Error('Offline')),
])('reports failed or unhealthy responses', async (response) => {
  vi.stubGlobal('fetch', response);
  render(<HealthStatus />);
  expect(await screen.findByText(/API unreachable/)).toBeInTheDocument();
});
