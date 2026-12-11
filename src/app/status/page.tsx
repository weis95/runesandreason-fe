import { HealthStatus } from '@/components/health-status';
import { ApolloProvider } from '@/lib/apollo/apollo-provider';
export const metadata = { robots: { index: false, follow: false } };
export default function Status() {
  return (
    <main>
      <h1>Service status</h1>
      <ApolloProvider>
        <HealthStatus />
      </ApolloProvider>
    </main>
  );
}
