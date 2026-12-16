import type { Encounter } from '@/lib/atlas';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { EncounterActions } from './quest-briefing';

it('keeps the threshold answers, clear action and submission visually and semantically distinct', () => {
  const frame = (selected: number[]): Encounter => ({
    title: 'Choose two',
    actions: [
      ...['Curses caught', 'Safe travelers stopped', 'Training examples'].map((label, i) => ({
        label,
        active: selected.includes(i),
        moves: [...selected, i],
      })),
      { label: 'Clear selection', moves: [], control: 'utility', disabled: !selected.length },
      { label: 'Submit answer', submit: true, moves: selected, disabled: selected.length !== 2 },
    ],
  });
  const act = vi.fn();
  const view = render(<EncounterActions frame={frame([])} onAction={act} />);
  const answers = within(screen.getByRole('group', { name: 'Encounter choices' }));
  const controls = within(screen.getByRole('group', { name: 'Encounter controls' }));
  expect(answers.getAllByRole('button')).toHaveLength(3);
  const order = answers.getAllByRole('button');
  expect(screen.queryByText(/checked immediately/)).not.toBeInTheDocument();
  const submit = controls.getByRole('button', { name: 'Submit answer' });
  expect(submit).toHaveClass('gold');
  expect(submit).toBeDisabled();
  fireEvent.click(answers.getByRole('button', { name: 'Curses caught' }));
  expect(act).toHaveBeenLastCalledWith(expect.objectContaining({ moves: [0] }));
  view.rerender(<EncounterActions frame={frame([0])} onAction={act} />);
  expect(submit).toBeDisabled();
  fireEvent.click(controls.getByRole('button', { name: 'Clear selection' }));
  expect(act).toHaveBeenLastCalledWith(expect.objectContaining({ control: 'utility', moves: [] }));
  view.rerender(<EncounterActions frame={frame([0, 1])} onAction={act} />);
  expect(answers.getAllByRole('button')).toEqual(order);
  expect(submit).toBeEnabled();
  fireEvent.click(submit);
  expect(act).toHaveBeenLastCalledWith(expect.objectContaining({ submit: true, moves: [0, 1] }));
});

