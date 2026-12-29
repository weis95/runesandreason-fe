import { StructuredData } from '@/components/structured-data';
import { nodes } from '@/lib/atlas';
import { constellationPages } from '@/lib/constellation-pages';
import { brand, publicMetadata } from '@/lib/public-metadata';
import { siteOrigin } from '@/lib/site-origin';
import Image from 'next/image';
import Link from 'next/link';

export const metadata = publicMetadata(
  'How to play and Lantern Guild pricing',
  'Start with eight free AI quests. A one-time €29 Lantern Guild membership adds 96 quests, six bosses and a final rescue shaped by your decisions.',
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
          “My mother’s on that boat.” Mara grabs your sleeve. The ferryman hears the all-clear and
          loosens his rope. You can see the river rising. Catch the rope before he rows out.
        </p>
        <p>
          In the Inference Atlas, piece together the warning the bell should have given. Follow the
          false prophecy back through the archive, choose which records the oracle can see and face
          the Hollow Prior with the evidence you trust.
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
          Each Atlas attempt gives you three lives. If you lose them, you can retry immediately.
          Clear quests to earn five runes and wear up to three at once. Open Runes during a quest to
          change your selection. Foresight reveals a clue, Memory lets you compare readings, Echo
          undoes a move, Binding absorbs a strike and Doubt warns of a flawed plan.
        </p>
        <p>
          Every quest earns a mark. Finish without mistakes or a call for help for gold. One mistake
          still earns silver. Replay a finished quest to improve its mark or take the Keeper’s Vow
          and finish it without runes, notes, help or mistakes.
        </p>
        <p>
          The Hollow Prior attacks in three waves. Your first defense sets the size of the siege.
          The fires you light to hold him back change the evidence you can use at the gate.
        </p>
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
          The guild adds 96 quests across six constellations, including six boss fights. There is no
          subscription. As a member, you can start each path as soon as you clear its gateway in the
          Atlas. Gateway quests you cleared before joining count too.
        </p>
        <p>
          The seven bells sound the all-clear, but an eighth light is still burning. Name a boat and
          choose a keeper. Train a mirror to recognize unfamiliar voices, fit a warning on a wax
          seal or run a dispatch tower as the tide rises. Your runes travel with you.
        </p>
        <p>
          Guild experiments have free retries. Each boss has three stages and leaves you a choice of
          plans. Six cases connect pairs of quests across the map. The field journal records your
          decisions and the evidence behind them.
        </p>
        <p>
          After all 104 quests, take two boats into the final storm. Your plans change which calls
          the crew can verify and how much time you have. Rewind an order, change a plan or seek all
          three endings. You keep your stars and the endings you have already found.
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
