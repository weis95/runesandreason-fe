// @vitest-environment node
import { NextRequest } from 'next/server';
import { expect, it } from 'vitest';
import { proxy } from './proxy';

it('sets distinct nonces on every admin response and replaces any client policy', () => {
  const req = new NextRequest('https://example.test/admin', {
    headers: { 'Content-Security-Policy': 'script-src *' },
  });
  const first = proxy(req).headers;
  const policy = first.get('Content-Security-Policy');
  expect(policy).toMatch(/script-src 'nonce-[^']+' 'strict-dynamic'/);
  expect(policy).not.toContain('unsafe-eval');
  expect(policy).toContain("frame-ancestors 'none'");
  expect(first.get('Cache-Control')).toContain('no-store');
  expect(proxy(req).headers.get('Content-Security-Policy')).not.toBe(policy);
});
