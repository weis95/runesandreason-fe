import type { Encounter, Lesson } from '@/lib/atlas';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CampaignPlay } from './campaign-play';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

const frame: Encounter = {
  workshop: true,
  phase: 0,
  title: 'I · Corruption',
  hint: 'Check the grants.',
  attack: 'The Prior sends a writ.',
  lines: ['Open · None'],
  actions: [
    { label: 'Watch', active: false, moves: [0] },
    { label: 'Commit', control: 'confirm', disabled: true, moves: [6] },
  ],
};
const lesson: Lesson = { evidence: 'Gate', instruction: 'Bind the gate', encounter: frame };
function game(owner: string, done = [0, 1, 2, 6, 3, 4, 7]) {
  return (
    <CampaignPlay
      id={5}
      lesson={lesson}
      owner={owner}
      done={done}
      busy={false}
      play={vi.fn()}
      answer={vi.fn()}
      run={async (action) => {
        await action();
      }}
      fall={vi.fn()}
    />
  );
}
function button(name: string | RegExp) {
  return screen.getByRole('button', { name });
}

it('limits the belt to three earned runes, remembers edits and isolates owners', () => {
  const first = render(game('one'));
  fireEvent.click(screen.getByText('Runes · 3/3'));
  expect(button(/Binding/)).toBeDisabled();
  fireEvent.click(button(/Memory/));
  fireEvent.click(button(/Binding/));
  first.unmount();
  const second = render(game('one'));
  fireEvent.click(screen.getByText('Runes · 3/3'));
  expect(button(/Binding/)).toHaveAttribute('aria-pressed', 'true');
  expect(button(/Memory/)).toHaveAttribute('aria-pressed', 'false');
  second.unmount();
  render(game('two', [0]));
  fireEvent.click(screen.getByText('Runes · 1/3'));
  expect(button(/Binding/)).toBeDisabled();
  expect(button(/Memory/)).toBeDisabled();
});
it('offers help beside Foresight and can reopen a spent flare without another charge', () => {
  render(game('reader'));
  const flare = button('Flare');
  fireEvent.click(flare);
  expect(flare).toHaveAttribute('aria-expanded', 'true');
  expect(screen.queryByText(/Flare sent/)).toBeNull();
  fireEvent.click(button('Cancel'));
  expect(flare).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Call for help' })).toBeNull();
  fireEvent.click(flare);
  const help = button('Call for help');
  expect(help).toHaveClass('encounter-utility');
  expect(help).toHaveAccessibleDescription(/school tower/);
  fireEvent.click(help);
  expect(button('Hide help')).toHaveAttribute('aria-expanded', 'true');
  expect(button('Hide help')).toHaveFocus();
  expect(screen.getByText(/Flare sent/)).toHaveClass('rune-message');
  fireEvent.click(button('Hint · Foresight'));
  fireEvent.click(button('Hide help'));
  expect(screen.getByText('Check the grants.')).toBeVisible();
  expect(screen.queryByText(/Flare sent/)).toBeNull();
  fireEvent.click(button('Show help'));
  expect(screen.getByText(/Flare sent/)).toBeVisible();
});

it('shows clues, compares readings and undoes an edit without a new server call', async () => {
  const request = vi.fn(async () => Response.json({ ...frame, lines: ['Open · Watch'] }));
  vi.stubGlobal('fetch', request);
  render(game('reader'));
  fireEvent.click(button('Hint · Foresight'));
  expect(screen.getByText('Check the grants.')).toBeVisible();
  fireEvent.click(button('Watch'));
  expect(await screen.findByText('Open · Watch')).toBeVisible();
  expect(screen.getByText(/Memory · Open/)).toBeVisible();
  fireEvent.click(button('Echo · Undo'));
  expect(screen.getByText('Open · None')).toBeVisible();
  expect(request).toHaveBeenCalledOnce();
});
it('warns about a full draft, spends one shield and keeps the failed phase editable', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          ...frame,
          danger: true,
          actions: [frame.actions[0], { ...frame.actions[1], disabled: false }],
        }),
      )
      .mockImplementation(async () =>
        Response.json({ ...frame, failed: true, message: 'Wrong source.' }),
      ),
  );
  render(game('keeper', [0, 4, 6]));
  fireEvent.click(button('Watch'));
  expect(await screen.findByText(/senses a flaw/)).toBeVisible();
  fireEvent.click(button('Commit'));
  expect(await screen.findByText(/Binding broke/)).toBeVisible();
  expect(screen.getByLabelText('3 of 3 lives remaining')).toBeVisible();
  fireEvent.click(button('Commit'));
  expect(await screen.findByLabelText('2 of 3 lives remaining')).toBeVisible();
  expect(button('Watch')).toBeEnabled();
});

