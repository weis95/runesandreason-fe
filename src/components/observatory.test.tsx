import { nextObjective, nodes } from '@/lib/atlas';
import { dayKey } from '@/lib/omen';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Observatory } from './observatory';
import { useObservatoryAudio } from './use-observatory-audio';

vi.mock('./use-observatory-audio', { spy: true });

async function click(name: string | RegExp) {
  fireEvent.click(await screen.findByRole('button', { name }));
}
function expectDialog(name: string) {
  return screen.findByRole('dialog', { name });
}
async function finishWax() {
  await click('Floodwater covers the landing steps.');
  await click('Keep the ferry moored during a flood.');
  await click('Send the selected slips');
  await click('The water has fallen.');
  await click('Row at low tide.');
  await click('Send the selected slips');
  await click('Continue to The Blackwater Ferry');
}
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  // jsdom does not implement the native modal lifecycle.
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = true;
      },
    },
    close: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = false;
      },
    },
  });
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(() => Promise.resolve(Response.json({ account: null }))),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it('discards past counting identifiers and keeps guest saves', async () => {
  const keys = [
    'rune-reason.visitor.v1',
    'rune-reason.analytics-consent.v1',
    'rune-reason.campaign-consent.v1',
  ];
  for (const key of keys) localStorage.setItem(key, 'old');
  sessionStorage.setItem('rune-reason.campaign.v1', 'old');
  localStorage.setItem('laerred.atlas.v1.quest.0', '1');
  render(<Observatory />);
  expect(await screen.findByText('1 / 8')).toBeVisible();
  for (const key of keys) expect(localStorage.getItem(key)).toBeNull();
  expect(sessionStorage.getItem('rune-reason.campaign.v1')).toBeNull();
  expect(localStorage.getItem('laerred.atlas.v1.quest.0')).toBe('1');
});
it('submits a guest bug report from the footer and confirms receipt', async () => {
  vi.mocked(fetch).mockImplementation(async (path) =>
    Response.json(
      path === '/api/course/feedback/riddle'
        ? { id: 'riddle-id', question: 'How many ravens remain?' }
        : { account: null },
    ),
  );
  render(<Observatory />);
  fireEvent.click(
    within(document.querySelector('footer')!).getByRole('button', { name: 'Report a bug' }),
  );
  const form = within(await expectDialog('Report a bug'));
  const message = 'The ferry rune overlaps the next quest.';
  fireEvent.change(form.getByLabelText('What happened?'), { target: { value: message } });
  fireEvent.change(await form.findByLabelText('How many ravens remain?'), {
    target: { value: '4' },
  });
  fireEvent.click(form.getByRole('button', { name: 'Send report' }));
  expect(await form.findByText(/Report received/)).toBeVisible();
  expect(fetch).toHaveBeenCalledWith(
    '/api/course/feedback',
    expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, riddle: 'riddle-id', answer: 4 }),
    }),
  );
});
it('keeps the assigned seal and hides bug reporting across reloads for thirty minutes after a wrong answer', async () => {
  const served = vi.fn(async (path) => {
    if (path === '/api/course/feedback/riddle')
      return Response.json({
        id: 'riddle-id',
        question: 'How many ravens remain?',
        expires: Date.now() + 600000,
      });
    if (path === '/api/course/feedback')
      return Response.json({ code: 'RIDDLE_WRONG', message: 'Wrong count.' }, { status: 400 });
    return Response.json({ account: null });
  });
  vi.stubGlobal('fetch', served);
  const first = render(<Observatory />);
  await click('Report a bug');
  await screen.findByLabelText('How many ravens remain?');
  expect(screen.queryByRole('button', { name: 'New riddle' })).toBeNull();
  await click('Close');
  await click('Report a bug');
  expect(served.mock.calls.filter(([path]) => path === '/api/course/feedback/riddle')).toHaveLength(
    1,
  );
  fireEvent.change(screen.getByLabelText('What happened?'), {
    target: { value: 'The ferry rune is missing.' },
  });
  fireEvent.change(screen.getByLabelText('How many ravens remain?'), { target: { value: '99' } });
  await click('Send report');
  await act(async () => {});
  expect(screen.queryByRole('dialog', { name: 'Report a bug' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Report a bug' })).toBeNull();
  first.unmount();
  vi.useFakeTimers();
  render(<Observatory />);
  expect(screen.queryByRole('button', { name: 'Report a bug' })).toBeNull();
  await act(async () => {
    vi.advanceTimersByTime(30 * 60000);
  });
  expect(screen.getByRole('button', { name: 'Report a bug' })).toBeVisible();
});
describe('next quest navigation', () => {
  it('keeps old death records without restoring a lock', async () => {
    localStorage.setItem(
      'laerred.atlas.v1.death.1d875754-0b3a-4183-8306-d5d046a7e2e1',
      JSON.stringify({ quest: 0, at: new Date().toISOString() }),
    );
    render(<Observatory />);
    await click('Begin quest');
    expect(screen.queryByRole('timer')).toBeNull();
    expect(screen.getByRole('button', { name: 'Close' })).toBeEnabled();
  });
  it('keeps drafts for two misses and restores all lives on immediate retry', async () => {
    render(<Observatory />);
    await click('Begin quest');
    await click(/The bell answered/);
    await click(/The petition asks/);
    await click(/The ledger reads/);
    await click('Seal the sequence');
    expect(screen.getByText('The trace broke.', { exact: false })).toBeVisible();
    expect(screen.getByLabelText('2 of 3 lives remaining')).toBeVisible();
    await click('Seal the sequence');
    await click('Seal the sequence');
    expect(screen.getByText('The bell fell silent')).toBeVisible();
    expect(
      Object.keys(localStorage).filter((key) => key.startsWith('laerred.atlas.v1.death.')),
    ).toHaveLength(1);
    await click('Try again');
    expect(screen.getByLabelText('3 of 3 lives remaining')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Seal the sequence' })).toBeDisabled();
  });
  it('inspects world-map quests and returns journal selections to the local constellation', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }));
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });
    render(<Observatory />);
    await click('World map');
    expect(screen.getByRole('region', { name: 'Constellation world map' })).toBeVisible();
    await click('The Inference Atlas');
    await click('The Hollow Prior');
    expect(screen.getByRole('heading', { name: 'The Hollow Prior' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Quest locked' })).toBeDisabled();
    await click('Quest journal');
    const journal = await expectDialog('Quest journal');
    fireEvent.click(within(journal).getByRole('button', { name: /^The Bell That Lied/ }));
    expect(
      screen.queryByRole('region', { name: 'Constellation world map' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'The Bell That Lied' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  it.each([true, false])('shows the account membership state when paid is %s', async (paid) => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({
        account: {
          name: 'Traveler',
          paid,
          completed: paid ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 3, 4, 5, 6],
          seal: null,
        },
      }),
    );
    render(<Observatory />);
    const profile = await screen.findByRole('button', { name: 'Traveler' });
    expect(profile.firstElementChild?.matches(paid ? 'img.guild-emblem' : '.traveler-mark')).toBe(
      true,
    );
    fireEvent.click(profile);
    const dialog = within(await expectDialog('Traveler'));
    const progress = dialog.getByRole('progressbar', { name: 'Quests mastered' });
    expect(progress).toHaveAttribute('value', paid ? '9' : '7');
    expect(progress).toHaveAttribute('max', String(nodes.length));
    const cleared = dialog.getByRole('progressbar', { name: 'Constellations cleared' });
    expect(cleared).toHaveAttribute('value', paid ? '1' : '0');
    expect(cleared).toHaveAttribute('max', '7');
    expect(dialog.queryByText('View billing')).toBeNull();
    if (paid) {
      expect(dialog.getByRole('heading', { name: 'Lantern Guild member' })).toBeVisible();
      expect(dialog.queryByRole('button', { name: 'Join Lantern Guild' })).toBeNull();
    } else {
      fireEvent.click(dialog.getByRole('button', { name: 'Join Lantern Guild' }));
      expect(await expectDialog('Join Lantern Guild')).toBeVisible();
    }
  });
  it('prompts a signed-in nonmember on selecting an outer quest from map search', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({ account: { name: 'Traveler', paid: false, completed: [], seal: null } }),
    );
    render(<Observatory />);
    await screen.findByRole('button', { name: 'Traveler' });
    await click('World map');
    const search = screen.getByRole('searchbox');
    fireEvent.change(search, { target: { value: nodes[59].title } });
    fireEvent.click(screen.getByText(nodes[59].title, { selector: '.sky-search strong' }));
    expect(await expectDialog('Join Lantern Guild')).toBeVisible();
    expect(fetch).not.toHaveBeenCalledWith('/api/course/quest/59', expect.anything());
  });
  it('routes a locked constellation through registration to billing', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }));
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });
    vi.mocked(fetch)
      .mockResolvedValueOnce(Response.json({ account: null }))
      .mockResolvedValueOnce(
        Response.json({ account: { name: 'Traveler', paid: false, completed: [], seal: null } }),
      );
    render(<Observatory />);
    await click('World map');
    await click('The Iron Spire');
    await expectDialog('Save your progress');
    fireEvent.change(screen.getByLabelText('Certificate name'), { target: { value: 'Traveler' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@example.test' } });
    fireEvent.change(screen.getByLabelText(/Password/), { target: { value: 'example-password' } });
    await click('Create account');
    expect(await expectDialog('Join Lantern Guild')).toBeVisible();
    const offer = screen.getByRole('dialog');
    expect(offer).toHaveTextContent('Pay €29 once for 96 more quests');
    expect(offer).toHaveTextContent('six boss fights');
    expect(offer).toHaveTextContent('final rescue with three endings');
    expect(offer).toHaveTextContent('Gateways you already cleared count');
    expect(screen.getByRole('button', { name: 'Join Lantern Guild · €29' })).toBeEnabled();
  });
  it('groups the paid journal by constellation and opens the selected quest on its own map', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({
        account: {
          name: 'Traveler',
          paid: true,
          completed: [0, 1, 2, 3, 4, 5, 6, 7, 8],
          seal: null,
        },
      }),
    );
    render(<Observatory />);
    await screen.findByRole('button', { name: 'Traveler' });
    await click('Quest journal');
    const history = within(await expectDialog('Quest journal')).getByRole('region', {
      name: 'Quest history',
    });
    expect(history.querySelectorAll('details')).toHaveLength(7);
    const forge = within(history).getByText('The Ember Forge');
    expect(forge.closest('summary')).toHaveTextContent('1 / 16');
    expect(forge.closest('details')).not.toHaveAttribute('open');
    fireEvent.click(forge);
    fireEvent.click(
      within(history).getByRole('button', { name: new RegExp('^' + nodes[8].title) }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: nodes[8].title })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  it('shows saved completion dates and labels older journal entries honestly', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({
        account: {
          name: 'Traveler',
          paid: false,
          completed: [0, 1],
          completionDates: { 0: '2026-12-09T12:00:00.000Z', 1: null },
          deathCounts: { 0: 2, 1: 3 },
          seal: null,
        },
      }),
    );
    render(<Observatory />);
    await screen.findByRole('button', { name: 'Traveler' });
    await click('Quest journal');
    const journal = await expectDialog('Quest journal');
    expect(within(journal).getByText('Total deaths: 5')).toBeVisible();
    expect(within(journal).getByText('9 Dec 2026')).toHaveAttribute(
      'dateTime',
      '2026-12-09T12:00:00.000Z',
    );
    expect(within(journal).getByText('Date unavailable')).toBeVisible();
    expect(within(journal).getByRole('button', { name: /^The Bell That Lied/ })).toHaveTextContent(
      'Deaths: 2',
    );
  });
  it('shows the traveler rune and account menu chevron for a guest', async () => {
    render(<Observatory />);
    const profile = await screen.findByRole('button', { name: 'Guest' });
    expect(profile.querySelector('.traveler-mark svg')).toBeInTheDocument();
    expect(profile.querySelector('.profile-chevron')).not.toBeNull();
  });
  it('plays the outer halls continuously through the account invitation and into the inner archive', async () => {
    render(<Observatory />);
    await click('Begin quest');
    await click('The petition asks, “May we cross?”');
    await click('The ledger reads, “In winter, cross at any tide.”');
    await click('The bell answered, “Row.”');
    await click('Seal the sequence');
    await click('Summer · moor in flood');
    await click('Test the bell');
    await click('Test the bell');
    await click('Continue to The Wax Circle');
    expect(await expectDialog('The Wax Circle')).toBeVisible();
    expect(screen.queryByText('Privacy choices')).toBeNull();
    expect(vi.mocked(fetch).mock.calls.some(([path]) => String(path).includes('/analytics/'))).toBe(
      false,
    );
    await finishWax();
    await expectDialog('The Blackwater Ferry');
    await click('Current tide only');
    await click('Ring the bell');
    await click('Next crossing');
    await click('East Watch only');
    await click('Ring the bell');
    await click('Next crossing');
    await click('Current tide only');
    await click('East Watch only');
    await click('Ring the bell');
    await click('Land the pilgrims');
    await click('Continue to The Counterfeit Sigil');
    expect(await expectDialog('Keep your progress')).toBeVisible();
    await click('Keep playing');
    for (const [turns, choice] of [
      [3, 'Accept the report'],
      [1, 'Isolate the forgery'],
      [2, 'Reject the unauthorized order'],
    ] as const) {
      for (let i = 0; i < turns; i++) await click(/Turn seal/);
      await click('Check signer’s duties');
      await click(new RegExp(choice));
    }
    await click('Seal the dispatches');
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({
        evidence: 'Two tablets',
        instruction: 'Choose the decrees',
        encounter: { title: 'The stand', actions: [] },
      }),
    );
    fireEvent.click(
      within(await expectDialog('The Counterfeit Sigil')).getByRole('button', {
        name: 'Continue to The Ossuary Index',
      }),
    );
    expect(await expectDialog('The Ossuary Index')).toBeVisible();
    expect(screen.getByText('4 / 8')).toBeVisible();
  });
  it('resumes at the next unfinished quest after registration merges existing progress', async () => {
    localStorage.setItem('laerred.atlas.v1', '[1,-1,-1,-1]');
    localStorage.setItem('laerred.atlas.v1.quest.0.completedAt', '2026-12-09T12:00:00.000Z');
    localStorage.setItem(
      'laerred.atlas.v1.death.1d875754-0b3a-4183-8306-d5d046a7e2e1',
      JSON.stringify({ quest: 0, at: '2026-12-09T11:00:00.000Z' }),
    );
    // Answer by path: guest wins also fetch a "why did that work?" prompt in the background.
    vi.mocked(fetch).mockImplementation(async (url) =>
      String(url).endsWith('/auth/register')
        ? Response.json({
            account: { name: 'Traveler', paid: false, completed: [0, 1, 2], seal: null },
          })
        : Response.json(String(url).includes('/explain/') ? {} : { account: null }),
    );
    render(<Observatory />);
    await click('Begin quest');
    await finishWax();
    await expectDialog('The Blackwater Ferry');
    await click('Current tide only');
    await click('Ring the bell');
    await click('Next crossing');
    await click('East Watch only');
    await click('Ring the bell');
    await click('Next crossing');
    await click('Current tide only');
    await click('East Watch only');
    await click('Ring the bell');
    await click('Land the pilgrims');
    await click('Continue to The Counterfeit Sigil');
    await click('Create account');
    fireEvent.change(screen.getByLabelText('Certificate name'), { target: { value: 'Traveler' } });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'traveler@example.test' },
    });
    fireEvent.change(screen.getByLabelText(/Password/), { target: { value: 'a-long-password' } });
    await click('Create account');
    expect(await expectDialog('The Counterfeit Sigil')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Blackwater tide notice' })).toBeEnabled();
    const registration = vi
      .mocked(fetch)
      .mock.calls.find(([url]) => url === '/api/course/auth/register');
    expect(JSON.parse(registration![1]!.body as string).completionDates[0]).toBe(
      '2026-12-09T12:00:00.000Z',
    );
    expect(JSON.parse(registration![1]!.body as string).deaths[0]).toEqual([
      { event: '1d875754-0b3a-4183-8306-d5d046a7e2e1', at: '2026-12-09T11:00:00.000Z' },
    ]);
    expect(
      localStorage.getItem('laerred.atlas.v1.death.1d875754-0b3a-4183-8306-d5d046a7e2e1'),
    ).toBeNull();
  });
  it('opens the boss without membership after the last prerequisite and leads the winner to the certificate', async () => {
    const account = { name: 'Traveler', paid: false, completed: [0, 1, 2, 6, 3, 4], seal: null };
    const lesson = {
      evidence: 'The crypt opens.',
      instruction: 'Enter the trial.',
      lesson: 'Mastered.',
    };
    const action = (label: string, moves: number[], submit = false) => ({ label, moves, submit });
    const frame = (...actions: ReturnType<typeof action>[]) => ({
      title: 'Test encounter',
      actions,
    });
    const response = (value: unknown) => Response.json(value);
    vi.mocked(fetch)
      .mockResolvedValueOnce(response({ account }))
      .mockResolvedValueOnce(
        response({
          ...lesson,
          encounter: frame(action('Give the scribe these keys', [0, 2], true)),
        }),
      )
      .mockResolvedValueOnce(
        response({ correct: true, account: { ...account, completed: [...account.completed, 7] } }),
      )
      .mockResolvedValueOnce(
        response({ ...lesson, encounter: frame(action('Inspect the trace', [1])) }),
      )
      .mockResolvedValueOnce(
        response(frame(action('Judge the final shade', [1, 2, 0, 1, 0], true))),
      )
      .mockResolvedValueOnce(
        response({
          correct: true,
          account: { ...account, completed: [...account.completed, 7, 5], seal: 'earned-seal' },
          explain: {
            quest: 5,
            question: 'How did you stop the Prior?',
            choices: ['Seal', 'Writ', 'Rule'],
          },
        }),
      );
    render(<Observatory />);
    await screen.findByText('6 / 8');
    await click('Begin quest');
    await click('Give the scribe these keys');
    await click('Continue to The Hollow Prior');
    await click('Inspect the trace');
    await click('Judge the final shade');
    expect(await expectDialog('Which stars will you follow?')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'How did you stop the Prior?' })).toBeVisible();
    await click('Paths');
    expect(
      within(await expectDialog('Which stars will you follow?')).getByRole('button', {
        name: /The Iron Spire/,
      }),
    ).toBeEnabled();
    expect(screen.queryByRole('heading', { name: 'How did you stop the Prior?' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Explore the Guild · €29 once' })).toBeVisible();
    await click('Claim your mastery seal');
    expect(
      (await screen.findByRole('link', { name: 'Open your certificate' })).getAttribute('href'),
    ).toBe('/certificate/earned-seal');
  });
  it('keeps an open encounter consistent when session restoration finishes late', async () => {
    let resolve!: (r: Response) => void;
    vi.mocked(fetch).mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    render(<Observatory />);
    await click('Begin quest');
    await act(async () =>
      resolve(
        Response.json({ account: { name: 'Traveler', completed: [0], paid: false, seal: null } }),
      ),
    );
    expect(await expectDialog('The Bell That Lied')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'The petition asks, “May we cross?”' }),
    ).toBeEnabled();
  });
  it('keeps the session and earned quests when payment verification is unavailable', async () => {
    const account = { name: 'Traveler', completed: [0, 1, 2, 6], paid: false, seal: null };
    vi.mocked(fetch)
      .mockResolvedValueOnce(Response.json({ account, paymentPending: true }))
      .mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValueOnce(Response.json({ account: { ...account, paid: true } }));
    render(<Observatory />);
    await screen.findByText(/Guild payment verification is pending/);
    expect(screen.getByText('Traveler')).toBeVisible();
    expect(screen.getByText('4 / 8')).toBeVisible();
    await click('Check guild payment');
    await screen.findByRole('button', { name: 'Begin quest' });
  });
  it('opens a guild path on the front page as soon as its gateway quest is complete', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false })),
    );
    const account = { name: 'Traveler', completed: [], paid: true, seal: null };
    vi.mocked(fetch)
      .mockResolvedValueOnce(Response.json({ account }))
      .mockResolvedValueOnce(
        Response.json({
          correct: true,
          account: { ...account, completed: [0] },
          explain: {
            quest: 0,
            question: 'The bell said “Row” in a flood. Why did changing the rule fix it?',
            choices: [
              'The bell was guessing at random.',
              'The bell followed the rule it read perfectly. It read the winter rule.',
              'The bell needed a stricter tone.',
            ],
          },
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ correct: true, right: 1, principle: 'Check what it read.', ember: false }),
      );
    render(<Observatory />);
    await screen.findByRole('button', { name: 'Traveler' });
    expect(screen.queryByRole('navigation', { name: 'Open constellation paths' })).toBeNull();
    const tree = within(screen.getByRole('region', { name: 'Interactive skill tree' }));
    const gateway = tree.getByRole('button', { name: 'The Bell That Lied' });
    expect(gateway.querySelector('.gateway-triangle')).toBeInTheDocument();
    expect(gateway).toHaveAttribute('title', '🔒 Opens a path to The Iron Spire');
    expect(gateway).toHaveAccessibleDescription(/Opens a path to The Iron Spire/);
    expect(
      within(document.getElementById('selected-quest')!).getByText('Opens a path to The Iron Spire')
        .firstElementChild?.tagName,
    ).toBe('svg');
    expect(
      tree.getByRole('button', { name: 'The Blackwater Ferry' }).querySelector('.gateway-triangle'),
    ).toBeNull();
    await click('Begin quest');
    expect(screen.queryByText('AI learning goal')).toBeNull();
    await click(/The petition asks/);
    await click(/The ledger reads/);
    await click(/The bell answered/);
    await click('Seal the sequence');
    await click('Summer · moor in flood');
    await click('Test the bell');
    await click('Test the bell');
    expect(await screen.findByText('Quest completed')).toBeVisible();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'The Bell That Lied', level: 2 })).toHaveFocus(),
    );
    expect(screen.getByRole('button', { name: 'Question' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('AI learning goal')).not.toBeVisible();
    await click('Lesson');
    expect(screen.getByText('AI learning goal')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'What you learned' })).toBeVisible();
    await click('Rewards');
    const reveal = within(screen.getByRole('region', { name: 'Constellation progress' }));
    expect(reveal.getByText('New paths opened')).toBeVisible();
    await click('Question');
    expect(screen.getByRole('heading', { name: /Why did changing the rule fix it/ })).toBeVisible();
    await click(/followed the rule it read perfectly/);
    expect(await screen.findByText('Exactly.')).toBeVisible();
    await click('Rewards');
    await click('Question');
    expect(screen.getByText('Exactly.')).toBeVisible();
    expect(
      screen.getByRole('button', { name: /followed the rule it read perfectly/ }),
    ).toBeDisabled();
    expect(tree.getByRole('button', { name: 'The Wax Circle' })).not.toHaveClass('just-opened');
    await click('Close');
    expect(tree.getByRole('button', { name: 'The Wax Circle' })).toHaveClass('just-opened', 'next');
    fireEvent.click(gateway);
    expect(gateway).toHaveAttribute('title', '🔓 Path opened to The Iron Spire');
    expect(gateway).toHaveAccessibleDescription(/Mastered.*Path opened to The Iron Spire/);
    expect(
      within(document.getElementById('selected-quest')!).getByText('Path opened to The Iron Spire')
        .firstElementChild?.tagName,
    ).toBe('svg');
    const paths = within(screen.getByRole('navigation', { name: 'Open constellation paths' }));
    expect(paths.queryByText('The Whisper Vault')).toBeNull();
    fireEvent.click(paths.getByRole('button', { name: /The Iron Spire/ }));
    expect(screen.getByRole('heading', { name: 'The Iron Spire', level: 1 })).toBeVisible();
    expect(screen.getByText('0 / 16')).toBeVisible();
    expect(useObservatoryAudio).toHaveBeenLastCalledWith('ambient', 11);
    expect(screen.getByRole('button', { name: 'Begin quest' })).toBeEnabled();
    await click(/The Inference Atlas.*Return to the crossing paths/);
    expect(screen.getByRole('heading', { name: 'The Inference Atlas', level: 1 })).toBeVisible();
    expect(useObservatoryAudio).toHaveBeenLastCalledWith('ambient', 0);
  });
  it('preserves the membership gate on a path opened by a guest', async () => {
    localStorage.setItem('laerred.atlas.v1', '[1,-1,-1,-1]');
    render(<Observatory />);
    await click(/The Iron Spire.*Via The Bell That Lied/);
    expect(await screen.findByRole('button', { name: 'Create account' })).toBeVisible();
  });
  it('remembers a member’s selected guild star and reopens the same quest on a reload', async () => {
    const member = {
      id: 'learner-one',
      name: 'Pilgrim',
      completed: [0, 11],
      paid: true,
      seal: null,
    };
    vi.mocked(fetch).mockImplementation(async (url) => {
      if (url === '/api/course/me') return Response.json({ account: member });
      if (url === '/api/course/quest/59')
        return Response.json({
          evidence: 'Two traces.',
          instruction: 'Inspect the wait.',
          encounter: { title: 'The Last Lantern', actions: [] },
        });
      throw Error('Unexpected request');
    });
    let screenVisit = render(<Observatory />);
    await click(/The Iron Spire.*Via The Bell That Lied/);
    const tree = screen.getByRole('region', { name: 'Interactive skill tree' });
    expect(within(tree).getAllByRole('button', { pressed: false })).toHaveLength(15);
    screenVisit.unmount();
    screenVisit = render(<Observatory />);
    expect(await screen.findByRole('heading', { name: 'The Iron Spire', level: 1 })).toBeVisible();
    await click('Begin quest');
    await within(await screen.findByRole('dialog')).findByText('Two traces.');
    screenVisit.unmount();
    render(<Observatory />);
    // The text can mount before the effect opens the restored dialog.
    const restored = await screen.findByRole('dialog');
    expect(await within(restored).findByText('Two traces.')).toBeVisible();
    expect(restored).toHaveTextContent('The Last Lantern');
  });
  it('gives an explicit chart link priority over the saved position and consumes the link', async () => {
    localStorage.setItem(
      'rune-and-reason.position.guest',
      JSON.stringify({ quest: 1, view: 'constellation', playing: false }),
    );
    window.history.replaceState(null, '', '/?constellation=13');
    render(<Observatory />);
    expect(await screen.findByRole('region', { name: 'Constellation world map' })).toBeVisible();
    expect(screen.getByRole('heading', { name: nodes[13].title }).textContent).toBeTruthy();
    expect(location.search).toBe('');
  });
  it('restores full lives for all quests independently of prior falls', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }));
    localStorage.setItem('laerred.atlas.v1', '[1,-1,-1,-1]');
    localStorage.setItem(
      'laerred.atlas.v1.death.1d875754-0b3a-4183-8306-d5d046a7e2e1',
      JSON.stringify({ quest: 1, at: new Date(Date.now() - 60000).toISOString() }),
    );
    render(<Observatory />);
    await click('Begin quest');
    expect(screen.getByLabelText('3 of 3 lives remaining')).toBeVisible();
    await click('Close');
    await click('The Blackwater Ferry');
    await click('Begin quest');
    expect(screen.getByLabelText('3 of 3 lives remaining')).toBeVisible();
  });
  it('updates the visible progress when a different tab completes a branch', async () => {
    localStorage.setItem('laerred.atlas.v1', '[1,-1,-1,-1]');
    render(<Observatory />);
    await screen.findByText('1 / 8');
    localStorage.setItem('laerred.atlas.v1.quest.3', '1');
    fireEvent(window, new StorageEvent('storage', { key: 'laerred.atlas.v1.quest.3' }));
    expect(screen.getByText('2 / 8')).toBeVisible();
  });
  it('allows retrying a timed-out lesson load without leaving the dialog', async () => {
    const account = { name: 'Traveler', completed: [0, 1, 2, 6], paid: true, seal: null };
    vi.mocked(fetch)
      .mockResolvedValueOnce(Response.json({ account }))
      .mockRejectedValueOnce(new DOMException('Request timed out', 'TimeoutError'))
      .mockResolvedValueOnce(
        Response.json({
          instruction: 'Adjust the wheels.',
          evidence: 'Two tablets',
          encounter: { title: 'The stand', actions: [] },
        }),
      );
    render(<Observatory />);
    await screen.findByText('4 / 8');
    await click('Begin quest');
    expect(vi.mocked(fetch).mock.calls[1][1]?.signal).toBeTruthy();
    await click('Retry loading quest');
    expect(await screen.findByText('Adjust the wheels.')).toBeVisible();
  });
});

