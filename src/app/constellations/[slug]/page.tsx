import { QuestRune } from '@/components/quest-rune';
import { SampleQuestion } from '@/components/sample-question';
import { StructuredData } from '@/components/structured-data';
import { nodes } from '@/lib/atlas';
import { constellationPages } from '@/lib/constellation-pages';
import { brand, publicMetadata } from '@/lib/public-metadata';
import { siteOrigin } from '@/lib/site-origin';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => constellationPages.map(({ slug }) => ({ slug }));
async function findPage({ params }: Props) {
  const { slug } = await params;
  return constellationPages.find((p) => p.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const { chart, slug } = await findPage(props);
  return publicMetadata(
    nodes[chart.root].skill + ' · ' + chart.title,
    chart.summary +
      (chart.root === 0
        ? ' Try a sample puzzle and play all eight quests for free.'
        : ' Try a free sample puzzle and explore 16 Lantern Guild quests.'),
    '/constellations/' + slug,
    slug,
  );
}
export default async function ConstellationPage(props: Props) {
  const { chart, sample, slug } = await findPage(props);
  return (
    <main className="shell constellation-guide realm-guide">
      <StructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: chart.title,
          description: chart.summary,
          inLanguage: 'en',
          url: siteOrigin + '/constellations/' + slug,
          image: siteOrigin + '/share/' + slug + '.jpg',
          isAccessibleForFree: chart.root === 0,
          provider: { '@type': 'Organization', name: brand, url: siteOrigin },
          teaches: chart.quests.map(({ id }) => nodes[id].skill),
        }}
      />
      <StructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: brand, item: siteOrigin },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Constellations',
              item: siteOrigin + '/constellations',
            },
            { '@type': 'ListItem', position: 3, name: chart.title },
          ],
        }}
      />
      <Link href="/constellations">← All constellations</Link>
      <header className="realm-hero">
        <Image
          src={'/art/realms/' + slug + '.jpg'}
          fill
          sizes="(max-width: 900px) 100vw, 900px"
          alt=""
        />
        <div>
          <QuestRune id={chart.root} size={38} />
          <h1>{chart.title}</h1>
          <p>{chart.summary}</p>
        </div>
      </header>
      <SampleQuestion sample={sample} />
      <p>
        {chart.root === 0
          ? 'Play all eight quests free as a guest. Earn five runes and face the Hollow Prior.'
          : 'This sample is free. Join the Lantern Guild for €29 once and clear “' +
            nodes[nodes[chart.root].requires[0]].title +
            '” in the Atlas to play these 16 quests. Your decisions here carry into the final rescue.'}{' '}
        <Link href="/about">How to play and pricing</Link>
      </p>
      <h2>Quests of {chart.title.replace(/^The /, 'the ')}</h2>
      <ul className="realm-runes">
        {chart.quests.map(({ id }) => (
          <li key={id}>
            <QuestRune id={id} size={32} />
            <div>
              <strong>{nodes[id].title}</strong>
              <small>
                {id === chart.boss ? 'Boss · ' : ''}
                {nodes[id].skill}
              </small>
            </div>
          </li>
        ))}
      </ul>
      <Link className="gold" href={{ pathname: '/', query: { constellation: chart.root } }}>
        Explore this constellation
      </Link>
    </main>
  );
}
