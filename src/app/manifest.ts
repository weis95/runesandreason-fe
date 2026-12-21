import { atlasDescription } from '@/lib/public-metadata';
import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Rune & Reason',
    short_name: 'Rune & Reason',
    description: atlasDescription,
    start_url: '/',
    display: 'browser',
    background_color: '#101315',
    theme_color: '#171c20',
    icons: [192, 512].map((size) => ({
      src: '/icons/atlas-' + size + '.png',
      sizes: size + 'x' + size,
      type: 'image/png',
    })),
  };
}
