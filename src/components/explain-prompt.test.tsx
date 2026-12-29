import { nodes } from '@/lib/atlas';
import { explanations } from '@/lib/explain';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ExplainPrompt } from './explain-prompt';

it('gives every free quest one right reason and two contrasted wrong ones', () => {
  for (const id of [0, 1, 2, 3, 4, 5, 6, 7]) {
    const e = explanations[id];
    expect(e, nodes[id].title).toBeDefined();
    expect(e.choices.filter((c) => !c.contrast)).toHaveLength(1);
    for (const c of e.choices) if (c.contrast) expect(c.contrast.length).toBeGreaterThan(20);
    expect(e.principle.length).toBeGreaterThan(20);
  }
});

it('names the principle for the right reason and contrasts a wrong one', () => {
  const onAnswer = vi.fn();
  const e = explanations[6];
  const { unmount } = render(<ExplainPrompt explain={e} onAnswer={onAnswer} />);
  const group = within(screen.getByRole('group', { name: 'Possible reasons' }));
  fireEvent.click(group.getByRole('button', { name: /proves who sent it/ }));
  expect(onAnswer).toHaveBeenLastCalledWith(true);
  expect(screen.getByText('Exactly.')).toBeVisible();
  expect(screen.getByText('Exactly.').closest('p')).toHaveFocus();
  expect(screen.getByText(/identity and checking permission/)).toBeVisible();
  for (const b of group.getAllByRole('button')) expect(b).toBeDisabled();
  unmount();
  render(<ExplainPrompt explain={e} onAnswer={onAnswer} />);
  fireEvent.click(screen.getByRole('button', { name: /always refused/ }));
  expect(onAnswer).toHaveBeenLastCalledWith(false);
  expect(screen.getByText('Not quite.')).toBeVisible();
  expect(screen.getByText(/treasurer could have given it/)).toBeVisible();
  expect(screen.getByRole('button', { name: /proves who sent it/ })).toHaveAttribute(
    'data-result',
    'right',
  );
});
