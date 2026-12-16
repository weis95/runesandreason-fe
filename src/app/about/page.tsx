import { StructuredData } from '@/components/structured-data';
import { nodes } from '@/lib/atlas';
import { constellationPages } from '@/lib/constellation-pages';
import { brand, publicMetadata } from '@/lib/public-metadata';
import { siteOrigin } from '@/lib/site-origin';
import Image from 'next/image';
import Link from 'next/link';

export const metadata = publicMetadata(
  'How to play and Lantern Guild pricing',
  'Play eight free AI quests as a guest. See how progress works and what a one-time €29 Lantern Guild membership adds across six more constellations.',
  '/about',
  'about',
);

export default function AboutPage() {
  const guild = constellationPages.filter(({ chart }) => chart.root !== 0);
  return (
    <main className="shell constellation-guide about-guide">
      <StructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          name: 'About ' + brand,
          url: siteOrigin + '/about',
          image: siteOrigin + '/share/about.jpg',
          about: {
            '@type': 'VideoGame',
            name: brand,
            url: siteOrigin,
            gamePlatform: 'Web browser',
            genre: 'Educational puzzle game',
            inLanguage: 'en',
          },
        }}
      />
      <Link href="/">← Return to the observatory</Link>
      <h1>About Rune &amp; Reason</h1>
      <figure>
        <Image
          src="/art/observatory.jpg"
          width={1200}
          height={500}
          sizes="(max-width: 800px) 100vw, 800px"
          alt="The dark fantasy observatory of Rune & Reason"
        />
      </figure>
      <div className="about-reading">
        <h2>The seventh bell</h2>
        <p>
          The bell sounds over black water. The ferryman loosens his rope. Somewhere in the
          observatory, an oracle has promised him a safe crossing. You have one question before he
          leaves: which book did the oracle read?
        </p>
        <p>
          That question begins the Inference Atlas. Follow the prophecy back through the archive,
          choose which records the oracle can see, and face the Hollow Prior with the evidence you
          trust.
        </p>
        <h2>What you learn</h2>
        <p>
          Rune &amp; Reason teaches how AI systems work through playable investigations. When you
          choose the inscriptions that fit inside a wax circle, you are working with a context
          window. When you change the ferryman’s source and observe his answer, you are testing
          retrieval. Each quest connects a decision in the story to a technical idea you can use
          outside it. No coding experience is required.
        </p>
        <h2>Begin in the Inference Atlas</h2>
        <p>
          All eight Atlas quests are free, including the boss encounter. Your browser saves guest
          progress on this device. You can create a free account to carry that progress between
          devices and earn your Inference Seal.
        </p>
        <Link className="gold" href="/?constellation=0">
          Enter the Inference Atlas
        </Link>
        <h2>Guild membership · €29 once</h2>
        <p>
          The guild adds 96 quests across six constellations. Each has its own boss. Membership is a
          single payment. As a member, you can start each path as soon as you clear its gateway in
          the Atlas. Gateway quests you cleared before joining count too.
        </p>
        <ul className="about-paths">
          {guild.map(({ chart, slug }) => (
            <li key={slug}>
              <Link href={`/constellations/${slug}`}>
                <strong>{chart.title}</strong>
              </Link>
              <p>{chart.summary}</p>
              <small>Gateway quest · {nodes[nodes[chart.root].requires[0]].title}</small>
            </li>
          ))}
        </ul>
        <h2>Contact support</h2>
        <a href="mailto:support@runeandreason.com">support@runeandreason.com</a>
        <small className="mt-8 block text-xs leading-relaxed text-(--muted)">
          runeandreason.com © {new Date().getFullYear()}
          <br />a RXW Lab project.
        </small>
      </div>
    </main>
  );
}