function incident(stage: number, total: number): Encounter {
  return {
    title: 'Stage ' + stage,
    actions: [],
    phase: stage,
    mission: {
      board: {
        kind: 'sequence',
        title: 'Order ' + stage,
        items: ['First', 'Second', 'Third'],
        slots: 2,
        task: 'Choose two.',
        hint: 'Read the labels for stage ' + stage + '.',
        effect: 'Order held.',
      },
      lead: 'Try the route for stage ' + stage + '.',
      index: stage,
      prefix: stage ? [0, 1, 6] : [],
      total,
      previous: stage ? 'Order held.' : undefined,
    },
  };
}
it('consults Doubt before submitting a paid plan and allows safe retries', async () => {
  const fetcher = vi.fn(async () =>
    Response.json({ ...incident(0, 1), message: 'Check the second step.' }),
  );
  vi.stubGlobal('fetch', fetcher);
  const answer = vi.fn(async (_: number[], miss: (reason: string) => void) =>
    miss('The boat is still at the dock.'),
  );
  const fall = vi.fn();
  render(
    <CampaignPlay
      id={16}
      lesson={{ ...lesson, encounter: incident(0, 1) }}
      done={[0, 4]}
      busy={false}
      play={vi.fn()}
      answer={answer}
      fall={fall}
      run={async (action) => action()}
    />,
  );
  fireEvent.click(button(/First/));
  fireEvent.click(button(/Third/));
  fireEvent.click(button('Doubt · Check'));
  expect(await screen.findByText(/Check the second step/)).toBeVisible();
  expect(fetcher).toHaveBeenCalledWith(
    '/api/course/quest/16/play',
    expect.objectContaining({ body: JSON.stringify({ moves: [], inspect: [0, 2] }) }),
  );
  expect(answer).not.toHaveBeenCalled();
  for (let i = 0; i < 4; i++) fireEvent.click(button(/Run the sequence/));
  expect(answer).toHaveBeenCalledTimes(4);
  expect(fall).not.toHaveBeenCalled();
});
it('rewinds a committed boss stage once and keeps the observed outcome', async () => {
  const step = vi.fn(async () => incident(1, 3));
  render(
    <CampaignPlay
      id={28}
      lesson={{ ...lesson, encounter: incident(0, 3) }}
      done={[0, 2]}
      busy={false}
      play={vi.fn()}
      answer={vi.fn()}
      fall={vi.fn()}
      previewStep={step}
      run={async (action) => action()}
    />,
  );
  function seal() {
    fireEvent.click(button(/First/));
    fireEvent.click(button(/Second/));
    fireEvent.click(button(/Run the sequence/));
  }
  fireEvent.click(button('Flare'));
  fireEvent.click(button('Call for help'));
  expect(screen.getByText(/Flare sent.*stage 0/)).toBeVisible();
  seal();
  expect(await screen.findByText(/Flare sent.*stage 1/)).toBeVisible();
  fireEvent.click(button('Hint · Foresight'));
  expect(screen.getByText('Read the labels for stage 1.')).toBeVisible();
  fireEvent.click(await screen.findByRole('button', { name: 'Echo · Rewind stage' }));
  expect(screen.getByText(/Flare sent.*stage 0/)).toBeVisible();
  expect(screen.queryByText(/stage 1\./)).toBeNull();
  expect(screen.getByText('Echo · Order held.')).toBeVisible();
  expect(step).toHaveBeenCalledWith([0, 1, 6]);
  seal();
  expect(await screen.findByText('Order 1')).toBeVisible();
  expect(screen.queryByText(/Rewind stage/)).toBeNull();
});

