import type { NightWatch } from '@/lib/night-watch';
import type { Rescue } from '@/lib/voyage';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { NightDuty } from './night-watch';
const rescue: Rescue = {
  used: 6,
  budget: 12,
  boats: 0,
  turns: [],
  lost: false,
  actions: [],
  watch: '',
  duplicate: '',
  log: [],
};
const hearth: NightWatch = {
  kind: 'hearth',
  title: 'Fire',
  cause: 'Cold',
  supply: 5,
  cost: 5,
  weather: [4, 1, 2, 3],
  openings: [
    [1, 4],
    [1, 4],
    [1, 4],
    [2, 4],
  ],
};
const click = (s: string) => fireEvent.click(screen.getByRole('button', { name: s }));
it('simulates all four watches, resets a bad plan and sends the chosen allocations', () => {
  const send = vi.fn();
  render(<NightDuty plan={hearth} r={rescue} send={send} busy={false} />);
  const save = screen.getByRole('button', { name: /Set the fire/ });
  expect(save).toBeDisabled();
  click('Add log · Midnight');
  click('Clear plan');
  for (const name of ['Dusk', 'Dusk', 'First bell', 'Midnight', 'Before dawn'])
    click('Add log · ' + name);
  expect(save).toBeEnabled();
  fireEvent.click(save);
  expect(send).toHaveBeenCalledWith({ type: 'rescue', key: 'night', proof: [2, 1, 1, 1] });
});
it('propagates a change to the first knot through the rest of the line', () => {
  const plan: NightWatch = {
    ...hearth,
    kind: 'rigging',
    weather: [1, 1, 1, -1],
    supply: 7,
    openings: [
      [1, 1],
      [2, 3],
      [2, 2],
      [1, 1],
    ],
  };
  const send = vi.fn();
  render(<NightDuty plan={plan} r={rescue} send={send} busy={false} />);
  click('Pull left · Knot 1');
  click('Pull left · Knot 3');
  const save = screen.getByRole('button', { name: /Fasten the line/ });
  expect(save).toBeDisabled();
  click('Pull left · Knot 1');
  expect(save).toBeEnabled();
  fireEvent.click(save);
  expect(send).toHaveBeenCalledWith({ type: 'rescue', key: 'night', proof: [0, 2, 1, 2] });
});
