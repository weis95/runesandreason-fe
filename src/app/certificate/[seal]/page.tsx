import { MasteryRecord } from '@/components/mastery-record';
import { PrintCertificate } from '@/components/print-certificate';
import { Sigil } from '@/components/sigil';
import { notFound } from 'next/navigation';
export const metadata = { robots: { index: false, follow: false } };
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
  const cert = (await res.json()) as { name: string; issued: string; seal: string };
  return (
    <main className="certificate">
      <div className="seal-icon">
        <Sigil name="star" size={76} />
      </div>
      <div className="overline">Rune &amp; Reason Observatory</div>
      <h1>The Inference Seal</h1>
      <p>Certificate of mastery awarded to</p>
      <h2>{cert.name}</h2>
      <p>
        Completed The Inference Atlas and demonstrated proficiency in model behavior, evidence
        retrieval, and AI evaluation.
      </p>
      <MasteryRecord />
      <p>Issued {cert.issued}</p>
      <small>Verification ID · {cert.seal}</small>
      <PrintCertificate />
    </main>
  );
}
