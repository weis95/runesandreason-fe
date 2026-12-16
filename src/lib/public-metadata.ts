import type { Metadata } from 'next';
import { siteOrigin } from './site-origin';

export const brand = 'Rune & Reason';
export const atlasDescription =
  'Learn how AI works in a dark fantasy puzzle game. Trace a false prophecy, test evidence and play eight free quests in your browser. No coding required.';

export function publicMetadata(
  title: string,
  description: string,
  path: string,
  card: string,
): Metadata {
  const name = title + ' | ' + brand;
  const url = siteOrigin + path;
  const image = {
    url: siteOrigin + '/share/' + card + '.jpg',
    width: 1200,
    height: 630,
    alt: title + ' · ' + brand,
    type: 'image/jpeg',
  };
  return {
    title: name,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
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
