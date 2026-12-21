import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DeathView } from './death-view';

it('allows an immediate boss retry without a timer', () => {
  const retry = vi.fn();
  render(<DeathView id={5} onRetry={retry} />);
  expect(screen.getByText('The Prior reclaimed the gate')).toBeVisible();
  expect(screen.queryByRole('timer')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledOnce();
});
