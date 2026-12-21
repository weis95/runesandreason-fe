import { QuestRune } from '@/components/quest-rune';
import { StructuredData } from '@/components/structured-data';
import { constellationPages } from '@/lib/constellation-pages';
import { publicMetadata } from '@/lib/public-metadata';
import { siteOrigin } from '@/lib/site-origin';
import Image from 'next/image';
import Link from 'next/link';

export const metadata = publicMetadata(
  'AI quest guides for all seven constellations',
  'Browse 104 quests on AI training, retrieval, evaluation and agent security. Try a sample puzzle in each of seven constellation guides.',
  '/constellations',
  'guides',
);

export default function ConstellationIndex() {
  return (
    <main className="shell constellation-guide realm-guide">
      <StructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'The seven constellations',
          itemListElement: constellationPages.map(({ chart, slug }, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: chart.title,
            url: siteOrigin + '/constellations/' + slug,
          })),
        }}
      />
      <Link href="/">← The observatory</Link>
      <h1>The seven constellations</h1>
      <p>
        Play the eight quests of the Inference Atlas free. The Lantern Guild adds 96 more, with six
        cases that connect the constellations. Earn all 104 stars to launch the final rescue. Each
        guide includes a free sample puzzle.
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
