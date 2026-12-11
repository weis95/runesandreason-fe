'use client';

import { graphql } from '@/lib/graphql/generated';
import { useQuery } from '@apollo/client/react';

export const HealthQuery = graphql(`
  query Health {
    health {
      status
      service
      timestamp
    }
  }
`);

export function HealthStatus() {
  const { data, loading, error } = useQuery(HealthQuery);

  if (loading) return <p className="text-zinc-500">Checking API…</p>;
  if (error) return <p className="text-red-600">API unreachable: {error.message}</p>;

  return (
    <p className="text-green-700 dark:text-green-400">
      {data?.health.service}: {data?.health.status}
    </p>
  );
}
