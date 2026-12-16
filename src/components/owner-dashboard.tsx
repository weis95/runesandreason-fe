import { api, nodes } from '@/lib/atlas';
import { useState } from 'react';
import './owner-dashboard.css';
import { OwnerQuestExplorer } from './owner-quest-explorer';

type Campaign = {
  campaign: string;
  source: string;
  content: string;
  visits: number;
  starts: number;
  completions: number;
};
type Customer = {
  reference: string;
  paid: number;
  isCustomer: number;
  created_at: string | null;
  amountCents: number | null;
  recordedAt: string | null;
  timeSource: 'invoice' | 'stripe' | 'verified' | null;
  completedQuests: number;
  lastQuest: number | null;
  lastCompletion: string | null;
  loginCount: number;
  lastLogin: string | null;
};
type Page = { learners: Customer[]; matchCount: number; pageSize: number; page: number };
export type Overview = {
  generatedAt: string;
  days: number;
  retentionDays: { analytics: number; loginHistory: number; bugReports: number };
  visitors: {
    unique: number;
    views: number;
    campaigns: Campaign[];
    plan: { campaign: string; source: string; post: string; content: string | null }[];
    daily: { day: string; visitors: number; views: number }[];
    topPages: { page: string; views: number; visitors: number }[];
  };
  users: Page & {
    total: number;
    joined: number;
    questTotal: number;
    paidQuests: number;
    finished: number;
    logins: number;
    recentLogins: { reference: string; occurredAt: string }[];
  };
  billing: {
    customers: number;
    verified: number;
    awaitingAccess: number;
    newPayments: number;
    grossCents: number;
    recentGrossCents: number;
    pendingPayments: number;
    failedCheckoutsRecorded: number;
    daily: { day: string; payments: number; grossCents: number }[];
  };
  bugReports: { id: string; message: string; email: string | null; createdAt: string }[];
};

const money = (cents: number) =>
  new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
  }).format(cents / 100);
const date = (v: string | null) =>
  v
    ? new Date(v).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) + '%' : '—');
const sections = ['Overview', 'Customers', 'Campaigns', 'Activity', 'Quest explorer'] as const;
type Section = (typeof sections)[number];

