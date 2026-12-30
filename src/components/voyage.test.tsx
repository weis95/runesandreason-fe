import type { Incident } from '@/lib/incident';
import type { Decision, Voyage } from '@/lib/voyage';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { IncidentBoard } from './incident-board';
import { Observatory } from './observatory';
import { DecisionCard, Resolution, VoyagePanel } from './voyage';

const empty: Voyage = { boat: 'Lantern', decisions: [], links: [], choices: {}, records: {} };
const signal: Decision = {
  key: 'tide0',
  title: 'At the landing',
  threshold: 0,
  story: 'Choose a keeper.',
  options: [
    ['Mara', 'Listen to the shore.'],
    ['Orren', 'Trust the tower.'],
  ],
};
const board: Incident = {
  kind: 'mask',
  items: ['One', 'Two', 'Three'],
  slots: 2,
  title: 'Keep two',
  task: 'Save the first pair.',
  hint: 'Read left to right.',
  effect: 'The boat sails.',
};
function button(name: string | RegExp) {
  return screen.getByRole('button', { name });
}

it('opens one campaign for a member and restores the named boat after an order', async () => {
  const v = { ...empty, decisions: [signal] };
  // Answer by path so background requests (familiars, board) cannot take a queued response.
  const api = vi.fn(async (path: string) => {
    if (path.endsWith('/voyage'))
      return Response.json({
        ...v,
        owner: 'local',
        revision: 1,
        boat: 'Dawn',
        choices: { tide0: 0 },
      });
    if (path.endsWith('/me'))
      return Response.json({
        account: {
          id: 'local',
          name: 'Keeper',
          paid: true,
          completed: [0],
          completionDates: {},
          deathCounts: {},
          respawnAt: {},
          voyage: v,
        },
      });
    return Response.json({});
  });
  vi.stubGlobal('fetch', api);
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = true;
    },
  });
  try {
    render(<Observatory />);
    fireEvent.click(await screen.findByRole('button', { name: /At the landing/ }));
    const window = await screen.findByRole('dialog', { name: 'The eighth light' });
    fireEvent.change(within(window).getByLabelText('Boat name'), { target: { value: 'Dawn' } });
    fireEvent.click(button(/Mara/));
    fireEvent.click(button(/Launch Dawn/));
    expect(await screen.findByText(/Dawn · 0 \/ 96/)).toBeInTheDocument();
    expect(api).toHaveBeenLastCalledWith(
      '/api/course/voyage',
      expect.objectContaining({
        body: JSON.stringify({
          type: 'choose',
          key: 'tide0',
          value: 0,
          boat: 'Dawn',
          owner: 'local',
          revision: 0,
        }),
      }),
    );
  } finally {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    vi.unstubAllGlobals();
  }
});
it('uncovers the empty seat before reopening the case', () => {
  const send = vi.fn();
  render(
    <DecisionCard
      v={empty}
      busy={false}
      send={send}
      d={{ ...signal, key: 'tide48', threshold: 48 }}
    />,
  );
  expect(button(/Mara/)).toBeDisabled();
  fireEvent.click(button(/ferryman/));
  expect(screen.getByText(/Five sets/)).toBeInTheDocument();
  fireEvent.click(button(/Mara/));
  fireEvent.click(button(/Send the order/));
  expect(send).toHaveBeenCalledWith({ type: 'choose', key: 'tide48', value: 0 });
});
it('rehearses a plan before committing it and warns of a fresh tide', () => {
  const send = vi.fn();
  render(
    <DecisionCard
      v={{ ...empty, finale: rescue }}
      busy={false}
      send={send}
      d={{
        ...signal,
        key: 'guild28',
        boss: 28,
        forecasts: [{ beats: [1, 2, 2, 1, 1], budget: 10, watch: 'Watch the shoals.' }],
      }}
    />,
  );
  fireEvent.click(button(/Mara/));
  fireEvent.click(button(/Trace the names/));
  expect(screen.getByText(/9 beats left/)).toBeInTheDocument();
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByText(/fresh tide/)).toBeVisible();
  fireEvent.click(button(/Equip this plan/));
  expect(send).toHaveBeenCalledWith({ type: 'choose', key: 'guild28', value: 0 });
});
it('takes a playable shared case from either end of a bridge', () => {
  const send = vi.fn();
  render(
    <VoyagePanel
      page="links"
      v={{ ...empty, links: [{ a: 14, b: 31, key: 14031, board, cleared: false }] }}
      done={[31, 14]}
      send={send}
      busy={false}
    />,
  );
  fireEvent.click(button('One'));
  fireEvent.click(button('Two'));
  fireEvent.click(button(/Send the reading/));
  expect(send).toHaveBeenCalledWith(
    { type: 'bridge', key: 14031, moves: [0, 1] },
    expect.any(Function),
  );
});
const rescue = {
  budget: 10,
  used: 1,
  boats: 1,
  turns: ['mill'],
  lost: false,
  actions: [{ key: 'survey', label: 'Survey', cost: 2 }],
  log: ['Sent to mill'],
  watch: 'Check the shore',
  duplicate: 'Two names',
};
it('can inspect each call without spending a beat, give an order, or rewind', () => {
  const send = vi.fn();
  render(<VoyagePanel v={{ ...empty, finale: rescue }} done={[]} send={send} busy={false} />);
  fireEvent.click(button('Old Reed'));
  expect(screen.getByText(/last winter/)).toBeVisible();
  expect(send).not.toHaveBeenCalled();
  fireEvent.click(button(/Survey/));
  fireEvent.click(button(/Rewind last/));
  expect(send.mock.calls).toEqual([
    [{ type: 'rescue', key: 'survey' }],
    [{ type: 'rescue', key: 'rewind' }],
  ]);
});
it('renders six printable guild pages without inventing evidence on imported saves', () => {
  const { container } = render(
    <VoyagePanel
      page="book"
      v={{
        ...empty,
        records: {
          28: [{ title: 'Watch log', choice: 'Dawn', result: 'Rescued', lesson: 'Check arrivals' }],
        },
      }}
      done={[28, 43, 58, 73, 88, 103]}
      send={vi.fn()}
      busy={false}
    />,
  );
  expect(container.querySelectorAll('.guild-page[data-complete=true]')).toHaveLength(6);
  expect(screen.getAllByText(/Your star is safe/)).toHaveLength(5);
  expect(screen.getByText('Dawn')).toBeVisible();
  const chapter = screen.getByRole('combobox', { name: 'Constellation' });
  expect(chapter).toHaveDisplayValue('The Ember Forge');
  expect(container.querySelector('.guild-page[data-current="true"]')).toHaveTextContent('Dawn');
  fireEvent.change(chapter, { target: { value: '13' } });
  expect(container.querySelectorAll('.guild-page[data-current="true"]')).toHaveLength(1);
  expect(container.querySelector('.guild-page[data-current="true"]')).toHaveTextContent(
    'The Obsidian Watch',
  );
  expect(container.querySelectorAll('.guild-page[data-complete="true"]')).toHaveLength(6);
});
it('protects a bound word, keeps a comparison and allows a deliberate release', () => {
  const commit = vi.fn();
  render(
    <IncidentBoard
      scene={{ board, prefix: [], index: 0, total: 1 }}
      runes={[1, 2, 6]}
      busy={false}
      commit={commit}
    />,
  );
  fireEvent.click(button('One'));
  fireEvent.click(button(/Binding/));
  fireEvent.click(button('Two'));
  fireEvent.click(button(/Memory/));
  fireEvent.click(button('One'));
  expect(screen.getByText(/Release Binding/)).toBeVisible();
  fireEvent.click(button(/Release ·/));
  fireEvent.click(button('One'));
  fireEvent.click(button('Three'));
  expect(screen.getByText(/Pinned · One/)).toBeVisible();
  fireEvent.click(button(/Send the reading/));
  expect(commit).toHaveBeenCalledWith([1, 2]);
});

