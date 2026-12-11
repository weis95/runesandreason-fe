import { afterEach, expect, it, vi } from 'vitest';
import { captchaHeaders } from './captcha';

afterEach(() => {
  delete window.turnstile;
  vi.unstubAllEnvs();
});
it('obtains a fresh action-bound token per submission and removes the widget', async () => {
  vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'unit-site-key');
  const remove = vi.fn();
  let count = 0;
  window.turnstile = {
    ready: (fn) => fn(),
    remove,
    render: (_, options) => {
      expect(options.action).toBe('auth_login');
      const proof = 'proof-' + ++count;
      queueMicrotask(() => options.callback(proof));
      return proof;
    },
  };
  expect(await captchaHeaders('auth/login')).toEqual({ 'x-captcha-token': 'proof-1' });
  expect(await captchaHeaders('auth/login')).toEqual({ 'x-captcha-token': 'proof-2' });
  expect(remove).toHaveBeenCalledTimes(2);
  expect(document.querySelector('.captcha-panel')).toBeNull();
});
it('drops optional telemetry if the provider needs user interaction', async () => {
  vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'unit-site-key');
  window.turnstile = {
    ready: (fn) => fn(),
    remove: vi.fn(),
    render: (_, options) => {
      queueMicrotask(options['before-interactive-callback']);
      return 'widget';
    },
  };
  await expect(captchaHeaders('analytics/view', true)).rejects.toThrow('security check');
  expect(document.querySelector('.captcha-panel')).toBeNull();
});
