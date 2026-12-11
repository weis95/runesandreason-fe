import { AnalyticsConsent } from '@/components/analytics-consent';
import { atlasDescription } from '@/lib/public-metadata';
import { siteOrigin } from '@/lib/site-origin';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const viewport: Viewport = { themeColor: '#171c20' };
export const metadata: Metadata = {
  title: 'The Inference Atlas · Learn AI through dark fantasy quests | Rune & Reason',
  description: atlasDescription,
  applicationName: 'Rune & Reason',
  metadataBase: siteOrigin ? new URL(siteOrigin) : undefined,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <AnalyticsConsent />
      </body>
    </html>
  );
}
