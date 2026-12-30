import { HealthStatus } from '@/components/health-status';
export const metadata = { robots: { index: false, follow: false } };
export default function Status() {
  return (
    <main>
      <h1>Service status</h1>
      <HealthStatus />
    </main>
  );
}