it('treats a board commitment as a primary action and immediate verdicts as answer choices', () => {
  const act = vi.fn();
  const view = render(
    <EncounterActions
      frame={{
        title: 'Choose a mirror',
        actions: [
          { label: 'Inspect night four', active: true, moves: [1] },
          { label: 'Temper this checkpoint', moves: [1, 6], control: 'confirm' },
        ],
      }}
      onAction={act}
    />,
  );
  fireEvent.click(
    within(screen.getByRole('group', { name: 'Encounter controls' })).getByRole('button', {
      name: 'Temper this checkpoint',
    }),
  );
  expect(act).toHaveBeenCalledWith(expect.objectContaining({ control: 'confirm', moves: [1, 6] }));
  view.rerender(
    <EncounterActions
      frame={{
        title: 'Final judgment',
        actions: [
          { label: 'Used ledger', moves: [1, 6, 0], submit: true },
          { label: 'Sealed ledger', moves: [1, 6, 1], submit: true },
        ],
      }}
      onAction={act}
    />,
  );
  expect(screen.getByText(/checked immediately/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Sealed ledger' }));
  expect(act).toHaveBeenLastCalledWith(expect.objectContaining({ moves: [1, 6, 1], submit: true }));
  expect(screen.queryByRole('group', { name: 'Encounter controls' })).not.toBeInTheDocument();
  expect(
    within(screen.getByRole('group', { name: 'Encounter choices' })).getAllByRole('button'),
  ).toHaveLength(2);
});

it('separates the reset in the original two-measure encounter, including after a pick', () => {
  const viewOf = (selected: number[]): Encounter => ({
    title: 'Choose two measures',
    actions: [
      ...[
        'Recall on real curses',
        'False alarms on safe travelers',
        'Number of model parameters',
      ].map((label, i) => ({
        label,
        active: selected.includes(i),
        moves: selected.includes(i) ? selected.filter((n) => n !== i) : [...selected, i],
        disabled: selected.length === 2 && !selected.includes(i),
      })),
      { label: 'Reset selection', moves: [] },
      { label: 'Seal your answer', submit: true, moves: selected, disabled: selected.length !== 2 },
    ],
  });
  const act = vi.fn();
  const view = render(<EncounterActions frame={viewOf([])} onAction={act} />);
  const answers = within(screen.getByRole('group', { name: 'Encounter choices' }));
  const controls = within(screen.getByRole('group', { name: 'Encounter controls' }));
  expect(answers.getAllByRole('button')).toHaveLength(3);
  const reset = controls.getByRole('button', { name: 'Reset selection' });
  expect(reset).toHaveClass('encounter-utility');
  expect(controls.getByRole('button', { name: 'Seal your answer' })).toBeDisabled();

  view.rerender(<EncounterActions frame={viewOf([0])} onAction={act} />);
  fireEvent.click(answers.getByRole('button', { name: 'Recall on real curses', pressed: true }));
  expect(act).toHaveBeenLastCalledWith(
    expect.objectContaining({ label: 'Recall on real curses', moves: [] }),
  );
  fireEvent.click(reset);
  expect(act).toHaveBeenLastCalledWith({ label: 'Reset selection', moves: [] });

  view.rerender(<EncounterActions frame={viewOf([0, 1])} onAction={act} />);
  fireEvent.click(controls.getByRole('button', { name: 'Seal your answer' }));
  expect(act).toHaveBeenLastCalledWith(expect.objectContaining({ submit: true, moves: [0, 1] }));
});

it.each([
  {
    title: 'Night candles',
    choice: { label: 'Flood pilgrim', active: true, moves: [0] },
    tool: { label: 'Rewind the vigil', moves: [] },
    submit: { label: 'Record the three trials', submit: true, moves: [0], disabled: true },
  },
  {
    title: 'The scribe’s key ring',
    choice: { label: 'Read tide table', active: true, moves: [] },
    tool: { label: 'Test the four doors', moves: [0, 4] },
    submit: { label: 'Give the scribe these keys', submit: true, moves: [0], disabled: true },
  },
])('recognizes the controls in older $title responses', ({ title, choice, tool, submit }) => {
  const act = vi.fn();
  render(<EncounterActions frame={{ title, actions: [choice, submit, tool] }} onAction={act} />);
  const controls = within(screen.getByRole('group', { name: 'Encounter controls' }));
  fireEvent.click(controls.getByRole('button', { name: tool.label }));
  expect(act).toHaveBeenCalledWith(tool);
  expect(controls.getByRole('button', { name: submit.label })).toHaveClass('gold');
  expect(
    within(screen.getByRole('group', { name: 'Encounter choices' })).getAllByRole('button'),
  ).toHaveLength(1);
});

it('separates an older board commitment while keeping boss verdicts as choices', () => {
  const act = vi.fn();
  const commit = { label: 'Temper this checkpoint', moves: [1, 6] };
  const view = render(
    <EncounterActions
      frame={{
        title: 'Temper the mirror',
        phase: 0,
        actions: [{ label: 'Inspect night four', active: true, moves: [1] }, commit],
      }}
      onAction={act}
    />,
  );
  const controls = within(screen.getByRole('group', { name: 'Encounter controls' }));
  fireEvent.click(controls.getByRole('button', { name: commit.label }));
  expect(act).toHaveBeenCalledWith(commit);
  expect(controls.getByRole('button', { name: commit.label })).toHaveClass('gold');
  view.rerender(
    <EncounterActions
      frame={{
        title: 'Seal of witness',
        phase: 0,
        order: [0, 1, 2, 3, 4],
        actions: [
          { label: 'Blame the archivist', submit: false, moves: [0] },
          { label: 'Show the trace', submit: false, moves: [1] },
        ],
      }}
      onAction={act}
    />,
  );
  expect(screen.queryByRole('group', { name: 'Encounter controls' })).not.toBeInTheDocument();
});

it('shows furnace adjustments as utility buttons alongside a separate commitment', () => {
  render(
    <EncounterActions
      frame={{
        title: 'Raise the iron furnaces',
        phase: 0,
        actions: [
          { label: 'Light one furnace', moves: [2] },
          { label: 'Bank one furnace', moves: [1] },
          { label: 'Bind this fleet', moves: [1, 6] },
        ],
      }}
      onAction={vi.fn()}
    />,
  );
  const controls = within(screen.getByRole('group', { name: 'Encounter controls' }));
  expect(controls.getByRole('button', { name: 'Light one furnace' })).toHaveClass(
    'encounter-utility',
  );
  expect(controls.getByRole('button', { name: 'Bank one furnace' })).toHaveClass(
    'encounter-utility',
  );
  expect(controls.getByRole('button', { name: 'Bind this fleet' })).toHaveClass('gold');
  expect(screen.queryByRole('group', { name: 'Encounter choices' })).not.toBeInTheDocument();
});