it('requires a new draw when the pool changes and commits the symbols actually drawn', () => {
  const commit = vi.fn();
  const urn: Incident = {
    ...board,
    kind: 'experiment',
    axes: ['Pool', 'Limit'],
    settings: [['Three', 'Five'], ['Four']],
    metrics: ['Candidates', 'Tokens'],
    limits: [3, 4],
    readings: [
      [3, 4],
      [5, 4],
    ],
    minimize: [false, true],
    demonstration: { kind: 'urn', symbols: ['A', 'B', 'C', 'D', 'E'] },
  };
  render(
    <IncidentBoard
      scene={{ board: urn, prefix: [], index: 0, total: 1 }}
      busy={false}
      commit={commit}
    />,
  );
  fireEvent.click(button('Three'));
  fireEvent.click(button('Four'));
  expect(button(/Run the trial/)).toBeDisabled();
  fireEvent.click(button('Draw 4 runes'));
  expect(button(/Run the trial/)).toBeEnabled();
  fireEvent.click(button('Five'));
  expect(button(/Run the trial/)).toBeDisabled();
  fireEvent.click(button('Draw 4 runes'));
  const symbols = document
    .querySelector('.sample-run')!
    .textContent!.split(' ')
    .map((x) => 'ABCDE'.indexOf(x));
  fireEvent.click(button(/Run the trial/));
  expect(commit).toHaveBeenCalledWith([1, 0, ...symbols]);
});
it('releases protected choices and pins permanently when runes leave the belt', () => {
  const commit = vi.fn();
  const game = (runes: number[]) => (
    <IncidentBoard
      scene={{ board, prefix: [], index: 0, total: 1 }}
      runes={runes}
      busy={false}
      commit={commit}
    />
  );
  const view = render(game([1, 6]));
  fireEvent.click(button('One'));
  fireEvent.click(button(/Binding/));
  fireEvent.click(button(/Memory/));
  view.rerender(game([]));
  fireEvent.click(button('One'));
  fireEvent.click(button('Two'));
  view.rerender(game([1, 6]));
  expect(screen.queryByText(/Pinned ·/)).toBeNull();
  expect(button(/Binding · Protect Two/)).toBeVisible();
  fireEvent.click(button('Three'));
  fireEvent.click(button(/Send the reading/));
  expect(commit).toHaveBeenCalledWith([1, 2]);
});
it('requires comparing the two readings of the witness statement', () => {
  const commit = vi.fn();
  const witness: Incident = {
    ...board,
    kind: 'evidence',
    items: ['Dock', 'Boat'],
    notes: ['A', 'B'],
    slots: 2,
    demonstration: { kind: 'speaker', captains: ['Mara', 'Iris'], line: 'She steered.' },
  };
  render(
    <IncidentBoard
      scene={{ board: witness, prefix: [], index: 0, total: 1 }}
      busy={false}
      commit={commit}
    />,
  );
  fireEvent.click(button(/Pin to case/));
  fireEvent.click(button(/Boat/));
  fireEvent.click(button(/Pin to case/));
  expect(button(/Present evidence/)).toBeDisabled();
  fireEvent.click(button(/Iris boarded/));
  fireEvent.click(button(/Present evidence/));
  expect(commit).toHaveBeenCalledWith([0, 1, 1]);
});

