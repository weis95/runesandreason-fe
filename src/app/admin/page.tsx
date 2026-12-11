import { AdminConsole } from '@/components/admin-console';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Owner console | Rune & Reason',
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminPage() {
  return <AdminConsole />;
}
