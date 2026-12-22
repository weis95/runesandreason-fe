import type { Work } from '@/lib/puzzle';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { expect, it } from 'vitest';
import { Instruments } from './instruments';
import { BellTower, SignalDrums } from './last-watch';

function Play({ work }: { work: Work }) {
  const [draft, edit] = useState<number[]>([]);
  return <Instruments work={work} draft={draft} edit={edit} />;
}
const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

it('forces a full slide to a brake and allows an exit to be undone', () => {
  render(
    <Play
      work={{
        device: 'work',
        slots: 2,
        puzzle: { mode: 'ice', grid: ['S.*+', '...A', '....', '....'] },
        goals: ['A'],
      }}
    />,
  );
  tap('East');
  expect(screen.getByText(/A4 · ★ recovered/)).toBeVisible();
  tap('South');
  expect(screen.getByText(/Target reached/)).toBeVisible();
  tap('Step back');
  expect(screen.queryByText(/Target reached/)).toBeNull();
  expect(screen.getByRole('button', { name: 'South' })).toBeEnabled();
});

it('stops at the pour limit, then lets the player recover a wasted move', () => {
  const { container } = render(
    <Play
      work={{
        device: 'work',
        slots: 2,
        puzzle: { mode: 'pour', tanks: [9, 6, 2] },
        goals: ['1 · 6 · 2'],
      }}
    />,
  );
  const jugs = container.querySelectorAll('button[data-jug]');
  for (const i of [0, 1, 1, 0]) fireEvent.click(jugs[i]);
  expect(jugs[0]).toBeDisabled();
  tap('Step back');
  for (const i of [0, 2]) fireEvent.click(jugs[i]);
  expect(screen.getByText(/Target reached/)).toBeVisible();
});

it('turns the downstream signal drums together while leaving earlier settings in place', () => {
  function Lamp() {
    const [moves, edit] = useState<number[]>([]);
    return <SignalDrums moves={moves} edit={edit} />;
  }
  render(<Lamp />);
  tap('Turn Watch · Dock');
  tap('Turn Code · Flash');
  expect(screen.getByText(/Hill → Full → West → Hill · Echo loops/)).toBeVisible();
  tap('Turn Echo · Hill');
  expect(screen.getByText(/Hill → Full → West → Dock · Both watches lit/)).toBeVisible();
});

it('allows a fair flag test in either order and rejects two changes at once', () => {
  const { container } = render(
    <Play
      work={{
        device: 'work',
        slots: 6,
        puzzle: { mode: 'parallax' },
        goals: ['West · Bank · flag isolated'],
      }}
    />,
  );
  const toggle = (n: number) =>
    fireEvent.click(container.querySelector('[data-toggle="' + n + '"]')!);
  toggle(0);
  toggle(4);
  expect(screen.queryByText(/Target reached/)).toBeNull();
  toggle(5);
  expect(screen.getByText(/Target reached/)).toBeVisible();
  toggle(1);
  toggle(4);
  expect(screen.getByText(/Target reached/)).toBeVisible();
});
it('lets the surveyor move an existing tent and receive live coverage feedback', () => {
  render(
    <Play
      work={{
        device: 'work',
        slots: 4,
        puzzle: {
          mode: 'patrol',
          villages: [1, 4, 6, 9, 11, 14],
          names: ['Ice', 'Keepers', 'Pilots', 'Hunters', 'Traders', 'Watch'],
        },
        goals: ['6 of 6 groups heard'],
      }}
    />,
  );
  tap('D4 ground');
  tap('C3 ground');
  expect(screen.queryByText(/Target reached/)).toBeNull();
  tap('B2 ground');
  expect(screen.getByText(/Target reached/)).toBeVisible();
});