it('records each signal once and lets a crew reread a call for free', () => {
  const send = vi.fn();
  const river = {
    calls: [
      { name: 'Mill', message: 'Look for a seal.' },
      { name: 'Hill', message: 'A fox.' },
      { name: 'Lake', message: 'A bird.' },
    ],
    heard: false,
    resolved: false,
    dilemma: false,
    keeper: 'Senn',
    status: ['Left', 'Right'],
    story: [],
    tow: false,
    school: false,
    pilot: false,
  };
  const finale = {
    ...rescue,
    river,
    turns: ['listenMill'],
    actions: [{ key: 'listenHill', label: 'Listen to the hill', cost: 0 }],
  };
  render(<VoyagePanel v={{ ...empty, finale }} done={[]} send={send} busy={false} />);
  expect(screen.getByText(/Calls heard · 1 of 3/)).toBeVisible();
  fireEvent.click(button(/Mill/));
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByText('Look for a seal.')).toBeVisible();
  fireEvent.click(button('Hill'));
  expect(send).toHaveBeenCalledWith({ type: 'rescue', key: 'listenHill' });
});
it('keeps new jobs off the board until the first beat and locks a worker already in flight', () => {
  const commit = vi.fn();
  const jobs: Incident = {
    ...board,
    kind: 'dispatch',
    workers: 1,
    jobs: [
      ['Pilot', 1, 1],
      ['Courier', 1, 2],
    ],
    interruption: { job: 1, at: 1, text: 'A messenger appears.' },
  };
  render(
    <IncidentBoard
      scene={{ board: jobs, total: 1, index: 0, prefix: [] }}
      busy={false}
      commit={commit}
    />,
  );
  expect(screen.queryByRole('button', { name: /Courier/ })).toBeNull();
  fireEvent.click(button(/Pilot/));
  fireEvent.click(button('Step'));
  expect(button(/Pilot/)).toBeDisabled();
  expect(screen.getByText('A messenger appears.')).toBeVisible();
  fireEvent.click(button(/Courier/));
  fireEvent.click(button('Step'));
  fireEvent.click(button(/Confirm arrivals/));
  expect(commit).toHaveBeenCalledWith([0, 1]);
});
it('lets the instrument determine the outcome and clears the previous draft on switching', () => {
  const commit = vi.fn();
  const b: Incident = {
    ...board,
    forecast: ['Which way?', 'Up', 'Down', 'Check the page.'],
    prospects: ['The boat sails.', 'The pupils hear a bell.'],
  };
  const alternative: Incident = {
    ...board,
    title: 'Ring the bell',
    items: ['First', 'Second', 'Third'],
    slots: 3,
  };
  render(
    <IncidentBoard
      scene={{ board: b, total: 1, index: 0, prefix: [], alternative }}
      busy={false}
      commit={commit}
    />,
  );
  expect(screen.queryByRole('button', { name: 'One' })).toBeNull();
  fireEvent.click(button('Up'));
  expect(screen.getByText(/You chose.*Check the page/)).toHaveFocus();
  fireEvent.click(button('One'));
  fireEvent.click(button('Two'));
  fireEvent.click(button(/Send the reading/));
  expect(commit).toHaveBeenCalledWith([0, 1]);
  fireEvent.click(button(/Ring the bell/));
  expect(screen.getByText('The pupils hear a bell.')).toBeVisible();
  expect(button(/Send the reading/)).toBeDisabled();
  for (const name of ['First', 'Second', 'Third']) fireEvent.click(button(name));
  fireEvent.click(button(/Send the reading/));
  expect(commit).toHaveBeenLastCalledWith([0, 1, 2]);
});
it('charts ports, undoes a detour and submits the actual new route', () => {
  const commit = vi.fn();
  const b: Incident = {
    ...board,
    kind: 'field',
    field: {
      device: 'wake',
      slots: 2,
      alarm: [1, 'Fog!'],
      sites: [
        ['Port', 'Ready'],
        ['Bell', 'Warning'],
        ['Dock', 'Home'],
      ],
    },
  };
  render(
    <IncidentBoard
      scene={{ board: b, total: 1, index: 0, prefix: [] }}
      busy={false}
      commit={commit}
    />,
  );
  fireEvent.click(button('Port'));
  expect(screen.getByText('Fog!')).toBeVisible();
  fireEvent.click(button('Bell'));
  fireEvent.click(button(/Bell/));
  fireEvent.click(button('Dock'));
  fireEvent.click(button(/Commit the plan/));
  expect(commit).toHaveBeenCalledWith([0, 2]);
});
it('tests a circuit with a shared endpoint and lets the player rewire one side', () => {
  const commit = vi.fn();
  const b: Incident = {
    ...board,
    kind: 'field',
    field: {
      device: 'loom',
      from: ['Morning', 'Evening'],
      to: ['Lake', 'Hill'],
      pulse: ['One', 'Two'],
    },
  };
  render(
    <IncidentBoard
      scene={{ board: b, total: 1, index: 0, prefix: [] }}
      busy={false}
      commit={commit}
    />,
  );
  fireEvent.click(button('Lake'));
  fireEvent.click(button('Lake'));
  fireEvent.click(button('Send a test pulse'));
  expect(screen.getByText('Evening → One')).toBeVisible();
  fireEvent.click(button(/Morning/));
  fireEvent.click(button('Hill'));
  fireEvent.click(button(/Commit the plan/));
  expect(commit).toHaveBeenCalledWith([1, 0]);
});

