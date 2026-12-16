import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AnalyticsConsent, measureCampaign, openPrivacyChoices } from './analytics-consent';

vi.mock('next/navigation', () => ({ usePathname: () => '/certificate/private-seal' }));
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState(null, '', '/');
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

it('requires campaign opt-in, keeps an attributed journey across pages and honors withdrawal', () => {
  const post = vi.fn().mockResolvedValue(Response.json({ ok: true }));
  vi.stubGlobal('fetch', post);
  history.replaceState(null, '', '/?utm_campaign=launch&utm_source=instagram&utm_content=bio');
  localStorage.setItem('rune-reason.analytics-consent.v1', 'yes');
  measureCampaign('visit');
  expect(post).not.toHaveBeenCalled();
  localStorage.setItem('rune-reason.campaign-consent.v1', 'yes');
  measureCampaign('visit');
  history.replaceState(null, '', '/');
  measureCampaign('start');
  const first = JSON.parse(post.mock.calls[0][1].body);
  expect(first).toEqual({
    campaign: 'launch',
    source: 'instagram',
    content: 'bio',
    journey: expect.any(String),
    stage: 'visit',
  });
  expect(JSON.parse(post.mock.calls[1][1].body)).toEqual({ ...first, stage: 'start' });
  openPrivacyChoices();
  measureCampaign('complete');
  expect(post).toHaveBeenCalledTimes(2);
});
