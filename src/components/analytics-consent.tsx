'use client';

import { captchaHeaders } from '@/lib/captcha';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore } from 'react';

const consentKey = 'rune-reason.analytics-consent.v1';
const visitorKey = 'rune-reason.visitor.v1';
function pageName(path: string) {
  if (path === '/') return 'home';
  if (path.startsWith('/constellations/')) return 'constellation';
  if (path.startsWith('/certificate/')) return 'certificate';
  return null;
}

const changeEvent = 'rune-reason:consent-change';
function subscribe(update: () => void) {
  window.addEventListener('storage', update);
  window.addEventListener(changeEvent, update);
  return () => {
    window.removeEventListener('storage', update);
    window.removeEventListener(changeEvent, update);
  };
}
function choice() {
  try {
    return localStorage.getItem(consentKey);
  } catch {
    return 'no';
  }
}
export function openPrivacyChoices() {
  try {
    localStorage.removeItem(consentKey);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(changeEvent));
}
export function AnalyticsConsent() {
  const pathname = usePathname();
  const page = pageName(pathname);
  const preference = useSyncExternalStore(subscribe, choice, () => 'loading');
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (preference !== 'yes' || !page) {
      sent.current = null;
      return;
    }
    if (sent.current === pathname) return;
    let active = true;
    try {
      const visitor = localStorage.getItem(visitorKey) || crypto.randomUUID();
      localStorage.setItem(visitorKey, visitor);
      sent.current = pathname;
      void captchaHeaders('analytics/view', true)
        .then((proof) => {
          if (!active || choice() !== 'yes') return;
          return fetch('/api/course/analytics/view', {
            method: 'POST',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            keepalive: true,
            headers: { 'Content-Type': 'application/json', ...proof },
            body: JSON.stringify({ id: crypto.randomUUID(), visitor, page }),
          });
        })
        .catch(() => undefined);
    } catch {
      /* Optional when browser storage is unavailable. */
    }
    return () => {
      active = false;
      sent.current = null;
    };
  }, [preference, pathname, page]);
  if (preference !== null || !page) return null;
  function decide(value: 'yes' | 'no') {
    try {
      if (value === 'no') localStorage.removeItem(visitorKey);
      localStorage.setItem(consentKey, value);
    } catch {
      return;
    }
    window.dispatchEvent(new Event(changeEvent));
  }
  return (
    <aside className="analytics-consent" aria-label="Optional analytics choice">
      <div>
        <strong>Allow visit counts?</strong>
        <details>
          <summary>How counting works</summary>
          <p>
            A random browser ID counts visits to the atlas, guides and certificates. Counts are kept
            for 90 days. Change your choice in the footer.
          </p>
        </details>
      </div>
      <div className="analytics-actions">
        <button className="secondary" onClick={() => decide('no')}>
          Essential only
        </button>
        <button className="gold" onClick={() => decide('yes')}>
          Allow visit counts
        </button>
      </div>
    </aside>
  );
}
