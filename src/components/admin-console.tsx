'use client';

import { api } from '@/lib/atlas';
import {
  startAuthentication,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { OwnerDashboard, type Overview } from './owner-dashboard';
import { Sigil } from './sigil';

const idleLimit = 5 * 60 * 1000;
const activityEvents = ['pointerdown', 'keydown', 'wheel', 'touchmove'];

export function AdminConsole() {
  const setup = useRef<string | undefined>(undefined);
  const [mode, setMode] = useState<'loading' | 'register' | 'login'>('loading');
  useEffect(() => {
    const token = new URLSearchParams(location.hash.slice(1)).get('setup');
    if (token) {
      setup.current = token;
      history.replaceState(history.state, '', location.pathname);
    }
    setMode(setup.current ? 'register' : 'login');
  }, []);
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [expiresAt, setExpiresAt] = useState(0);
  const unlocked = data !== null;
  useEffect(() => {
    if (!unlocked) return;
    let active = true;
    let nextSignal = 0;
    let deadline = Math.min(expiresAt, Date.now() + idleLimit);
    let timer: ReturnType<typeof setTimeout>;
    let pending: ReturnType<typeof setTimeout> | undefined;
    const expire = () => {
      if (Date.now() < deadline) return false;
      setData(null);
      setError('The console locked. Use your passkey to return.');
      return true;
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(expire, Math.max(0, deadline - Date.now()));
    };
    function activity() {
      if (expire() || document.hidden) return;
      deadline = Math.min(expiresAt, Date.now() + idleLimit);
      schedule();
      // Signal immediately after a quiet period. Only coalesce closely spaced interactions.
      if (pending !== undefined) return;
      const signal = () => {
        pending = undefined;
        if (expire()) return;
        nextSignal = Date.now() + 5000;
        void api('admin/activity', {}).catch(() => {
          if (!active) return;
          setData(null);
          setError('Session unavailable. Use your passkey to return.');
        });
      };
      if (Date.now() >= nextSignal) signal();
      else pending = setTimeout(signal, nextSignal - Date.now());
    }
    schedule();
    for (const event of activityEvents) window.addEventListener(event, activity, { passive: true });
    window.addEventListener('pageshow', expire);
    document.addEventListener('visibilitychange', expire);
    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(pending);
      for (const event of activityEvents) window.removeEventListener(event, activity);
      window.removeEventListener('pageshow', expire);
      document.removeEventListener('visibilitychange', expire);
    };
  }, [expiresAt, unlocked]);
  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || mode === 'loading') return;
    setError('');
    setBusy(true);
    try {
      const token = setup.current;
      const { id, options } = await api<{
        id: string;
        options: PublicKeyCredentialCreationOptionsJSON | PublicKeyCredentialRequestOptionsJSON;
      }>('admin/passkey', { setup: token });
      const response =
        'rp' in options
          ? await startRegistration({ optionsJSON: options })
          : await startAuthentication({ optionsJSON: options });
      const session = await api<{ expiresAt: string }>('admin/unlock', {
        id,
        setup: token,
        response,
      });
      setup.current = undefined;
      setMode('login');
      setExpiresAt(Date.parse(session.expiresAt));
      const initial = await api<Overview>('admin/overview');
      if (Date.now() < Date.parse(session.expiresAt)) setData(initial);
    } catch (issue) {
      setError(
        issue instanceof Error && issue.name === 'NotAllowedError'
          ? 'Passkey request cancelled or timed out. Try again.'
          : issue instanceof Error
            ? issue.message
            : 'Could not unlock the owner console.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function refresh(days: number) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const updated = await api<Overview>('admin/overview?days=' + days);
      setData((current) => (current && Date.now() < expiresAt ? updated : null));
    } catch {
      setError('Refresh failed. Unlock the console again to load current figures.');
      setData(null);
    } finally {
      setBusy(false);
    }
  }

  async function lock() {
    setData(null);
    setBusy(true);
    try {
      await api('admin/lock', {});
    } catch {
      setError('The screen is locked. Server sign-out could not be confirmed.');
    } finally {
      setBusy(false);
    }
  }

  if (!data)
    return (
      <main className="admin-page">
        <Link className="admin-brand" href="/">
          <Image src="/icons/brand-rune.svg" width={28} height={28} alt="" /> RUNE &amp; REASON
        </Link>
        <section className="admin-login">
          <div className="overline">Owner access</div>
          <h1>Private console</h1>
          <p>
            {mode === 'register'
              ? 'Save your owner passkey in Proton Pass or another passkey manager. This link works once.'
              : 'Use your owner passkey to enter the observatory. Access lasts 15 minutes and locks after 5 minutes of inactivity.'}
          </p>
          <form onSubmit={(event) => void unlock(event)}>
            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            <button className="gold" disabled={busy || mode === 'loading'} type="submit">
              {busy
                ? 'Waiting for passkey…'
                : mode === 'register'
                  ? 'Create owner passkey'
                  : 'Unlock with passkey'}{' '}
              <Sigil name="arrow" />
            </button>
          </form>
          <Link href="/">Return to the atlas</Link>
        </section>
      </main>
    );

  return (
    <main className="admin-page admin-dashboard">
      <header className="admin-header">
        <Link className="admin-brand" href="/">
          <Image src="/icons/brand-rune.svg" width={28} height={28} alt="" /> RUNE &amp; REASON
        </Link>
        <button className="secondary" onClick={() => void lock()}>
          Lock console
        </button>
      </header>

      {error && (
        <p role="alert" className="admin-error">
          {error}
        </p>
      )}
      <OwnerDashboard data={data} busy={busy} refresh={(days) => void refresh(days)} />
    </main>
  );
}
