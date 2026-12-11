import { MockedProvider } from '@apollo/client/testing/react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HealthQuery, HealthStatus } from './health-status';

describe('HealthStatus', () => {
  it('renders the API health returned by the BE', async () => {
    const mocks = [
      {
        request: { query: HealthQuery },
        result: {
          data: {
            health: {
              __typename: 'Health' as const,
              status: 'ok',
              service: 'rune-and-reason-be',
              timestamp: '2026-01-01T00:00:00.000Z',
            },
          },
        },
      },
    ];

    render(
      <MockedProvider mocks={mocks}>
        <HealthStatus />
      </MockedProvider>,
    );

    expect(screen.getByText('Checking API…')).toBeInTheDocument();
    expect(await screen.findByText('rune-and-reason-be: ok')).toBeInTheDocument();
  });
});
