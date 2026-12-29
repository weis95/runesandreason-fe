import type { FamiliarView } from '@/lib/familiars';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FamiliarLantern, FamiliarsPanel } from './familiars';
import { useFamiliars } from './use-familiars';

afterEach(() => {
  vi.unstubAllGlobals();
  document.title = 'Rune & Reason';
});

const base = (over: Partial<FamiliarView> = {}): FamiliarView => ({
  now: new Date().toISOString(),
  trust: 1,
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
    { slot: 1, name: 'Ash', awake: false, wakesAt: 3 },
    { slot: 2, name: 'Tallow', awake: false, wakesAt: 8 },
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
  fireEvent.click(screen.getByLabelText(/Overnight/));
  fireEvent.click(screen.getByRole('button', { name: 'Send Wick' }));
  expect(await screen.findByText(/Returns in/)).toBeVisible();
  expect(calls.at(-1)).toEqual({
    path: '/api/course/familiars/send',
    body: { slot: 0, errand: 'flood-summary', choice: 1, hours: 9, owner: 'owner-1' },
  });
  expect(screen.getByText('Asleep. Wakes at 3 trust.')).toBeVisible();
  expect(screen.getByRole('button', { name: /1 familiars out/ })).toBeVisible();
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
  expect(screen.getByRole('heading', { name: 'Flood reports' })).toHaveFocus();
  expect(document.title).not.toMatch(/^\(\d+\) /);
  expect(screen.getByText('The flood is a serious natural event.')).toBeVisible();
  expect(screen.getByText('The instruction that would have worked')).toBeVisible();
});
