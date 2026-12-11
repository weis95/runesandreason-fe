import type { Metadata } from 'next';
import { siteOrigin } from './site-origin';

export const brand = 'Rune & Reason';
export const atlasDescription =
  'Learn how AI works through 104 interactive quests. Explore model training, context, retrieval, infrastructure, evaluation and agent security in seven constellations.';

export function publicMetadata(
  title: string,
  description: string,
  path: string,
  card: string,
): Metadata {
  const name = title + ' | ' + brand;
  const url = siteOrigin ? siteOrigin + path : undefined;
  const image = {
    url: (siteOrigin ?? '') + '/share/' + card + '.jpg',
    width: 1200,
    height: 630,
    alt: title + ' · ' + brand,
    type: 'image/jpeg',
  };
  return {
    title: name,
    description,
    alternates: url ? { canonical: url } : undefined,
    openGraph: {
      type: 'website',
      siteName: brand,
      locale: 'en_US',
      url,
      title: name,
      description,
      images: [image],
    },
    twitter: { card: 'summary_large_image', title: name, description, images: [image] },
  };
}