it('updates open hints when switching between two methods in the same stage', () => {
  const encounter = incident(0, 1);
  const scene = encounter.mission!;
  scene.alternative = {
    ...scene.board,
    title: 'Use the river',
    hint: 'Read the tide.',
    lead: 'Try the river path.',
  };
  render(
    <CampaignPlay
      id={28}
      lesson={{ ...lesson, encounter }}
      done={[0, 2]}
      busy={false}
      play={vi.fn()}
      answer={vi.fn()}
      fall={vi.fn()}
      run={async (action) => action()}
    />,
  );
  fireEvent.click(button('Hint · Foresight'));
  fireEvent.click(button('Flare'));
  fireEvent.click(button('Call for help'));
  fireEvent.click(button(/Use the river/));
  expect(screen.getByText('Read the tide.')).toBeVisible();
  expect(screen.getByText(/Flare sent.*river path/)).toBeVisible();
  expect(screen.queryByText(/stage 0\./)).toBeNull();
  fireEvent.click(button(/Order 0/));
  expect(screen.getByText(/Flare sent.*stage 0/)).toBeVisible();
  expect(screen.getByText('Read the labels for stage 0.')).toBeVisible();
});

it('reserves an extra defense against the Prior when four scouts made it ahead', async () => {
  const fail = vi.fn(async () => ({ ...frame, failed: true, message: 'Ash.' }));
  const view = (flares: number[]) => (
    <CampaignPlay
      id={5}
      done={[0, 1, 2, 3, 4, 6, 7]}
      flares={flares}
      lesson={lesson}
      busy={false}
      play={vi.fn()}
      answer={vi.fn()}
      fall={vi.fn()}
      run={async (action) => action()}
      previewStep={fail}
    />
  );
  const first = render(view([1, 2, 6]));
  fireEvent.click(button('Watch'));
  expect(await screen.findByText(/scouts held the line/)).toBeVisible();
  expect(screen.getByLabelText('3 of 3 lives remaining')).toBeVisible();
  first.unmount();
  render(view([0, 1, 2, 3]));
  fireEvent.click(button('Watch'));
  expect(await screen.findByLabelText('2 of 3 lives remaining')).toBeVisible();
});

function localTrial(id: number) {
  return render(
    <CampaignPlay
      id={id}
      done={id === 0 ? [] : [0]}
      lesson={{ evidence: '', instruction: '' }}
      busy={false}
      run={async (action) => {
        await action();
      }}
      play={vi.fn()}
      answer={vi.fn()}
      fall={vi.fn()}
    />,
  );
}
it('changes an open flare from sorting the cards to testing a rule and keeps the same flare', () => {
  localTrial(0);
  fireEvent.click(button('Need help?'));
  expect(button('Call for help')).toHaveAccessibleDescription(/gold mark/);
  fireEvent.click(button('Call for help'));
  expect(screen.getByText(/Start with the petition/)).toBeVisible();
  for (const name of [
    /The petition asks/,
    /The ledger reads/,
    /The bell answered/,
    /Seal the sequence/,
  ])
    fireEvent.click(button(name));
  expect(screen.queryByText(/Start with the petition/)).toBeNull();
  expect(screen.getByText(/Try the summer rule/)).toBeVisible();
  fireEvent.click(button('Hide help'));
  fireEvent.click(button('Show help'));
  expect(screen.getByText(/Try the summer rule/)).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Call for help' })).toBeNull();
});

it('gives low-tide help on the second wax tablet, including first use of a flare there', () => {
  localTrial(1);
  fireEvent.click(button('Hint · Foresight'));
  fireEvent.click(button('Scout’s note'));
  expect(screen.getByText(/what to do in a flood/)).toBeVisible();
  for (const name of [/Floodwater covers/, /Keep the ferry moored/, /Send the selected slips/])
    fireEvent.click(button(name));
  expect(screen.queryByText(/what to do in a flood/)).toBeNull();
  expect(screen.getByText(/steps are visible again/)).toBeVisible();
  expect(screen.getByText(/four-word rowing order/)).toBeVisible();
  fireEvent.click(button('Flare'));
  fireEvent.click(button('Call for help'));
  expect(screen.getByText(/Flare sent.*water has fallen/)).toBeVisible();
});

