import { nodes } from '@/lib/atlas';
import type { Mission } from '@/lib/incident';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CampaignPlay } from './campaign-play';
import { DailyOmen } from './daily-omen';
import { IncidentBoard } from './incident-board';

afterEach(() => localStorage.clear());
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

const board: Mission['board'] = {
  kind: 'sequence',
  title: 'Order',
  task: 'Put them in order.',
  hint: 'Start early.',
  effect: '',
  items: ['One', 'Two', 'Three', 'Four'],
  slots: 2,
};
const mission: Mission = { board, prefix: [], index: 0, total: 1 };

function play(done: number[], answer = vi.fn()) {
  render(
    <CampaignPlay
      id={16}
      done={done}
      lesson={{
        evidence: '',
        instruction: '',
        encounter: { title: 'Order', actions: [], mission },
      }}
      busy={false}
      play={vi.fn()}
      answer={answer}
      fall={vi.fn()}
      run={async (action) => action()}
    />,
  );
  return answer;
}
function submit() {
  click(/One/);
  click(/Two/);
  click(/Run the sequence/);
}

it('shuffles a replay and still submits the original indices', () => {
  const commit = vi.fn();
  render(<IncidentBoard scene={mission} busy={false} shuffled commit={commit} />);
  const labels = screen
    .getAllByRole('button', { name: /One|Two|Three|Four/ })
    .map((button) => button.textContent?.replace('+', ''));
  expect(labels).not.toEqual(['One', 'Two', 'Three', 'Four']);
  submit();
  expect(commit).toHaveBeenCalledWith([0, 1]);
});
it('counts correct steps in a row and resets the streak on a mistake', () => {
  const play = vi.fn();
  let missNow: ((reason: string) => void) | undefined;
  render(
    <CampaignPlay
      id={16}
      done={[0, 14]}
      lesson={{
        evidence: '',
        instruction: '',
        encounter: { title: 'Order', actions: [], mission },
      }}
      busy={false}
      play={play}
      answer={vi.fn(async (_: number[], miss: (reason: string) => void) => {
        missNow = miss;
      })}
      fall={vi.fn()}
      run={async (action) => action()}
    />,
  );
  submit();
  act(() => missNow!('Too early.'));
  expect(play).toHaveBeenLastCalledWith('miss');
  expect(screen.queryByLabelText(/steps in a row/)).toBeNull();
  expect(screen.getByText('Too early.')).toHaveAttribute('data-shake', 'true');
});
it('passes a confident stake to the answer and explains a confident miss', () => {
  const answer = vi.fn(async (_: number[], miss: (reason: string) => void) => miss('Too early.'));
  render(
    <CampaignPlay
      id={16}
      done={[0, 14, 16]}
      lesson={{
        evidence: '',
        instruction: '',
        encounter: { title: 'Order', actions: [], mission: { ...mission, total: 3, index: 2 } },
      }}
      busy={false}
      play={vi.fn()}
      answer={answer}
      fall={vi.fn()}
      run={async (action) => action()}
    />,
  );
  click('I’m sure of my next answer');
  submit();
  expect(answer).toHaveBeenCalledWith([0, 1], expect.any(Function), false, 3, true);
  expect(screen.getByText('You were sure, so this one is worth a careful read.')).toBeVisible();
  expect(screen.getByRole('button', { name: 'I’m sure of my next answer' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});
it('draws a due review as today’s omen', () => {
  render(
    <DailyOmen
      storageKey="omen-due"
      done={[0, 1, 2, 3]}
      due={[3]}
      visit={vi.fn()}
      onAnswer={vi.fn()}
    />,
  );
  expect(screen.getByText(/A fading star/)).toBeVisible();
  expect(screen.getByText(nodes[3].objective)).toBeVisible();
});
it('offers the vow only on a replay', () => {
  play([0, 14]);
  expect(screen.queryByRole('button', { name: 'Take the vow' })).toBeNull();
});
it('sets runes and help aside for the vow and reports the vow mark', () => {
  const answer = play([0, 2, 14, 16]);
  expect(screen.getByRole('button', { name: 'Hint · Foresight' })).toBeVisible();
  click('Take the vow');
  for (const name of ['Hint · Foresight', 'Flare', 'Scout’s note', 'Echo · Undo'])
    expect(screen.queryByRole('button', { name })).toBeNull();
  submit();
  expect(answer).toHaveBeenCalledWith([0, 1], expect.any(Function), false, 4, false);
});
it('breaks the vow on a mistake and lets the quest continue', () => {
  const answer = play(
    [0, 14, 16],
    vi.fn((_: number[], miss: (reason: string) => void) => miss('Too early.')),
  );
  click('Take the vow');
  submit();
  expect(screen.getByText('The vow is broken. Too early.')).toBeVisible();
  expect(screen.getByText('Silver run')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Take the vow' })).toBeNull();
  click(/Run the sequence/);
  expect(answer).toHaveBeenLastCalledWith([0, 1], expect.any(Function), false, 2, false);
});
it('answers one omen a day and remembers it after a reload', () => {
  const props = { storageKey: 'omen', done: [0, 1, 2], visit: vi.fn() };
  const first = render(<DailyOmen {...props} />);
  fireEvent.click(screen.getByRole('group', { name: 'Omen answers' }).querySelector('button')!);
  expect(screen.getByText(/(fade|tomorrow)\./)).toBeVisible();
  first.unmount();
  render(<DailyOmen {...props} />);
  expect(screen.getByText(/(fade|tomorrow)\./)).toBeVisible();
  click(/^Show /);
  expect(props.visit).toHaveBeenCalledOnce();
});