it('tracks as many accounts as the voyage actually has', () => {
  const { container } = render(
    <Play
      work={{
        device: 'work',
        slots: 4,
        puzzle: {
          mode: 'lineage',
          sources: ['Noon', 'Dawn', 'Dusk'],
          stories: ['4', '7', 'Copy', '2'],
          parents: [0, 1, 1, 2],
        },
        goals: ['4 of 4 voices traced'],
      }}
    />,
  );
  [0, 1, 1, 2].forEach((source, i) => {
    fireEvent.click(container.querySelectorAll('[data-source]')[source]);
    fireEvent.click(container.querySelectorAll('[data-leaf]')[i]);
  });
  expect(screen.getByText(/Target reached/)).toBeVisible();
});
it('previews trapped air and rewinds a crate before a different drop', () => {
  const { container } = render(
    <Play
      work={{
        device: 'work',
        slots: 4,
        puzzle: { mode: 'hold', blocks: ['11', '3', '12', '1'] },
        goals: ['1 2 3 1 2 · 0 gaps'],
      }}
    />,
  );
  const actions = container.querySelectorAll('[data-move]');
  expect(actions[4]).toBeDisabled();
  for (const n of [0, 2, 1]) fireEvent.click(actions[n]);
  expect(screen.getByText(/Gaps · 2/)).toBeVisible();
  tap('Step back');
  for (const n of [3, 1]) fireEvent.click(actions[n]);
  expect(screen.getByText(/Target reached/)).toBeVisible();
});
it('lights spare torches before the rush and pays for the warmup', () => {
  const { container } = render(
    <Play
      work={{
        device: 'work',
        slots: 4,
        puzzle: { mode: 'dispatchers', calls: [1, 2, 2, 1] },
        goals: ['Peak 0 · waiting 0 · coal 3'],
      }}
    />,
  );
  const columns = container.querySelectorAll('[data-tooth]');
  fireEvent.click(columns[1]);
  fireEvent.click(columns[2]);
  expect(screen.queryByText(/Target reached/)).toBeNull();
  fireEvent.click(columns[0]);
  expect(screen.getByText(/Target reached/)).toBeVisible();
});
it('lets the player protect a different pair of ledgers by moving a bank', () => {
  const { container } = render(
    <Play
      work={{
        device: 'work',
        slots: 4,
        puzzle: {
          mode: 'breakwater',
          ground: ['..~..', '.#.#.', '.#.#.', 'A#B#C', '.#.#.'].join(''),
        },
        goals: ['Dry · A + B', 'Dry · B + C'],
      }}
    />,
  );
  const squares = container.querySelectorAll('[data-square]');
  expect(squares[2]).toBeDisabled();
  fireEvent.click(squares[5]);
  fireEvent.click(squares[7]);
  expect(screen.getByText(/Mill reached/)).toBeVisible();
  fireEvent.click(squares[9]);
  expect(screen.getByText(/Ridge reached/)).toBeVisible();
});
it('sounds the actual echo, then lets the keeper take a wrong strike back', () => {
  function TestBell() {
    const [moves, edit] = useState<number[]>([]);
    return (
      <BellTower
        field={{ device: 'chimes', slots: 4, echo: 1, call: [3, 1, 2, 0] }}
        moves={moves}
        edit={edit}
      />
    );
  }
  render(<TestBell />);
  for (const n of [2, 3, 3, 2]) tap('Strike ' + n);
  expect(screen.getByText(/A note is off/)).toBeVisible();
  tap('Lift last strike');
  tap('Strike 1');
  expect(screen.getByText(/The landing answers/)).toBeVisible();
});

it('shows intermediate decisions without selecting the final rule', () => {
  const { container } = render(
    <Play
      work={{
        device: 'work',
        slots: 3,
        puzzle: { mode: 'logic', sensors: ['Landing', 'Name', 'Witness'] },
        goals: ['00000001', '00010011'],
      }}
    />,
  );
  const lines = () =>
    Array.from(container.querySelectorAll('.logic-table > div'), (r) => r.textContent);
  expect(screen.getByText(/either target.*eight columns/)).toBeVisible();
  tap('A + B AND');
  expect(lines()).toContain('A + B00000011');
  expect(lines()).toContain('Out--------');
  tap('B + C AND');
  expect(lines()).toContain('B + C00010001');
  expect(screen.queryByText(/reached/)).toBeNull();
  tap('Combine OR');
  expect(lines()).toContain('Out00010011');
  expect(screen.getByText(/Ridge reached/)).toBeVisible();
});

it('labels numbered lamps consistently in the target and the live reading', () => {
  const { container } = render(
    <Play
      work={{
        device: 'work',
        slots: 2,
        puzzle: { mode: 'circuit', links: ['02', '13'], start: '00000' },
        goals: ['10100'],
      }}
    />,
  );
  expect(screen.getByText('Target · Lamps on · 1, 3')).toBeVisible();
  fireEvent.click(container.querySelector('[data-breaker="0"]')!);
  expect(screen.getByText(/Reading · Lamps on · 1, 3 · Target reached/)).toBeVisible();
});
