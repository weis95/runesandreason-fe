import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AnalyticsConsent, openPrivacyChoices } from './analytics-consent';

vi.mock('@/lib/captcha', () => ({
  captchaHeaders: async () => ({ 'x-captcha-token': 'test-proof' }),
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/certificate/private-seal' }));
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});
it('counts only consented visits and removes the browser identifier on withdrawal', async () => {
  const post = vi.fn().mockResolvedValue(Response.json({ ok: true }));
  vi.stubGlobal('fetch', post);
  render(<AnalyticsConsent />);
  expect(post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Allow visit counts' }));
  await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
  const request = post.mock.calls[0][1] as RequestInit;
  expect(request.credentials).toBe('omit');
  expect(JSON.parse(String(request.body))).toEqual({
    id: expect.any(String),
    visitor: expect.any(String),
    page: 'certificate',
  });
  act(openPrivacyChoices);
  fireEvent.click(screen.getByRole('button', { name: 'Essential only' }));
  expect(localStorage.getItem('rune-reason.visitor.v1')).toBeNull();
  expect(post).toHaveBeenCalledTimes(1);
});
