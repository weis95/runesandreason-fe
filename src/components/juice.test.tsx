import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DailyOmen } from './daily-omen';
import { RenownBanner } from './renown-banner';

afterEach(() => localStorage.clear());

it('celebrates a rank-up and shows the road to the next rank', () => {
  render(<RenownBanner before={7} after={8} watch={3} grew />);
  expect(screen.getByText('New rank')).toBeVisible();
  expect(screen.getByText('Chartwright')).toBeVisible();
  expect(screen.getByText('16 stars to Wayfinder')).toBeVisible();
  expect(screen.getByText(/3-day watch · kept alive/)).toBeVisible();
});
it('shows a plain rank and invites a first watch without a promotion', () => {
  render(<RenownBanner before={4} after={5} watch={1} grew />);
  expect(screen.queryByText('New rank')).toBeNull();
  expect(screen.getByText('3 stars to Chartwright')).toBeVisible();
  expect(screen.getByText(/keeps it lit tomorrow/)).toBeVisible();
  fireEvent.click(screen.getByText('Ember bank full · 2 of 2'));
  expect(screen.getByText(/Two banked embers/)).toBeVisible();
});
it('reports an omen answer once', () => {
  const onAnswer = vi.fn();
  render(<DailyOmen storageKey="omen" done={[0, 1, 2]} visit={vi.fn()} onAnswer={onAnswer} />);
  fireEvent.click(screen.getByRole('group', { name: 'Omen answers' }).querySelector('button')!);
  expect(onAnswer).toHaveBeenCalledOnce();
});

it('marks a fading star for screen readers', async () => {
  const { Constellation } = await import('./constellation');
  render(<Constellation selected={0} done={[0, 1]} fading={[1]} select={vi.fn()} />);
  const star = screen.getByRole('button', { name: 'The Wax Circle' });
  expect(star).toHaveClass('fading');
  expect(star).toHaveAccessibleDescription(/Fading/);
});
it('shows banked embers and an ember note in the renown banner', () => {
  render(
    <RenownBanner
      before={3}
      after={4}
      watch={6}
      grew
      embers={1}
      note="A banked ember kept your watch through a missed day."
    />,
  );
  expect(screen.getByLabelText('1 of 2 embers banked')).toBeVisible();
  expect(screen.getByText(/banked ember kept your watch/)).toBeVisible();
});

it('lists chosen names, switches period and lets a player join the board', async () => {
  const { Leaderboard } = await import('./leaderboard');
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      calls.push(String(path) + (init?.body ? ' ' + String(init.body) : ''));
      if (String(path).includes('board/name')) return Response.json({ name: 'Nova' });
      return Response.json({
        period: String(path).includes('week') ? 'week' : 'all',
        top: [
          { place: 1, name: 'Starling', points: 9, you: false },
          { place: 2, name: 'Wren', points: 4, you: false },
        ],
        you: { name: null, points: 2, place: null },
      });
    }),
  );
  render(<Leaderboard signedIn refresh={0} />);
  expect(await screen.findByText('Starling')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'This week' }));
  await screen.findByText('Wren');
  expect(calls.some((c) => c.includes('board?period=week'))).toBe(true);
  fireEvent.change(screen.getByLabelText('Choose a public name to join'), {
    target: { value: 'Nova' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Join the board' }));
  await vi.waitFor(() =>
    expect(calls.some((c) => c.includes('board/name {"name":"Nova"}'))).toBe(true),
  );
  vi.unstubAllGlobals();
});

it('shows the boss aiming at the principle the player explained wrongly and offers a review', async () => {
  const { BossWatch } = await import('./boss-watch');
  const onReview = vi.fn();
  render(
    <BossWatch
      selected={0}
      done={[0, 1, 2]}
      flares={[]}
      marks={{}}
      weak={[1, 40]}
      onReview={onReview}
    />,
  );
  expect(screen.getByText(/has noticed a gap/)).toBeVisible();
  expect(screen.getByText(/context windows in The Wax Circle/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Review The Wax Circle' }));
  expect(onReview).toHaveBeenCalledWith(1);
});
it('says nothing about weak spots outside this constellation', async () => {
  const { BossWatch } = await import('./boss-watch');
  render(<BossWatch selected={0} done={[0]} flares={[]} marks={{}} weak={[40]} />);
  expect(screen.queryByText(/has noticed a gap/)).toBeNull();
});