it('carries a flare through the opening and refuses a response from a changed account', async () => {
  const account = {
    id: 'player',
    name: 'Keeper',
    completed: [],
    paid: false,
    seal: null,
    deathCounts: {},
    revision: 7,
  };
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json({ account }))
    .mockResolvedValueOnce(
      Response.json({ correct: true, account: { ...account, id: 'other', completed: [0] } }),
    );
  render(<Observatory />);
  await click('Begin quest');
  await click('Need help?');
  await click('Call for help');
  expect(await screen.findByText(/Flare sent/)).toBeVisible();
  await click('Hide help');
  expect(screen.queryByText(/Flare sent/)).toBeNull();
  await click(/The petition asks/);
  await click(/The ledger reads/);
  await click(/The bell answered/);
  await click('Seal the sequence');
  await click('Summer · moor in flood');
  await click('Test the bell');
  await click('Test the bell');
  expect(await screen.findByText(/active player changed/)).toBeVisible();
  expect(fetch).toHaveBeenLastCalledWith(
    '/api/course/quest/0',
    expect.objectContaining({
      body: JSON.stringify({
        moves: [1, 2, 0, 1],
        owner: 'player',
        revision: 7,
        flare: true,
        mark: 2,
        day: dayKey(),
      }),
    }),
  );
  expect(screen.queryByText('Quest completed')).toBeNull();
});

