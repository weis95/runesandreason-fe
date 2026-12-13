import { api } from '@/lib/atlas';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Recover from './page';

vi.mock('@/lib/atlas', () => ({ api: vi.fn() }));
afterEach(() => {
  history.replaceState(null, '', '/');
  vi.resetAllMocks();
});

it('requests a recovery email and confirms the request without revealing account existence', async () => {
  render(<Recover />);
  fireEvent.change(screen.getByLabelText('Account email'), {
    target: { value: 'keeper@example.test' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
  expect(await screen.findByRole('status')).toHaveTextContent('check your inbox');
  expect(api).toHaveBeenCalledWith('recovery/request', { email: 'keeper@example.test' });
});

it('submits the token from the email link and lets the learner retry after a service error', async () => {
  const token = 'a'.repeat(64);
  history.replaceState(null, '', '/recover#' + token);
  vi.mocked(api)
    .mockRejectedValueOnce(new Error('Please try again.'))
    .mockResolvedValueOnce({ ok: true });
  render(<Recover />);
  fireEvent.change(screen.getByLabelText(/New password/), {
    target: { value: 'new-password-example' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Please try again.');
  fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Your password has been updated');
  expect(api).toHaveBeenLastCalledWith('recovery/reset', {
    token,
    password: 'new-password-example',
  });
});
