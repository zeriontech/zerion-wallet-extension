import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCurrentUser } from 'src/shared/getCurrentUser';
export function SessionExpired({ onRestart }: { onRestart: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ['getCurrentUser'],
    queryFn: async () => (await getCurrentUser()) || null,
    suspense: false,
    refetchOnWindowFocus: false,
  });
  if (isLoading) return null;
  return (
    <section>
      <h1>Session expired</h1>
      {data ? null : (
        <>
          <p>Try creating or importing another wallet</p>
          <button type="button" onClick={onRestart}>
            Restart
          </button>
        </>
      )}
    </section>
  );
}