export function OwnerDashboard({
  data,
  refresh,
  busy,
}: {
  data: Overview;
  refresh: (days: number) => void;
  busy: boolean;
}) {
  const [section, show] = useState<Section>('Overview');
  const { users, billing, visitors, days } = data;
  return (
    <>
      <div className="ledger-title">
        <div>
          <h1>Owner overview</h1>
          <p>Updated {date(data.generatedAt)} · Local times · Daily totals in UTC</p>
        </div>
        <div className="ledger-actions">
          <select
            aria-label="Reporting period"
            value={days}
            disabled={busy}
            onChange={(e) => refresh(Number(e.target.value))}
          >
            {[7, 30, 90].map((d) => (
              <option key={d} value={d}>
                Last {d} days
              </option>
            ))}
          </select>
          <button className="secondary" disabled={busy} onClick={() => refresh(days)}>
            {busy ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>
      <nav className="ledger-nav" aria-label="Owner sections">
        {sections.map((s) => (
          <button key={s} onClick={() => show(s)} aria-current={section === s ? 'page' : undefined}>
            {s}
          </button>
        ))}
      </nav>
      {section === 'Overview' && (
        <>
          <section className="admin-metrics" aria-label="Business totals">
            <article>
              <span>Paying customers</span>
              <strong>{billing.customers}</strong>
              <small>
                {pct(billing.customers, users.total)} of {users.total} accounts
              </small>
            </article>
            <article>
              <span>Verified gross · lifetime</span>
              <strong>{money(billing.grossCents)}</strong>
              <small>
                {money(billing.recentGrossCents)} over {days} days
              </small>
            </article>
            <article>
              <span>Average paid progress</span>
              <strong>{pct(users.paidQuests, billing.customers * users.questTotal)}</strong>
              <small>
                {users.finished} finished all {users.questTotal} quests
              </small>
            </article>
            <article>
              <span>New accounts · {days} days</span>
              <strong>{users.joined}</strong>
              <small>{visitors.unique} opted-in browsers</small>
            </article>
          </section>
          <div className="ledger-grid">
            <section className="admin-section">
              <h2>Payments</h2>
              <p>
                {billing.newPayments} recorded over {days} days · {money(billing.recentGrossCents)}{' '}
                gross
              </p>
              <SalesChart data={data} />
              <p>
                {billing.pendingPayments} open or unconfirmed · {billing.failedCheckoutsRecorded}{' '}
                failed checkouts on record
              </p>
            </section>
            <section className="admin-section">
              <div className="ledger-row">
                <h2>Campaigns</h2>
                <button className="ledger-link" onClick={() => show('Campaigns')}>
                  View all →
                </button>
              </div>
              <Funnel rows={visitors.campaigns} days={days} />
            </section>
          </div>
          <section className="admin-section">
            <div className="ledger-row">
              <h2>Latest payments</h2>
              <button className="ledger-link" onClick={() => show('Customers')}>
                All customers →
              </button>
            </div>
            <BillingNotes billing={billing} />
            <CustomerTable
              users={users.learners.filter((row) => row.isCustomer).slice(0, 5)}
              total={users.questTotal}
              summary
            />
          </section>
        </>
      )}
      {section === 'Customers' && <Customers key={data.generatedAt} data={data} />}
      {section === 'Campaigns' && <Campaigns key={data.generatedAt} data={data} />}
      {section === 'Activity' && <Activity data={data} />}
      {section === 'Quest explorer' && <OwnerQuestExplorer />}
    </>
  );
}

function SalesChart({ data }: { data: Overview }) {
  const [selected, setSelected] = useState<string>('');
  const { daily } = data.billing;
  const max = Math.max(1, ...daily.map((d) => d.payments));
  const days = Array.from({ length: data.days }, (_, index) => {
    const day = new Date(Date.parse(data.generatedAt) - (data.days - 1 - index) * 86400000)
      .toISOString()
      .slice(0, 10);
    return daily.find((d) => d.day === day) ?? { day, payments: 0, grossCents: 0 };
  });
  const here = days.find((d) => d.day === selected) ?? daily.at(-1);
  return daily.length ? (
    <div className="ledger-chart-window">
      <div className="ledger-bars" aria-label="Payments by day in UTC">
        {days.map((row) => (
          <button
            key={row.day}
            type="button"
            aria-label={
              row.day +
              ' · ' +
              row.payments +
              (row.payments === 1 ? ' payment · ' : ' payments · ') +
              money(row.grossCents)
            }
            aria-pressed={row.day === here?.day}
            onFocus={() => setSelected(row.day)}
            onMouseEnter={() => setSelected(row.day)}
            onClick={() => setSelected(row.day)}
          >
            <i style={{ height: Math.max(3, (100 * row.payments) / max) + '%' }} />
          </button>
        ))}
      </div>
      <div className="ledger-scale">
        <span>
          {new Date(days[0].day).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            timeZone: 'UTC',
          })}
        </span>
        <output>
          {here?.day} UTC · {here?.payments} {here?.payments === 1 ? 'payment' : 'payments'} ·{' '}
          {money(here?.grossCents ?? 0)}
        </output>
        <span>Today</span>
      </div>
    </div>
  ) : (
    <p className="ledger-empty">No dated payments in this period.</p>
  );
}

function BillingNotes({ billing: b }: { billing: Overview['billing'] }) {
  return (
    <>
      <p>Verified payments · {b.verified}. Gross is shown before fees and refunds.</p>
      {b.customers > b.verified && (
        <p className="ledger-warning">
          Gross excludes {b.customers - b.verified}{' '}
          {b.customers - b.verified === 1 ? 'membership' : 'memberships'} without a payment record.
        </p>
      )}
      {b.awaitingAccess > 0 && (
        <p className="ledger-warning">
          {b.awaitingAccess} {b.awaitingAccess === 1 ? 'paid account needs' : 'paid accounts need'}{' '}
          activation.
        </p>
      )}
    </>
  );
}

