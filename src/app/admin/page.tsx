import { AdminConsole } from '@/components/admin-console';
import type { Metadata } from 'next';

// Each response must use the script nonce generated for this request.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Owner console | Rune & Reason',
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminPage() {
  return <AdminConsole />;
}
