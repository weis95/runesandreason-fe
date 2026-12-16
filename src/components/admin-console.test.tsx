import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { AdminConsole } from './admin-console';

vi.mock('@simplewebauthn/browser', () => ({
  startRegistration: vi.fn(),
  startAuthentication: vi.fn(),
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  history.replaceState(null, '', '/');
});

it.each([true, false])('uses the owner passkey flow (setup %s)', async (register) => {
  const setup = register ? 'a'.repeat(64) : undefined;
  history.replaceState(null, '', setup ? '/admin#setup=' + setup : '/admin');
  const options = register ? { rp: { name: 'Rune & Reason' } } : { challenge: 'test' };
  const post = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ id: 'id', options }))
    .mockResolvedValueOnce(Response.json({ message: 'Try again' }, { status: 401 }));
  vi.stubGlobal('fetch', post);
  render(
    <StrictMode>
      <AdminConsole />
    </StrictMode>,
  );
  expect(location.hash).toBe('');
  expect(screen.queryByRole('textbox')).toBeNull();
  fireEvent.click(
    screen.getByRole('button', { name: register ? /Create owner passkey/ : /Unlock with passkey/ }),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent('Try again');
  expect(post).toHaveBeenCalledWith(
    '/api/course/admin/passkey',
    expect.objectContaining({ body: JSON.stringify({ setup }) }),
  );
  expect(register ? startRegistration : startAuthentication).toHaveBeenCalledWith({
    optionsJSON: options,
  });
  expect(post).toHaveBeenCalledWith(
    '/api/course/admin/unlock',
    expect.objectContaining({ body: JSON.stringify({ id: 'id', setup }) }),
  );
});

vi.mock('./owner-dashboard', () => ({ OwnerDashboard: () => <p>Owner data</p> }));

it('locks after five idle minutes and only signals activity on interaction', async () => {
  vi.useFakeTimers();
  try {
    const post = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ id: 'id', options: { challenge: 'test' } }))
      .mockResolvedValueOnce(
        Response.json({ expiresAt: new Date(Date.now() + 900000).toISOString() }),
      )
      .mockResolvedValueOnce(Response.json({}))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    vi.stubGlobal('fetch', post);
    render(<AdminConsole />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Unlock with passkey/ }));
    });
    expect(screen.getByText('Owner data')).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(240000));
    expect(post).toHaveBeenCalledTimes(3);
    fireEvent.keyDown(window, { key: 'Tab' });
    await act(() => vi.advanceTimersByTimeAsync(60000));
    expect(post).toHaveBeenLastCalledWith('/api/course/admin/activity', expect.anything());
    expect(screen.getByText('Owner data')).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(240000));
    expect(screen.queryByText('Owner data')).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent('locked');
    expect(post).toHaveBeenCalledTimes(4);
  } finally {
    vi.useRealTimers();
  }
});