it('requires two visible landing records before the final count and sends both pins', () => {
  const send = vi.fn();
  const receipts: [string, string][] = [
    ['Clerk', 'Sent'],
    ['Pilot', 'First arrival'],
    ['Teacher', 'Second arrival'],
  ];
  const river = {
    receipts,
    calls: [],
    heard: true,
    resolved: true,
    dilemma: false,
    keeper: 'Senn',
    status: ['Left', 'Right'],
    story: [],
    tow: false,
    school: true,
    pilot: false,
  };
  const finale = {
    ...rescue,
    river,
    turns: ['mill', 'grey'],
    actions: [{ key: 'count', label: 'Verify landings', cost: 2 }],
  };
  render(<VoyagePanel v={{ ...empty, finale }} done={[]} send={send} busy={false} />);
  expect(screen.getByText(/one witness for each boat/)).toBeVisible();
  expect(button(/Verify landings/)).toBeDisabled();
  for (const n of ['Pilot', 'Teacher']) {
    fireEvent.click(button(n));
    fireEvent.click(button('Witness this return'));
  }
  fireEvent.click(button(/Verify landings/));
  expect(send).toHaveBeenCalledWith({ type: 'rescue', key: 'count', proof: [1, 2] });
});

it('finds an earlier memory and the actual relay clue in a keepsake', () => {
  const entry = { title: 'Trial', choice: 'Route', result: 'Done', lesson: 'Read the watch' };
  const v = {
    ...empty,
    records: {
      28: [
        {
          ...entry,
          keepsake: {
            guild: 0,
            object: 'A cracked horn',
            night: true,
            speaker: 'Senn',
            lines: ['The children speak into the glass.', 'Mara kept the book open.'],
          },
        },
      ],
    },
  };
  render(<Resolution id={28} v={v} busy={false} send={vi.fn()} visit={vi.fn()} />);
  fireEvent.click(button(/Inspect · A cracked horn/));
  expect(screen.getByText(/children speak into the glass/)).toBeVisible();
  expect(screen.getByText(/Mara kept the book open/)).toBeVisible();
});
it('makes the player set a bearing and cast the line before the crew can resume', () => {
  const send = vi.fn();
  const finale: Voyage['finale'] = {
    ...rescue,
    river: {
      calls: [],
      heard: true,
      resolved: true,
      dilemma: false,
      keeper: 'Senn',
      status: [],
      story: [],
      tow: false,
      school: true,
      pilot: false,
      work: {
        key: 'divert',
        title: 'An empty boat',
        task: 'Find the witness',
        field: { device: 'tow', slots: 3, bank: 'east' },
      },
    },
    turns: ['adrift'],
    actions: [{ key: 'divert', label: 'Catch the drifting skiff', cost: 0 }],
  };
  render(<VoyagePanel v={{ ...empty, finale }} done={[]} send={send} busy={false} />);
  expect(button('Catch the drifting skiff')).toBeDisabled();
  fireEvent.click(button(/School · Senn/));
  fireEvent.click(button(/Judge · court/));
  fireEvent.change(screen.getByRole('slider', { name: 'Rope aim' }), { target: { value: 3 } });
  expect(screen.getByText(/Rope over bow/)).toBeVisible();
  fireEvent.click(button('Catch the drifting skiff'));
  expect(send).toHaveBeenCalledWith({ type: 'rescue', key: 'divert', proof: [0, 2, 3] });
});