function CustomerTable({
  users,
  total,
  summary = false,
}: {
  users: Customer[];
  total: number;
  summary?: boolean;
}) {
  if (!users.length)
    return (
      <p className="ledger-empty">
        {summary ? 'No paid memberships yet.' : 'No accounts match this view.'}
      </p>
    );
  return (
    <div className="admin-table-wrap">
      <table
        className="ledger-records"
        aria-label={summary ? 'Latest payments' : 'Learner progress'}
      >
        <thead>
          <tr>
            <th>Learner reference</th>
            <th>Payment time</th>
            <th>Amount</th>
            <th>Quest progress</th>
            <th>Latest completed quest</th>
            {!summary && (
              <>
                <th>Joined</th>
                <th>Last sign-in</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.reference}>
              <td data-label="Account">
                <code>{u.reference}</code>
                <small>{u.paid ? 'Paid' : u.isCustomer ? 'Awaiting access' : 'Free'}</small>
              </td>
              <td data-label="Payment time">
                {u.recordedAt ? (
                  <>
                    {date(u.recordedAt)}
                    <small>
                      {u.timeSource === 'invoice'
                        ? 'Paid · invoice'
                        : u.timeSource === 'stripe'
                          ? 'Stripe confirmation'
                          : 'Verified locally'}
                    </small>
                  </>
                ) : u.isCustomer ? (
                  'Date unknown'
                ) : (
                  '—'
                )}
              </td>
              <td data-label="Amount">{u.amountCents === null ? '—' : money(u.amountCents)}</td>
              <td data-label="Quest progress">
                <div className="ledger-progress">
                  {u.completedQuests} / {total} <span>{pct(u.completedQuests, total)}</span>
                </div>
                <progress
                  aria-label={'Quests for ' + u.reference}
                  value={u.completedQuests}
                  max={total}
                />
              </td>
              <td data-label="Latest quest">
                {u.lastQuest !== null
                  ? (nodes[u.lastQuest]?.title ?? 'Unknown quest')
                  : u.completedQuests
                    ? 'Date unknown'
                    : 'Not started'}
                <small>{u.lastCompletion && date(u.lastCompletion)}</small>
              </td>
              {!summary && (
                <>
                  <td data-label="Joined">{date(u.created_at)}</td>
                  <td data-label="Last sign-in">
                    {date(u.lastLogin)}
                    <small>{u.loginCount} in 90 days</small>
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Customers({ data }: { data: Overview }) {
  const [page, setPage] = useState<Page>(data.users);
  const [filters, setFilters] = useState({ membership: 'all', reference: '', sort: 'payment' });
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(false);
  async function load(next: typeof filters, n = 1) {
    setLoading(true);
    setErr(false);
    try {
      const params = new URLSearchParams({ ...next, page: String(n) });
      const res = await api<Page>('admin/learners?' + params);
      setPage(res);
      setFilters(next);
      setDraft(next.reference);
    } catch {
      setErr(true);
    } finally {
      setLoading(false);
    }
  }
  return (
    <section className="admin-section">
      <h2>Customer progress</h2>
      <BillingNotes billing={data.billing} />
      <p>
        Payment times use the invoice when available. Other times show when Stripe confirmed payment
        or the app verified it. Accounts cover all dates.
      </p>
      <form
        className="ledger-actions ledger-search"
        onSubmit={(e) => {
          e.preventDefault();
          if (!loading) void load({ ...filters, reference: draft });
        }}
      >
        <select
          aria-label="Membership"
          value={filters.membership}
          disabled={loading}
          onChange={(e) => void load({ ...filters, membership: e.target.value })}
        >
          <option value="all">All accounts</option>
          <option value="paid">Paying customers</option>
          <option value="free">Free accounts</option>
        </select>
        <select
          aria-label="Sort accounts"
          disabled={loading}
          value={filters.sort}
          onChange={(e) => void load({ ...filters, sort: e.target.value })}
        >
          <option value="payment">Latest payment</option>
          <option value="joined">Recently joined</option>
          <option value="progress">Most progress</option>
          <option value="least">Least progress</option>
        </select>
        <input
          aria-label="Learner reference"
          type="search"
          maxLength={13}
          pattern="[a-fA-F0-9\-]*"
          placeholder="Learner reference"
          value={draft}
          disabled={loading}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className="secondary" disabled={loading}>
          Search
        </button>
        <button
          type="button"
          className="ledger-link"
          disabled={loading}
          onClick={() => void load({ membership: 'all', reference: '', sort: 'payment' })}
        >
          Reset
        </button>
      </form>
      {err && (
        <p role="alert">Could not load these accounts. Try again or unlock the console again.</p>
      )}
      <CustomerTable users={page.learners} total={data.users.questTotal} />
      <div className="ledger-row ledger-pages">
        <span>
          {page.matchCount} {page.matchCount === 1 ? 'account' : 'accounts'} · Page {page.page} of{' '}
          {Math.max(1, Math.ceil(page.matchCount / page.pageSize))}
        </span>
        <div className="ledger-actions">
          <button
            className="secondary"
            disabled={loading || page.page === 1}
            onClick={() => void load(filters, page.page - 1)}
          >
            Previous
          </button>
          <button
            className="secondary"
            disabled={loading || page.page * page.pageSize >= page.matchCount}
            onClick={() => void load(filters, page.page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}

function Funnel({ rows, days }: { rows: Campaign[]; days: number }) {
  const sum = (field: 'visits' | 'starts' | 'completions') =>
    rows.reduce((n, r) => n + r[field], 0);
  const visits = sum('visits'),
    starts = sum('starts'),
    completions = sum('completions');
  return (
    <>
      <p>Opted-in visits over {days} days · First quest</p>
      <div className="ledger-funnel">
        {(
          [
            ['Visits', visits],
            ['Starts', starts],
            ['Completions', completions],
          ] as const
        ).map(([label, n]) => (
          <div key={label}>
            <span>{label}</span>
            <progress aria-label={label} max={visits || 1} value={n} />
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <p>
        {visits
          ? pct(completions, visits) + ' of visits led to a first quest completion.'
          : 'No tracked visits in this period.'}
      </p>
    </>
  );
}
function Campaigns({ data }: { data: Overview }) {
  const [campaign, setCampaign] = useState('');
  const [source, setSource] = useState('');
  const [detail, setDetail] = useState(false);
  const rows = data.visitors.campaigns;
  const planned = data.visitors.plan;
  const links = [...rows, ...planned];
  const campaigns = Array.from(new Set(links.map((r) => r.campaign))).sort();
  const active = links.filter((r) => !campaign || r.campaign === campaign);
  const sources = Array.from(new Set(active.map((r) => r.source))).sort();
  const selected = rows.filter(
    (r) => (!campaign || r.campaign === campaign) && (!source || r.source === source),
  );
  const posts = planned.filter(
    (r) => (!campaign || r.campaign === campaign) && (!source || r.source === source),
  );
  const results = new Map(
    selected.map((row) => [[row.campaign, row.source, row.content].join('/'), row]),
  );
  const display: { campaign: string; source: string; label: string; counts?: Campaign }[] = [];
  for (const post of posts) {
    const tag = [post.campaign, post.source, post.content ?? post.post].join('/');
    const counts =
      results.get(tag) ??
      (post.content
        ? { ...post, content: post.content, visits: 0, starts: 0, completions: 0 }
        : undefined);
    display.push({
      campaign: post.campaign,
      source: post.source,
      label: post.post === 'bio' ? 'Profile link' : post.post,
      counts,
    });
    results.delete(tag);
  }
  for (const row of results.values()) display.push({ ...row, label: row.content, counts: row });
  const groups = new Map<string, Campaign>();
  for (const row of display) {
    const key = row.campaign + '/' + row.source;
    const total = groups.get(key) ?? {
      campaign: row.campaign,
      source: row.source,
      content: '',
      visits: 0,
      starts: 0,
      completions: 0,
    };
    total.visits += row.counts?.visits ?? 0;
    total.starts += row.counts?.starts ?? 0;
    total.completions += row.counts?.completions ?? 0;
    groups.set(key, total);
  }
  const visible = (
    detail
      ? display
      : Array.from(groups.values(), (counts) => ({
          campaign: counts.campaign,
          source: counts.source,
          label: '',
          counts,
        }))
  ).sort(
    (a, b) =>
      (b.counts?.completions ?? -1) - (a.counts?.completions ?? -1) ||
      (b.counts?.visits ?? 0) - (a.counts?.visits ?? 0) ||
      a.campaign.localeCompare(b.campaign) ||
      a.source.localeCompare(b.source),
  );
  return (
    <section className="admin-section">
      <div className="ledger-row">
        <h2>Campaign performance</h2>
        {rows.length > 0 && (
          <a
            className="ledger-link"
            download="campaigns.json"
            href={'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(rows))}
          >
            Download all campaign counts ↓
          </a>
        )}
      </div>
      <div className="ledger-actions ledger-search">
        <select
          value={campaign}
          aria-label="Campaign"
          onChange={(e) => {
            setCampaign(e.target.value);
            setSource('');
          }}
        >
          <option value="">All campaigns</option>
          {campaigns.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select value={source} aria-label="Channel" onChange={(e) => setSource(e.target.value)}>
          <option value="">All channels</option>
          {sources.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <button className="secondary" aria-pressed={detail} onClick={() => setDetail(!detail)}>
          {detail ? 'Group by channel' : 'Show individual posts'}
        </button>
      </div>
      <Funnel rows={selected} days={data.days} />
      {visible.length > 0 ? (
        <div className="admin-table-wrap">
          <table className="ledger-records" aria-label="Campaign results">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Channel</th>
                {detail && <th>Post</th>}
                <th>Visits</th>
                <th>Starts</th>
                <th>Completions</th>
                <th>Visit to start</th>
                <th>Visit to finish</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(({ campaign, source, label, counts }) => (
                <tr key={[campaign, source, label].join('/')}>
                  <td data-label="Campaign">{campaign}</td>
                  <td data-label="Channel">{source}</td>
                  {detail && <td data-label="Post">{label}</td>}
                  {counts ? (
                    <>
                      <td data-label="Visits">{counts.visits}</td>
                      <td data-label="Starts">{counts.starts}</td>
                      <td data-label="Completions">{counts.completions}</td>
                      <td data-label="Visit to start">{pct(counts.starts, counts.visits)}</td>
                      <td data-label="Visit to finish">{pct(counts.completions, counts.visits)}</td>
                    </>
                  ) : (
                    <td colSpan={5}>No direct tracking link</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="ledger-empty">
          Campaigns appear after someone allows campaign analytics on a tagged link.
        </p>
      )}
      <p className="admin-retention">
        Planned links appear even before their first visit. A profile link can serve several posts.
        Counts follow tagged visits on this site. Each visit can contribute one start and one
        completion. These anonymous journeys stay separate from customer records.
      </p>
    </section>
  );
}
function Activity({ data }: { data: Overview }) {
  return (
    <>
      <section className="admin-section">
        <h2>Visitor activity</h2>
        <p>
          {data.visitors.unique} opted-in browsers · {data.visitors.views} page views in {data.days}{' '}
          days.
        </p>
        <div className="admin-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Page</th>
                <th>Views</th>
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
          <summary>Daily visitor counts · {data.days} days</summary>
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
        <h2>Recent sign-ins</h2>
        <p>
          {data.users.logins} successful sign-ins in {data.days} days. Showing the latest 100.
        </p>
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
    </>
  );
}
