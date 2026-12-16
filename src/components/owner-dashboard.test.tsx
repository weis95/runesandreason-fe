import { startAuthentication } from '@simplewebauthn/browser';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AdminConsole } from './admin-console';
import type { Overview } from './owner-dashboard';

vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const when = '2026-01-03T11:40:00.000Z';
const member = {
  reference: '61ffebda-2607',
  paid: 1,
  isCustomer: 1,
  created_at: when,
  amountCents: 2900,
  recordedAt: when,
  timeSource: 'invoice' as const,
  completedQuests: 11,
  lastQuest: 0,
  lastCompletion: when,
  loginCount: 2,
  lastLogin: when,
};
const data: Overview = {
  generatedAt: when,
  days: 30,
  retentionDays: { analytics: 90, loginHistory: 90, bugReports: 180 },
  users: {
    learners: [member],
    matchCount: 1,
    page: 1,
    pageSize: 20,
    total: 1,
    joined: 1,
    questTotal: 104,
    paidQuests: 11,
    finished: 0,
    logins: 2,
    recentLogins: [],
  },
  visitors: {
    unique: 4,
    views: 6,
    topPages: [],
    daily: [],
    campaigns: [
      { campaign: 'launch', source: 'x', content: 'bell', visits: 4, starts: 2, completions: 1 },
    ],
    plan: [
      { campaign: 'launch', source: 'x', post: 'bell', content: 'bell' },
      { campaign: 'launch', source: 'x', post: 'intro', content: null },
      { campaign: 'second', source: 'email', post: 'letter', content: 'main' },
    ],
  },
  billing: {
    customers: 1,
    verified: 1,
    awaitingAccess: 0,
    newPayments: 1,
    grossCents: 2900,
    recentGrossCents: 2900,
    pendingPayments: 0,
    failedCheckoutsRecorded: 0,
    daily: [{ day: '2026-01-03', payments: 1, grossCents: 2900 }],
  },
  bugReports: [],
};
async function unlock() {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ id: 'challenge', options: {} }))
    .mockResolvedValueOnce(
      Response.json({ expiresAt: new Date(Date.now() + 900000).toISOString() }),
    )
    .mockResolvedValueOnce(Response.json(data));
  vi.stubGlobal('fetch', fetcher);
  render(<AdminConsole />);
  fireEvent.click(await screen.findByRole('button', { name: /Unlock with passkey/ }));
  await screen.findByRole('heading', { name: 'Owner overview' });
  expect(startAuthentication).toHaveBeenCalledOnce();
  return fetcher;
}

it('opens on payments and progress and clears the view when locked', async () => {
  const fetcher = await unlock();
  expect(screen.queryByText('Explore quests')).toBeNull();
  const payments = within(screen.getByRole('table', { name: 'Latest payments' }));
  expect(payments.getByText('Paid · invoice')).toBeInTheDocument();
  expect(payments.getByText('The Bell That Lied')).toBeInTheDocument();
  expect(payments.getByRole('progressbar')).toHaveAttribute('value', '11');
  expect(payments.getByText('€29')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Customers' }));
  fetcher.mockResolvedValueOnce(
    Response.json({ learners: [], matchCount: 0, pageSize: 20, page: 1 }),
  );
  fireEvent.change(screen.getByLabelText('Membership'), { target: { value: 'free' } });
  expect(await screen.findByText('No accounts match this view.')).toBeInTheDocument();
  expect(fetcher).toHaveBeenLastCalledWith(
    expect.stringContaining('admin/learners?membership=free'),
    expect.anything(),
  );
  fetcher.mockResolvedValueOnce(Response.json({ ok: true }));
  fireEvent.click(screen.getByText('Lock console'));
  expect(await screen.findByRole('button', { name: /Unlock with passkey/ })).toBeInTheDocument();
  expect(screen.queryByText('Customer progress')).toBeNull();
});

it('keeps the marketing export aggregate and shows unvisited links separately from untagged posts', async () => {
  const fetcher = await unlock();
  fireEvent.click(screen.getByRole('button', { name: 'Campaigns' }));
  expect(screen.getByText('25% of visits led to a first quest completion.')).toBeInTheDocument();
  const file = screen.getByRole('link', { name: /Download all campaign counts/ });
  expect(JSON.parse(decodeURIComponent(file.getAttribute('href')!.split(',')[1]))).toEqual(
    data.visitors.campaigns,
  );
  fireEvent.click(screen.getByText('Show individual posts'));
  expect(screen.getByText('No direct tracking link')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Campaign'), { target: { value: 'second' } });
  expect(screen.queryByText('bell')).toBeNull();
  expect(screen.getByText('letter')).toBeInTheDocument();
  expect(screen.getByText('No tracked visits in this period.')).toBeInTheDocument();
  fetcher.mockResolvedValueOnce(
    Response.json({ ...data, days: 7, generatedAt: '2026-01-03T11:41:00.000Z' }),
  );
  fireEvent.change(screen.getByLabelText('Reporting period'), { target: { value: '7' } });
  expect(await screen.findByText(/Opted-in visits over 7 days/)).toBeInTheDocument();
  expect(fetcher).toHaveBeenLastCalledWith('/api/course/admin/overview?days=7', expect.anything());
});