it('allows a loaded strip to swap places and be lifted from the press', () => {
  const commit = vi.fn();
  const b: Incident = {
    ...board,
    kind: 'field',
    field: {
      device: 'lens',
      press: true,
      slots: 2,
      sites: [
        ['A', 'West'],
        ['B', 'East'],
        ['C', 'South'],
      ],
    },
  };
  render(
    <IncidentBoard
      scene={{ board: b, total: 1, index: 0, prefix: [] }}
      busy={false}
      commit={commit}
    />,
  );
  for (const text of [/West/, /East/, /West/, /East/, /West/]) fireEvent.click(button(text));
  fireEvent.click(button('Lift strip'));
  expect(button('Commit the plan')).toBeDisabled();
  fireEvent.click(button(/South/));
  fireEvent.click(button('Commit the plan'));
  expect(commit).toHaveBeenCalledWith([1, 2]);
});
it('shows a flooded reservoir and lets the player redirect the flow', () => {
  const commit = vi.fn();
  const b: Incident = {
    ...board,
    kind: 'field',
    field: {
      device: 'loom',
      capacities: [1, 1],
      from: ['First', 'Second'],
      to: ['Mill', 'Class'],
      pulse: ['On', 'Off'],
    },
  };
  render(
    <IncidentBoard
      scene={{ board: b, total: 1, index: 0, prefix: [] }}
      busy={false}
      commit={commit}
    />,
  );
  fireEvent.click(button('Turn forward · First'));
  fireEvent.click(button('Turn forward · Second'));
  expect(screen.getByText(/Mill is overflowing/)).toBeVisible();
  expect(button('Commit the plan')).toBeDisabled();
  fireEvent.click(button('Turn back · First'));
  fireEvent.click(button('Commit the plan'));
  expect(commit).toHaveBeenCalledWith([1, 0]);
});

