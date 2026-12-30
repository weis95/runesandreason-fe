'use client';

import { useEffect, useState } from 'react';

export function HealthStatus() {
  const [service, setService] = useState<string | null>();
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let active = true;
    async function check() {
      try {
        const response = await fetch('/api/health', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (active)
          setService(
            data?.status === 'ok' && typeof data.service === 'string' ? data.service : null,
          );
      } catch {
        if (active) setService(null);
      } finally {
        clearTimeout(timeout);
      }
    }
    void check();
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);
  return (
    <p
      role="status"
      className={
        service
          ? 'text-green-700 dark:text-green-400'
          : service === null
            ? 'text-red-600'
            : 'text-zinc-500'
      }
    >
      {service === undefined
        ? 'Checking API…'
        : service
          ? service + ': ok'
          : 'API unreachable. Reload to try again.'}
    </p>
  );
}
