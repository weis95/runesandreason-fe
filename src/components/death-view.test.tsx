import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DeathView } from './death-view';

afterEach(() => vi.useRealTimers());
it('locks the respawn for thirty seconds and invokes the restart only once', () => {
  vi.useFakeTimers();
  const respawn = vi.fn();
  render(
    <DeathView
      respawnAt={Date.now() + 30000}
      deaths={2}
      reason="Compare the rule with the output."
      onRespawn={respawn}
    />,
  );
  expect(screen.getByRole('heading', { name: 'You died' })).toBeVisible();
  expect(screen.getByRole('timer')).toHaveTextContent('Respawning in 30 seconds');
  act(() => vi.advanceTimersByTime(29000));
  expect(screen.getByRole('timer')).toHaveTextContent('Respawning in 1 second');
  expect(respawn).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1000));
  expect(respawn).toHaveBeenCalledOnce();
  act(() => vi.advanceTimersByTime(10000));
  expect(respawn).toHaveBeenCalledOnce();
});
it('uses the saved deadline instead of restarting the penalty on mount', () => {
  vi.useFakeTimers();
  const respawn = vi.fn();
  const { unmount } = render(
    <DeathView
      respawnAt={Date.now() + 8000}
      deaths={1}
      reason="Previous attempt."
      onRespawn={respawn}
    />,
  );
  expect(screen.getByRole('timer')).toHaveTextContent('Respawning in 8 seconds');
  unmount();
  act(() => vi.advanceTimersByTime(30000));
  expect(respawn).not.toHaveBeenCalled();
});
