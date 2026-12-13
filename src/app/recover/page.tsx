'use client';
import { api } from '@/lib/atlas';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
function subscribe(update: () => void) {
  window.addEventListener('hashchange', update);
  return () => window.removeEventListener('hashchange', update);
}
export default function Recover() {
  const token = useSyncExternalStore(
    subscribe,
    () => location.hash.slice(1),
    () => '',
  );
  return <RecoveryForm key={token} token={token} />;
}
function RecoveryForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false),
    [sent, setSent] = useState(false),
    [error, setError] = useState('');
  return (
    <main className="shell">
      <section className="dialog-inner">
        <div className="overline">Learner account</div>
        <h1>{token ? 'Choose a new password' : 'Recover your account'}</h1>
        {sent ? (
          <p role="status">
            {token
              ? 'Your password has been updated. Sign in with it to return to your quests.'
              : 'If an account exists for this address, check your inbox for a recovery link.'}
          </p>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              setError('');
              setBusy(true);
              try {
                await api(
                  token ? 'recovery/reset' : 'recovery/request',
                  token ? { token, password: form.get('password') } : { email: form.get('email') },
                );
                setSent(true);
              } catch (reason) {
                setError(reason instanceof Error ? reason.message : 'Please try again.');
              } finally {
                setBusy(false);
              }
            }}
          >
            {token ? (
              <label>
                New password · 10 characters minimum
                <input
                  required
                  name="password"
                  type="password"
                  minLength={10}
                  maxLength={128}
                  autoComplete="new-password"
                />
              </label>
            ) : (
              <label>
                Account email
                <input required name="email" type="email" autoComplete="email" />
              </label>
            )}
            <button className="gold" disabled={busy}>
              {token ? 'Save password' : 'Send reset link'}
            </button>
          </form>
        )}
        {error && (
          <p role="alert">
            {error}
            {token && (
              <>
                {' '}
                <a href="#">Request a fresh link</a>
              </>
            )}
          </p>
        )}
        <Link href="/">Return to Rune &amp; Reason</Link>
      </section>
    </main>
  );
}