it('reviews a gold quest directly and updates the journal without loading the leaderboard', async () => {
  const account = {
    id: 'reader',
    name: 'Iris',
    paid: false,
    completed: [0, 1],
    seal: null,
    marks: { 1: 3 },
    weak: [1],
    explained: [0],
  };
  let release!: () => void;
  const saving = new Promise<void>((resolve) => {
    release = resolve;
  });
  vi.mocked(fetch).mockImplementation(async (path, options) => {
    if (path === '/api/course/me') return Response.json({ account });
    if (options?.method === 'POST') await saving;
    if (path === '/api/course/explain/1')
      return Response.json(
        options?.method === 'POST'
          ? {
              correct: true,
              right: 0,
              principle: 'Keep what the decision needs.',
              ember: false,
              learned: true,
              weak: [],
              explained: [0, 1],
            }
          : {
              quest: 1,
              question: 'Which notes belong?',
              choices: ['Water level', 'Old trip', 'Song'],
            },
      );
    return Response.json({});
  });
  render(<Observatory />);
  await click('Review The Wax Circle');
  await click('Water level');
  expect(screen.getByRole('button', { name: 'Back to the atlas' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
  release();
  expect(await screen.findByText(/2 of 8/)).toBeVisible();
  await click('Back to the atlas');
  expect(screen.queryByText(/has noticed a gap/)).toBeNull();
  await click('Quest journal');
  await click('Practice');
  const journal = within(await expectDialog('Quest journal'));
  expect(journal.getByText('2 of 8 principles understood')).toBeVisible();
  expect(journal.queryByText(/leaderboard|hall of/i)).toBeNull();
  expect(vi.mocked(fetch).mock.calls.map(([url]) => url)).not.toContain('/api/course/quest/1');
  expect(vi.mocked(fetch).mock.calls.some(([url]) => String(url).includes('/board'))).toBe(false);
});

it('orders missed, due and skipped questions once and returns practice to the journal', async () => {
  const account = {
    id: 'reader',
    name: 'Iris',
    paid: false,
    seal: null,
    completed: [0, 1, 2, 6],
    weak: [1],
    explained: [0],
    rhythm: {
      count: 1,
      best: 1,
      embers: 2,
      review: { 0: ['2025-01-02', 3], 1: ['2025-01-01', 1] },
    },
  };
  vi.mocked(fetch).mockImplementation(async (path) => {
    if (path === '/api/course/me') return Response.json({ account });
    if (path === '/api/course/explain/2')
      return Response.json({ quest: 2, question: 'Which tide?', choices: ['Ebb', 'High', 'Low'] });
    return Response.json({});
  });
  render(<Observatory />);
  await screen.findByText('4 / 8');
  await click('Quest journal');
  expect(screen.getByRole('button', { name: 'Practice' })).toHaveAccessibleDescription(
    '2 questions due or missed',
  );
  await click('Practice');
  const journal = within(await screen.findByRole('region', { name: 'Principles' }));
  const buttons = journal.getAllByRole('button');
  expect(buttons[0]).toHaveTextContent(/Wax Circle.*Try again/);
  expect(buttons[1]).toHaveTextContent(/Bell That Lied.*Due for review/);
  expect(buttons[2]).toHaveTextContent(/Blackwater Ferry.*Unanswered/);
  expect(journal.getByText('1 more question')).toBeVisible();
  expect(journal.getAllByText('The Wax Circle')).toHaveLength(1);
  fireEvent.click(buttons[2]);
  expect(await screen.findByRole('heading', { name: 'Which tide?' })).toBeVisible();
  await click('Back to the journal');
  expect(await expectDialog('Quest journal')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Practice' })).toHaveAttribute('aria-pressed', 'true');
});

it('finds an unfinished objective without replaying a cleared quest or skipping a gateway', () => {
  const free = [0, 1, 2, 6, 3, 4, 7, 5];
  expect(nextObjective([], 8)).toBe(0);
  expect(nextObjective(free, 5)).toBe(8);
  expect(nextObjective([...free, 8], 8)).toBe(14);
  expect(nextObjective([...free, 9])).toBe(29);
  expect(nextObjective(nodes.map((_, i) => i))).toBeUndefined();
});

it('returns to the quest title after launching a boat from a scrolled Guild introduction', async () => {
  const voyage = {
    boat: 'Lantern',
    choices: {},
    links: [],
    records: {},
    decisions: [
      {
        key: 'tide0',
        title: 'The eighth light',
        story: 'Choose a keeper.',
        threshold: 0,
        options: [['Mara', 'Check the landing.']],
      },
    ],
  };
  vi.mocked(fetch).mockImplementation(async (path) => {
    if (path === '/api/course/me')
      return Response.json({
        account: {
          id: 'sailor',
          paid: true,
          name: 'Keeper',
          completed: [0, 1, 2, 3, 4, 5, 6, 7],
          voyage,
        },
      });
    if (path === '/api/course/quest/8')
      return Response.json({
        instruction: 'Choose your trial.',
        encounter: { title: 'The mirror', actions: [] },
      });
    if (path === '/api/course/voyage')
      return Response.json({
        ...voyage,
        owner: 'sailor',
        choices: { tide0: 0 },
        revision: 1,
      });
    return Response.json({});
  });
  render(<Observatory />);
  await click(/Up next · The Ember Forge/);
  const dialog = await expectDialog(nodes[8].title);
  const setup = within(dialog);
  fireEvent.click(await setup.findByRole('button', { name: /Mara/ }));
  const launch = setup.getByRole('button', { name: /Launch Lantern/ });
  launch.focus();
  dialog.scrollTop = 300;
  fireEvent.click(launch);
  expect(await setup.findByText('Choose your trial.')).toBeVisible();
  expect(dialog.scrollTop).toBe(0);
  expect(setup.getByRole('heading', { name: nodes[8].title })).toHaveFocus();
});

it('takes a returning member straight to a new paid quest', async () => {
  const account = {
    id: 'returning',
    paid: true,
    name: 'Mara',
    completed: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    seal: null,
  };
  vi.mocked(fetch).mockImplementation(async (path) => {
    if (path === '/api/course/me') return Response.json({ account });
    if (path === '/api/course/quest/14')
      return Response.json({
        instruction: 'Train the reader.',
        encounter: { title: 'The workshop', actions: [] },
      });
    return Response.json({});
  });
  render(<Observatory />);
  const resume = await screen.findByRole('button', { name: /Up next · The Ember Forge/ });
  expect(resume).toHaveTextContent(nodes[14].title);
  fireEvent.click(resume);
  expect(await expectDialog(nodes[14].title)).toBeVisible();
  expect(vi.mocked(fetch).mock.calls.map(([url]) => url)).toContain('/api/course/quest/14');
  expect(vi.mocked(fetch).mock.calls.map(([url]) => url)).not.toContain('/api/course/quest/8');
});

it('searches all paid chapters by skill, clears empty results and keeps the selected quest', async () => {
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json({
      account: { id: 'qa', name: 'Mara', paid: true, completed: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
    }),
  );
  render(<Observatory />);
  await screen.findByRole('button', { name: 'Mara' });
  await click('Quest journal');
  const dialog = within(await expectDialog('Quest journal'));
  const search = dialog.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'no such skill' } });
  expect(dialog.getByRole('status')).toHaveTextContent('No matching quests');
  await click('Clear search');
  expect(search).toHaveFocus();
  expect(dialog.getByText('The Ember Forge')).toBeVisible();
  fireEvent.change(search, { target: { value: nodes[14].skill.toUpperCase() } });
  await click('Activity');
  expect(search).not.toBeVisible();
  await click('Quests');
  expect(search).toHaveValue(nodes[14].skill.toUpperCase());
  fireEvent.click(dialog.getByRole('button', { name: /^The Unlabeled Pyre/ }));
  await waitFor(() =>
    expect(
      within(document.getElementById('selected-quest')!).getByRole('heading', {
        name: nodes[14].title,
      }),
    ).toHaveFocus(),
  );
  expect(screen.getByRole('button', { name: 'Begin quest' })).toBeEnabled();
});

it('keeps the selected star when switching atlas views and links the missing prerequisite', async () => {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
  render(<Observatory />);
  await click('List');
  const chart = within(screen.getByRole('region', { name: 'Interactive skill tree' }));
  expect(chart.getAllByRole('button')).toHaveLength(8);
  fireEvent.click(chart.getByRole('button', { name: /The Wax Circle.*Locked/ }));
  await click('Map');
  expect(chart.getByRole('button', { name: 'The Wax Circle' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const detail = within(document.getElementById('selected-quest')!);
  expect(detail.getByRole('button', { name: 'Quest locked' })).toBeDisabled();
  fireEvent.click(detail.getByRole('button', { name: 'Go to The Bell That Lied' }));
  expect(screen.getByRole('button', { name: 'Begin quest' })).toBeEnabled();
});
