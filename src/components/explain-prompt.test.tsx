import type { ExplainPrompt as Prompt } from '@/lib/explain';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ExplainPrompt } from './explain-prompt';

afterEach(() => vi.unstubAllGlobals());

const prompt: Prompt = {
  quest: 6,
  question: 'The crew clerk’s seal was genuine. Why did you still refuse the treasury order?',
  choices: [
    'Orders about money are always refused.',
    'A real seal proves who sent it, not that they may give that order.',
    'The seal was old, so it had expired.',
  ],
};

function server(verdict: object) {
  const calls: { path: string; body: unknown }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      calls.push({ path: String(path), body: JSON.parse(String(init?.body ?? '{}')) });
      return Response.json(verdict);
    }),
  );
  return calls;
}

it('sends the chosen position to the server and shows its verdict and reward', async () => {
  const calls = server({
    correct: true,
    right: 1,
    principle: 'Checking identity and checking permission are two separate steps.',
    ember: true,
  });
  const onVerdict = vi.fn();
  render(<ExplainPrompt prompt={prompt} owner="owner-1" onVerdict={onVerdict} />);
  const group = within(screen.getByRole('group', { name: 'Possible reasons' }));
  fireEvent.click(group.getByRole('button', { name: /proves who sent it/ }));
  expect(await screen.findByText('Exactly.')).toBeVisible();
  expect(calls[0]).toEqual({
    path: '/api/course/explain/6',
    body: { choice: 1, day: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), owner: 'owner-1' },
  });
  expect(screen.getByText(/rekindled an ember/)).toBeVisible();
  await waitFor(() => expect(screen.getByText('Exactly.').closest('p')).toHaveFocus());
  expect(onVerdict).toHaveBeenCalledWith(expect.objectContaining({ correct: true }));
  for (const b of group.getAllByRole('button')) expect(b).toBeDisabled();
});

it('marks the right reason and shows the contrast for a wrong one', async () => {
  server({
    correct: false,
    right: 1,
    contrast: 'The treasurer could have given it. The question was who held that permission.',
    principle: 'Checking identity and checking permission are two separate steps.',
    ember: false,
  });
  render(<ExplainPrompt prompt={prompt} onVerdict={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: /always refused/ }));
  expect(await screen.findByText('Not quite.')).toBeVisible();
  expect(screen.getByText(/treasurer could have given it/)).toBeVisible();
  expect(screen.getByRole('button', { name: /proves who sent it/ })).toHaveAttribute(
    'data-result',
    'right',
  );
  expect(screen.getByRole('button', { name: /always refused/ })).toHaveAttribute(
    'data-result',
    'wrong',
  );
  expect(screen.queryByText(/rekindled/)).toBeNull();
});

it('offers a retry after a failed save without awarding a local reward', async () => {
  const send = vi
    .fn()
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(
      Response.json({ correct: true, right: 1, principle: 'Check permission.', ember: false }),
    );
  vi.stubGlobal('fetch', send);
  const onVerdict = vi.fn();
  render(<ExplainPrompt prompt={prompt} owner="reader" onVerdict={onVerdict} />);
  const choice = screen.getByRole('button', { name: /proves who sent it/ });
  fireEvent.click(choice);
  expect(await screen.findByRole('alert')).toHaveTextContent(/try again/);
  expect(choice).toBeEnabled();
  expect(onVerdict).not.toHaveBeenCalled();
  fireEvent.click(choice);
  expect(await screen.findByText('Exactly.')).toBeVisible();
  expect(onVerdict).toHaveBeenCalledOnce();
});
