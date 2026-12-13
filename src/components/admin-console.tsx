'use client';

import { api } from '@/lib/atlas';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { OwnerQuestExplorer } from './owner-quest-explorer';
import { Sigil } from './sigil';

type Overview = {
  generatedAt: string;
  retentionDays: { analytics: number; loginHistory: number; bugReports: number };
  visitors: {
    unique30Days: number;
    views30Days: number;
    daily: { day: string; visitors: number; views: number }[];
    topPages: { page: string; views: number; visitors: number }[];
  };
  users: {
    total: number;
    newLast30Days: number;
    loginsLast30Days: number;
    learners: {
      reference: string;
      paid: number;
      created_at: string | null;
      completedQuests: number;
      loginCount: number;
      lastLogin: string | null;
    }[];
    recentLogins: { reference: string; occurredAt: string }[];
  };
  billing: {
    paidMemberships: number;
    pendingPayments: number;
    failedCheckoutsRecorded: number;
    recordedGrossEstimateCents: number;
    currency: string;
    note: string;
  };
  bugReports: { id: string; message: string; email: string | null; createdAt: string }[];
};

export function AdminConsole() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [expiresAt, setExpiresAt] = useState(0);
  useEffect(() => {
    if (!expiresAt) return;
    const expire = () => {
      if (Date.now() >= expiresAt) setData(null);
    };
    const timer = setTimeout(expire, Math.max(0, expiresAt - Date.now()));
    window.addEventListener('pageshow', expire);
    document.addEventListener('visibilitychange', expire);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pageshow', expire);
      document.removeEventListener('visibilitychange', expire);
    };
  }, [expiresAt]);
  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const session = await api<{ expiresAt: string }>('admin/unlock', { email, password, code });
      setExpiresAt(Date.parse(session.expiresAt));
      setPassword('');
      setCode('');
      setData(await api<Overview>('admin/overview'));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not unlock the owner console.');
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
            Sign in with the single owner credential configured on the server. Admin access expires
            after 15 minutes.
          </p>
          <form onSubmit={(event) => void unlock(event)}>
            <label htmlFor="admin-email">Owner email</label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <label htmlFor="admin-password">Admin password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <label htmlFor="admin-code">Authenticator code</label>
            <input
              id="admin-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            />
            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            <button className="gold" disabled={busy} type="submit">
              {busy ? 'Checking credentials…' : 'Unlock console'} <Sigil name="arrow" />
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
      <div className="admin-heading">
        <div className="overline">Restricted owner view</div>
        <h1>Observatory ledger</h1>
        <p>Updated {new Date(data.generatedAt).toLocaleString()}</p>
      </div>
      <OwnerQuestExplorer />
      <section className="admin-metrics" aria-label="Platform insights">
        <article>
          <span>Opted-in browsers · 30 days</span>
          <strong>{data.visitors.unique30Days}</strong>
          <small>{data.visitors.views30Days} page views</small>
        </article>
        <article>
          <span>Registered learners</span>
          <strong>{data.users.total}</strong>
          <small>{data.users.newLast30Days} new in 30 days</small>
        </article>
        <article>
          <span>Member payments recorded</span>
          <strong>{data.billing.paidMemberships}</strong>
          <small>{data.billing.pendingPayments} open or unconfirmed</small>
        </article>
        <article>
          <span>Gross estimate</span>
          <strong>€{(data.billing.recordedGrossEstimateCents / 100).toFixed(2)}</strong>
          <small>Before fees and refunds</small>
        </article>
      </section>
      <section className="admin-section">
        <h2>Visitor activity</h2>
        <p>
          Optional analytics only. No IP addresses, device fingerprints, full URLs, or query strings
          are stored.
        </p>
        <div className="admin-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Page</th>
                <th>Views · 30 days</th>
                <th>Visitors</th>
              </tr>
            </thead>
            <tbody>
              {data.visitors.topPages.map((page) => (
                <tr key={page.page}>
                  <td>{page.page}</td>
                  <td>{page.views}</td>
                  <td>{page.visitors}</td>
                </tr>
              ))}
              {!data.visitors.topPages.length && (
                <tr>
                  <td colSpan={3}>No opted-in visits recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      {data.visitors.daily.length > 0 && (
        <details className="admin-section">
          <summary>Daily visitor counts · last 14 days</summary>
          <div className="admin-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Day (UTC)</th>
                  <th>Browsers</th>
                  <th>Views</th>
                </tr>
              </thead>
              <tbody>
                {data.visitors.daily.map((day) => (
                  <tr key={day.day}>
                    <td>{day.day}</td>
                    <td>{day.visitors}</td>
                    <td>{day.views}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      <section className="admin-section">
        <h2>Learner accounts</h2>
        <p>Latest 500 accounts, identified by learner reference.</p>
        <div className="admin-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Learner reference</th>
                <th>Joined</th>
                <th>Progress</th>
                <th>Membership</th>
                <th>Logins · 90 days</th>
                <th>Last login</th>
              </tr>
            </thead>
            <tbody>
              {data.users.learners.map((user) => (
                <tr key={user.reference}>
                  <td>{user.reference}</td>
                  <td>
                    {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Unknown'}
                  </td>
                  <td>{user.completedQuests} quests</td>
                  <td>{user.paid ? 'Paid' : 'No membership'}</td>
                  <td>{user.loginCount}</td>
                  <td>{user.lastLogin ? new Date(user.lastLogin).toLocaleString() : '—'}</td>
                </tr>
              ))}
              {!data.users.learners.length && (
                <tr>
                  <td colSpan={6}>No learner accounts yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section className="admin-section">
        <h2>Recent sign-ins</h2>
        <p>{data.users.loginsLast30Days} successful sign-ins in 30 days. Showing the latest 100.</p>
        <div className="admin-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Learner reference</th>
              </tr>
            </thead>
            <tbody>
              {data.users.recentLogins.map((login, index) => (
                <tr key={login.occurredAt + login.reference + index}>
                  <td>{new Date(login.occurredAt).toLocaleString()}</td>
                  <td>{login.reference}</td>
                </tr>
              ))}
              {!data.users.recentLogins.length && (
                <tr>
                  <td colSpan={2}>No sign-ins recorded.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section className="admin-section">
        <h2>Billing ledger</h2>
        <p>{data.billing.note}</p>
        <ul>
          <li>{data.billing.failedCheckoutsRecorded} failed checkouts recorded</li>
        </ul>
      </section>
      <section className="admin-section">
        <h2>Bug reports</h2>
        {data.bugReports.length ? (
          data.bugReports.map((report) => (
            <article className="admin-report" key={report.id}>
              <small>
                {new Date(report.createdAt).toLocaleString()}
                {report.email ? ' · ' + report.email : ' · no reply address'}
              </small>
              <p>{report.message}</p>
            </article>
          ))
        ) : (
          <p>No reports submitted.</p>
        )}
      </section>
      <p className="admin-retention">
        Visitor counts and sign-in history are kept for {data.retentionDays.analytics} days. Bug
        reports are kept for {data.retentionDays.bugReports} days.
      </p>
    </main>
  );
}
