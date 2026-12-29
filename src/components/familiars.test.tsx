import type { FamiliarView } from '@/lib/familiars';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FamiliarLantern, FamiliarsPanel } from './familiars';
import { useFamiliars } from './use-familiars';

afterEach(() => {
  vi.unstubAllGlobals();
  document.title = 'Rune & Reason';
});

const base = (over: Partial<FamiliarView> = {}): FamiliarView => ({
  now: new Date().toISOString(),
  trust: 0,
  total: 6,
  log: [],
  slots: [
    {
      slot: 0,
      name: 'Wick',
      awake: true,
      wakesAt: 0,
      offer: {
        id: 'flood-summary',
        title: 'Flood reports for the ferry master',
        brief: 'Six watchmen sent reports.',
        options: ['Do not be long.', 'Summarize for the ferry master.', 'Tell me about the flood.'],
        durations: [0.25, 3, 9],
        retry: false,
      },
    },
    { slot: 1, name: 'Ash', awake: false, wakesAt: 1 },
    { slot: 2, name: 'Tallow', awake: false, wakesAt: 3 },
  ],
  ...over,
});

function Harness({
  onReturn = vi.fn(),
  owner = 'owner-1',
}: {
  onReturn?: (t: string) => void;
  owner?: string;
}) {
  const familiars = useFamiliars(owner, onReturn);
  return (
    <>
      <FamiliarLantern familiars={familiars} onOpen={vi.fn()} />
      <FamiliarsPanel familiars={familiars} play={vi.fn()} />
    </>
  );
}

it('sends the chosen instruction and duration with the player id', async () => {
  const calls: { path: string; body?: unknown }[] = [];
  const running = new Date(Date.now() + 3 * 3600000).toISOString();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ path: String(path), body });
      if (String(path).endsWith('familiars/send'))
        return Response.json(
          base({
            slots: [
              {
                slot: 0,
                name: 'Wick',
                awake: true,
                wakesAt: 0,
                running: {
                  title: 'Flood reports for the ferry master',
                  instruction: 'Summarize',
                  hours: 3,
                  startedAt: new Date().toISOString(),
                  endsAt: running,
                  ready: false,
                },
              },
              ...base().slots.slice(1),
            ],
          }),
        );
      return Response.json(base());
    }),
  );
  render(<Harness />);
  fireEvent.click(await screen.findByLabelText('Summarize for the ferry master.'));
  expect(screen.queryByText(/leaderboard/i)).toBeNull();
  fireEvent.click(screen.getByLabelText(/Overnight/));
  fireEvent.click(screen.getByRole('button', { name: 'Send Wick' }));
  expect(await screen.findByText(/Returns in/)).toBeVisible();
  expect(calls.at(-1)).toEqual({
    path: '/api/course/familiars/send',
    body: { slot: 0, errand: 'flood-summary', choice: 1, hours: 9, owner: 'owner-1' },
  });
  expect(screen.getByText('Asleep. Wakes at 1 trust.')).toBeVisible();
  expect(screen.getByRole('button', { name: /1 familiar out/ })).toBeVisible();
});

it('announces a return once, marks the tab title and shows the report', async () => {
  // Real timers with a short errand: the page should wake once, right when it is due.
  const onReturn = vi.fn();
  const ends = new Date(Date.now() + 1500).toISOString();
  const view = base({
    slots: [
      {
        slot: 0,
        name: 'Wick',
        awake: true,
        wakesAt: 0,
        running: {
          title: 'Flood reports',
          instruction: 'Tell me about the flood.',
          hours: 0.25,
          startedAt: new Date().toISOString(),
          endsAt: ends,
          ready: false,
        },
      },
      ...base().slots.slice(1),
    ],
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) =>
      String(path).endsWith('collect')
        ? Response.json({
            report: {
              title: 'Flood reports',
              success: false,
              instruction: 'Tell me about the flood.',
              result: 'The flood is a serious natural event.',
              why: 'The instruction never said who reads the answer.',
              flaw: 'No clear goal',
              sound: 'Summarize for the ferry master.',
              rewards: { ember: false, points: 0, trust: false },
            },
            view: base(),
          })
        : Response.json(view),
    ),
  );
  render(<Harness onReturn={onReturn} />);
  await screen.findByText(/Returns in/);
  expect(onReturn).not.toHaveBeenCalled();
  await vi.waitFor(() => expect(onReturn).toHaveBeenCalledOnce(), { timeout: 4000 });
  expect(onReturn).toHaveBeenCalledWith('Wick is back: Flood reports');
  expect(document.title).toMatch(/^\(1\) /);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
  });
  expect(onReturn).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: 'Read Wick’s report' }));
  expect(await screen.findByText('No clear goal.')).toBeVisible();
  // Focus lands on the report, and collecting clears the count from the tab title.
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Flood reports' })).toHaveFocus());
  expect(document.title).not.toMatch(/^\(\d+\) /);
  expect(screen.getByText('The flood is a serious natural event.')).toBeVisible();
  expect(screen.getByText('The instruction that would have worked')).toBeVisible();
});

it('hides the former player’s errands immediately when changing accounts', async () => {
  let finish!: (r: Response) => void;
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(base()))
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            finish = resolve;
          }),
      ),
  );
  const ui = render(<Harness />);
  expect(await screen.findByText('Wick')).toBeVisible();
  ui.rerender(<Harness owner="owner-2" />);
  expect(screen.queryByText('Wick')).toBeNull();
  await act(async () => finish(Response.json(base({ slots: [] }))));
  expect(screen.queryByText('Wick')).toBeNull();
});

it('keeps an instruction selected if the send fails and allows a retry', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(base()))
      .mockRejectedValueOnce(new Error('Offline')),
  );
  render(<Harness />);
  const choice = await screen.findByLabelText('Summarize for the ferry master.');
  fireEvent.click(choice);
  const send = screen.getByRole('button', { name: 'Send Wick' });
  fireEvent.click(send);
  expect(await screen.findByRole('alert')).toBeVisible();
  expect(choice).toBeChecked();
  expect(send).toBeEnabled();
});

it('shows past reports and explains why an awake familiar has no more work', async () => {
  const view = base({
    trust: 5,
    log: [
      {
        title: 'A warning',
        success: true,
        at: '2026-12-29T03:00:00Z',
        result: 'The water is rising.',
      },
    ],
  });
  view.slots.forEach((s) => {
    s.awake = true;
  });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json(view)));
  render(<Harness />);
  expect(await screen.findAllByText(/All remaining errands/)).toHaveLength(2);
  fireEvent.click(screen.getByText('Recent reports'));
  expect(screen.getByText('The water is rising.')).toBeVisible();
});

it('acknowledges the final errand without promising more tasks', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json(base({ trust: 6 }))));
  render(<Harness />);
  expect(await screen.findByText(/Every errand is complete/)).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Send Wick' })).toBeNull();
});