it('tracks the active tide, including a rewind and another crossing', () => {
  localTrial(2);
  fireEvent.click(button('Flare'));
  fireEvent.click(button('Call for help'));
  expect(screen.getByText(/Flare sent.*low-tide/)).toBeVisible();
  for (const name of ['Current tide only', 'Ring the bell', 'Next crossing'])
    fireEvent.click(button(name));
  expect(screen.getByText(/Flare sent.*One seat/)).toBeVisible();
  for (const name of ['East Watch only', 'Ring the bell', 'Rewind crossing'])
    fireEvent.click(button(name));
  expect(screen.getByText(/Flare sent.*One seat/)).toBeVisible();
  fireEvent.click(button('Ring the bell'));
  fireEvent.click(button('Next crossing'));
  expect(screen.getByText(/Flare sent.*rising-tide/)).toBeVisible();
});

it('updates help as the player returns to a different dispatch', () => {
  localTrial(6);
  fireEvent.click(button('Writ of the seventh bell'));
  fireEvent.click(button('Flare'));
  fireEvent.click(button('Call for help'));
  expect(screen.getByText(/Flare sent.*south mark/)).toBeVisible();
  fireEvent.click(button('Ferryman’s muster'));
  expect(screen.getByText(/Flare sent.*treasurer/)).toBeVisible();
  fireEvent.click(button('Blackwater tide notice'));
  expect(screen.getByText(/Flare sent.*water levels/)).toBeVisible();
});

function challengeFight(onExplain = vi.fn()) {
  render(
    <CampaignPlay
      id={5}
      owner="reader"
      done={[0, 1, 2]}
      lesson={{
        ...lesson,
        challenge: { quest: 1, question: 'Which slip?', choices: ['Water', 'Dawn', 'Sail'] },
      }}
      busy={false}
      play={vi.fn()}
      answer={vi.fn()}
      run={async (action) => {
        await action();
      }}
      previewStep={async () => ({ ...frame, failed: true, message: 'Try again.' })}
      fall={vi.fn()}
      onExplain={onExplain}
    />,
  );
}

it('uses a verified answer to block just the next strike in the boss fight', async () => {
  const verdict = {
    correct: true,
    right: 0,
    guard: true,
    principle: 'Use the right evidence.',
    ember: false,
  };
  const onExplain = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(verdict)),
  );
  challengeFight(onExplain);
  fireEvent.click(button('Water'));
  fireEvent.click(await screen.findByRole('button', { name: 'Enter the fight' }));
  expect(onExplain).toHaveBeenCalledWith(1, verdict);
  expect(JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body))).toMatchObject({
    choice: 0,
    owner: 'reader',
    boss: 5,
  });
  fireEvent.click(button('Watch'));
  expect(await screen.findByText(/Your answer blocked/)).toHaveTextContent(
    'still counts toward your mark',
  );
  expect(screen.getByText('Silver run')).toBeVisible();
  expect(screen.getByLabelText('3 of 3 lives remaining')).toBeVisible();
  fireEvent.click(button('Watch'));
  expect(await screen.findByLabelText('2 of 3 lives remaining')).toBeVisible();
});

it('keeps all lives but gives no shield when the opening question is skipped', async () => {
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  challengeFight();
  fireEvent.click(button('Fight without a shield bonus'));
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByLabelText('3 of 3 lives remaining')).toBeVisible();
  fireEvent.click(button('Watch'));
  expect(await screen.findByLabelText('2 of 3 lives remaining')).toBeVisible();
});

it('lets a missed challenge teach the principle without costing a life', async () => {
  const send = vi.fn(async () =>
    Response.json({
      correct: false,
      right: 0,
      principle: 'Read the water level.',
      guard: false,
      ember: false,
    }),
  );
  vi.stubGlobal('fetch', send);
  challengeFight();
  fireEvent.click(button('Dawn'));
  expect(await screen.findByText(/Read the water level/)).toBeVisible();
  expect(screen.queryByText(/shield earned/i)).toBeNull();
  fireEvent.click(button('Enter the fight'));
  expect(screen.getByLabelText('3 of 3 lives remaining')).toBeVisible();
  fireEvent.click(button('Watch'));
  expect(await screen.findByLabelText('2 of 3 lives remaining')).toBeVisible();
});