it('explains an incomplete plan without spending a flare or revealing a solution', () => {
  const examine = vi.fn(),
    commit = vi.fn();
  render(
    <IncidentBoard
      scene={{ board, index: 0, total: 1, prefix: [] }}
      busy={false}
      examine={examine}
      commit={commit}
      runes={[4]}
    />,
  );
  fireEvent.click(screen.getByText('How to play'));
  expect(screen.getByText(/in any order/)).toBeVisible();
  fireEvent.click(button('Three'));
  expect(screen.getByText('Selections still needed · 1')).toBeVisible();
  expect(button(/Send the reading/)).toBeDisabled();
  fireEvent.click(button('One'));
  expect(screen.queryByText(/Selections still needed/)).toBeNull();
  expect(button(/Send the reading/)).toBeEnabled();
  expect(examine).not.toHaveBeenCalled();
  expect(commit).not.toHaveBeenCalled();
});

it('guides a changing rescue without choosing a bank or a passenger for the player', () => {
  const river = {
    calls: [],
    heard: true,
    resolved: false,
    dilemma: false,
    keeper: 'Senn',
    status: ['Left', 'Right'],
    story: [],
    tow: false,
    school: false,
    pilot: false,
  };
  const scene = (state: Partial<typeof river>, lost = false) => (
    <VoyagePanel
      v={{ ...empty, finale: { ...rescue, river: { ...river, ...state }, lost, actions: [] } }}
      done={[]}
      send={vi.fn()}
      busy={false}
    />
  );
  const view = render(scene({}));
  expect(screen.getByText(/Two messages claim call 72/)).toBeVisible();
  expect(screen.queryByText(/Calls heard/)).toBeNull();
  view.rerender(scene({ resolved: true, dilemma: true, tow: true }));
  expect(screen.getByText(/spend supplies to tow/)).toBeVisible();
  view.rerender(scene({ resolved: true, dilemma: true, tow: false }));
  expect(screen.getByText(/before sending the second boat/)).toBeVisible();
  view.rerender(scene({}, true));
  expect(screen.getByText(/Rewind the last order/)).toBeVisible();
  expect(screen.queryByText(/Two messages claim/)).toBeNull();
});

it('explains each stage and the AI lesson without making the player open the move history', () => {
  const v = {
    ...empty,
    records: {
      28: [
        {
          title: 'Choose a mirror',
          choice: 'Early',
          result: 'Saved coal',
          lesson: 'You stayed under budget.',
          technical: 'Keep test cases separate.',
        },
        {
          title: 'Test the mirror',
          choice: 'Two new voices',
          result: 'Done',
          lesson: 'Neither voice was used for practice.',
        },
      ],
    },
  };
  render(<Resolution id={28} v={v} busy={false} send={vi.fn()} visit={vi.fn()} />);
  expect(screen.getByText(/You stayed under budget/)).toBeVisible();
  expect(screen.getByText(/Neither voice was used/)).toBeVisible();
  expect(screen.getByText('Keep test cases separate.')).toBeVisible();
  fireEvent.click(screen.getByText(/Review your answer/));
  expect(screen.getByText('Two new voices')).toBeVisible();
});
