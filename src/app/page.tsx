import { Observatory } from '@/components/observatory';
import { StructuredData } from '@/components/structured-data';
import { atlasDescription, brand, publicMetadata } from '@/lib/public-metadata';
import { siteOrigin } from '@/lib/site-origin';
export const metadata = publicMetadata(
  'Learn AI through quests · The Inference Atlas',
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
        }}
      />
      <Observatory />
    </>
  );
}
