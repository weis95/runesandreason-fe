'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Sigil } from './sigil';

const consentKey = 'rune-reason.analytics-consent.v1';
const visitorKey = 'rune-reason.visitor.v1';
function pageName(path: string) {
  if (path === '/') return 'home';
  if (path.startsWith('/constellations/')) return 'constellation';
  if (path.startsWith('/certificate/')) return 'certificate';
  return null;
}

const campaignConsent = 'rune-reason.campaign-consent.v1';
const campaignKey = 'rune-reason.campaign.v1';
type Journey = { journey: string; campaign: string; source: string; content: string };

export function measureCampaign(stage: 'visit' | 'start' | 'complete') {
  try {
    if (choice() !== 'yes' || localStorage.getItem(campaignConsent) !== 'yes') return;
    const params = new URLSearchParams(location.search);
    const campaign = params.get('utm_campaign');
    const source = params.get('utm_source');
    const content = params.get('utm_content') ?? 'main';
    const slug = /^[a-z0-9][a-z0-9-]{0,60}$/;
    let active: Journey | null = JSON.parse(sessionStorage.getItem(campaignKey) ?? 'null');
    if (campaign || source) {
      if (
        !campaign ||
        !source ||
        !slug.test(campaign) ||
        !slug.test(content) ||
        ![
          'x',
          'facebook',
          'instagram',
          'tiktok',
          'youtube',
          'linkedin',
          'bluesky',
          'email',
          'reddit',
          'product-hunt',
        ].includes(source)
      ) {
        sessionStorage.removeItem(campaignKey);
        return;
      }
      if (
        !active ||
        active.campaign !== campaign ||
        active.source !== source ||
        active.content !== content
      ) {
        active = { journey: crypto.randomUUID(), campaign, source, content };
        sessionStorage.setItem(campaignKey, JSON.stringify(active));
      }
    }
    if (!active || (stage === 'visit' && !campaign)) return;
    void fetch('/api/course/analytics/campaign', {
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...active, stage }),
    }).catch(() => undefined);
  } catch {
    // Optional analytics must never interrupt a quest.
  }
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
    localStorage.removeItem(campaignConsent);
    sessionStorage.removeItem(campaignKey);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(changeEvent));
}
export function AnalyticsConsent() {
  const pathname = usePathname();
  const page = pageName(pathname);
  const preference = useSyncExternalStore(subscribe, choice, () => 'loading');
  const campaignOptIn = useRef<HTMLInputElement>(null);
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (
      preference === 'yes' &&
      (page === 'home' ||
        page === 'constellation' ||
        pathname === '/about' ||
        pathname === '/constellations')
    )
      measureCampaign('visit');
    if (preference !== 'yes' || !page) {
      sent.current = null;
      return;
    }
    if (sent.current === pathname) return;

    try {
      const visitor = localStorage.getItem(visitorKey) || crypto.randomUUID();
      localStorage.setItem(visitorKey, visitor);
      sent.current = pathname;
      void fetch('/api/course/analytics/view', {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: crypto.randomUUID(), visitor, page }),
      }).catch(() => undefined);
    } catch {
      /* Optional when browser storage is unavailable. */
    }
  }, [preference, pathname, page]);
  if (preference !== null || (!page && pathname !== '/about' && pathname !== '/constellations'))
    return null;
  function decide(value: 'yes' | 'no') {
    try {
      if (value === 'no') localStorage.removeItem(visitorKey);
      if (value === 'yes' && campaignOptIn.current?.checked)
        localStorage.setItem(campaignConsent, 'yes');
      else localStorage.removeItem(campaignConsent);
      localStorage.setItem(consentKey, value);
    } catch {
      return;
    }
    window.dispatchEvent(new Event(changeEvent));
  }
  return (
    <aside className="analytics-consent" aria-label="Optional analytics choice">
      <div className="analytics-copy">
        <strong>
          <Sigil name="star" size={18} />
          Allow visit counts?
        </strong>
        <label>
          <input type="checkbox" ref={campaignOptIn} />
          <span>Also count campaign visits and quest progress.</span>
        </label>
        <details>
          <summary>How counting works</summary>
          <p>
            We use a random browser ID to count visits to the atlas, guides and certificates.
            Campaign counts include your first quest start and completion. We keep counts for 90
            days. You can change your choice in the footer.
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
