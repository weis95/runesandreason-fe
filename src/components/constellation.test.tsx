import { nodes } from '@/lib/atlas';
import { render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Constellation } from './constellation';
import { UnlockReveal } from './unlock-reveal';

const star = (id: number) => screen.getByRole('button', { name: nodes[id].title });

it('distinguishes mastered, next, available and locked stars', () => {
  render(<Constellation selected={6} done={[0, 1, 2]} next={6} select={vi.fn()} />);
  expect(star(0)).toHaveClass('complete');
  expect(star(0)).toHaveAccessibleDescription(/Mastered/);
  expect(star(6)).toHaveClass('next');
  expect(star(6)).toHaveAccessibleDescription('Next quest');
  expect(star(3)).toHaveClass('available');
  expect(star(3)).not.toHaveClass('next');
  expect(star(7)).toHaveClass('locked');
  expect(document.querySelectorAll('.just-opened, .just-earned, .drawing')).toHaveLength(0);
});
it('animates only the stars and paths changed by the earned quest', () => {
  render(<Constellation selected={6} done={[0, 1, 2]} next={6} earned={[2]} select={vi.fn()} />);
  expect(star(2)).toHaveClass('just-earned');
  expect(star(3)).toHaveClass('just-opened');
  expect(star(4)).toHaveClass('just-opened');
  expect(star(6)).not.toHaveClass('just-opened');
  expect(document.querySelectorAll('.links .drawing')).toHaveLength(2);
});
it('names new quests and marks a gateway that still needs membership', () => {
  render(<UnlockReveal id={0} done={[0]} />);
  const items = within(screen.getByRole('list')).getAllByRole('listitem');
  expect(items).toHaveLength(4);
  expect(items[3]).toHaveTextContent('The Iron SpireConstellation gateway · Lantern Guild');
});
it('explains what is still missing when a path stays closed', () => {
  render(<UnlockReveal id={6} done={[0, 6, 7]} member />);
  expect(screen.getByText('Another star lit')).toBeVisible();
  render(<UnlockReveal id={1} done={[0, 1]} member />);
  expect(screen.getByText('The Ossuary Index opens after The Blackwater Ferry.')).toBeVisible();
});
