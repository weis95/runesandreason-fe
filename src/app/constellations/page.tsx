import { QuestRune } from '@/components/quest-rune';
import { constellationPages } from '@/lib/constellation-pages';
import { publicMetadata } from '@/lib/public-metadata';
import Image from 'next/image';
import Link from 'next/link';

export const metadata = publicMetadata(
  'The seven constellations',
  'Explore the seven realms of Rune & Reason, discover their quest runes and try a riddle from each discipline.',
  '/constellations',
  'atlas',
);

export default function ConstellationIndex() {
  return (
    <main className="shell constellation-guide realm-guide">
      <Link href="/">← The observatory</Link>
      <h1>The seven constellations</h1>
      <p>
        Beyond the drowned bell, six lanterns burn. Follow a rune to discover the discipline its
        keepers guard.
      </p>
      <div className="realm-gallery">
        {constellationPages.map(({ chart, slug }) => (
          <Link className="realm-card" key={slug} href={`/constellations/${slug}`}>
            <Image
              src={'/art/realms/' + slug + '.jpg'}
              fill
              sizes="(max-width: 660px) 100vw, 440px"
              alt=""
            />
            <div>
              <QuestRune id={chart.root} size={30} />
              <h2>{chart.title}</h2>
              <p>{chart.summary}</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
