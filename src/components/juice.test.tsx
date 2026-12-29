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
  expect(screen.getByText(/come back tomorrow/)).toBeVisible();
});
it('reports an omen answer once', () => {
  const onAnswer = vi.fn();
  render(<DailyOmen storageKey="omen" done={[0, 1, 2]} visit={vi.fn()} onAnswer={onAnswer} />);
  fireEvent.click(screen.getByRole('group', { name: 'Omen answers' }).querySelector('button')!);
  expect(onAnswer).toHaveBeenCalledOnce();
});
