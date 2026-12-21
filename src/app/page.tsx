import { Observatory } from '@/components/observatory';
import { StructuredData } from '@/components/structured-data';
import { atlasDescription, brand, publicMetadata } from '@/lib/public-metadata';
import { siteOrigin } from '@/lib/site-origin';
export const metadata = publicMetadata(
  'Learn AI through 104 fantasy quests',
  atlasDescription,
  '/',
  'atlas',
);
export default function Home() {
  return (
    <>
      <StructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: brand,
          url: siteOrigin,
          description: atlasDescription,
          inLanguage: 'en',
          image: siteOrigin + '/share/atlas.jpg',
          publisher: {
            '@type': 'Organization',
            name: brand,
            url: siteOrigin,
            logo: siteOrigin + '/icons/atlas-512.png',
          },
        }}
      />
      <Observatory />
    </>
  );
}
