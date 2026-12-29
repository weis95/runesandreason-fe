import { CertificateSky } from '@/components/certificate-sky';
import { MasteryRecord } from '@/components/mastery-record';
import { PrintCertificate } from '@/components/print-certificate';
import { QuestRune } from '@/components/quest-rune';
import { constellations } from '@/lib/atlas';
import { notFound } from 'next/navigation';
import './certificate.css';

export const metadata = { robots: { index: false, follow: false } };

interface Cert {
  name: string;
  issued: string;
  seal: string;
  quests?: number[];
  mastered?: string | null;
}
const longDate = (day: string) =>
  new Date(day + 'T12:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

export default async function Certificate({ params }: { params: Promise<{ seal: string }> }) {
  const { seal } = await params;
  const res = await fetch(
    (process.env.BE_URL ?? 'http://127.0.0.1:3001') +
      '/course/certificate/' +
      encodeURIComponent(seal),
    { cache: 'no-store' },
  );
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error('Certificate service unavailable.');
  const cert = (await res.json()) as Cert;
  // Older APIs send no star list. The seal itself proves the Atlas.
  const quests = cert.quests ?? constellations[0].quests.map((q) => q.id);
  const grand = quests.length >= 104;
  const cleared = constellations.filter((c) => c.quests.every((q) => quests.includes(q.id)));
  return (
    <main className={'cert' + (grand ? ' grand' : '')}>
      <article className="cert-sheet">
        <span className="cert-corner tl" aria-hidden="true" />
        <span className="cert-corner tr" aria-hidden="true" />
        <span className="cert-corner bl" aria-hidden="true" />
        <span className="cert-corner br" aria-hidden="true" />
        <header>
          <div className="cert-house">Rune &amp; Reason · The Observatory</div>
          <h1>{grand ? 'Keeper of the Seven Skies' : 'The Inference Seal'}</h1>
          <p className="cert-kind">
            {grand ? 'Grand certificate of mastery' : 'Certificate of mastery'}
          </p>
        </header>
        <p className="cert-awarded">This certifies that</p>
        <h2 className="cert-name">{cert.name}</h2>
        <p className="cert-claim">
          {grand
            ? 'lit all 104 stars across the seven constellations, defeated every boss and showed working command of how AI systems are trained, read context, retrieve evidence, serve requests, are evaluated and are secured.'
            : 'completed The Inference Atlas, defeated the Hollow Prior and showed working command of model behavior, evidence retrieval and AI evaluation.'}
        </p>
        <div className="cert-centre">
          <CertificateSky quests={quests} />
          <div className="cert-wax" aria-hidden="true">
            <QuestRune id={grand ? 103 : 5} size={34} />
          </div>
        </div>
        <ul className="cert-realms" aria-label="Constellations">
          {constellations.map((c) => {
            const n = c.quests.filter((q) => quests.includes(q.id)).length;
            return (
              <li key={c.root} data-done={cleared.includes(c)}>
                <QuestRune id={c.boss} size={16} />
                <span>{c.title.replace(/^The /, '')}</span>
                <small>{n === c.quests.length ? 'Mastered' : n + ' / ' + c.quests.length}</small>
              </li>
            );
          })}
        </ul>
        <footer className="cert-sign">
          <div>
            <strong>{longDate(cert.mastered ?? cert.issued)}</strong>
            <span>{cert.mastered ? 'All stars lit' : 'Seal issued'}</span>
          </div>
          <div>
            <strong>{quests.length} / 104</strong>
            <span>Stars lit</span>
          </div>
          <div>
            <strong className="cert-id">{cert.seal}</strong>
            <span>Verification ID</span>
          </div>
        </footer>
      </article>
      <div className="cert-after">
        <PrintCertificate />
        <MasteryRecord />
      </div>
    </main>
  );
}
