import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SessionExpired } from 'src/shared/errors/errors';
import { accountPublicRPCPort } from 'src/ui/shared/channels';
import { VerifyUser } from './VerifyUser';

export function WithPasswordSession({ text, children }: React.PropsWithChildren<{ text?: React.ReactNode }>) {
  const { data } = useQuery({
    queryKey: ['passwordSessionData'],
    queryFn: async () => ({
      hasActivePasswordSession: await accountPublicRPCPort.request('hasActivePasswordSession'),
      isPendingNewUser: await accountPublicRPCPort.request('isPendingNewUser'),
    }),
    suspense: true,
    useErrorBoundary: true,
  });
  const [verified, setVerified] = useState(false);
  if (!data) return null;
  if (!data.hasActivePasswordSession && data.isPendingNewUser) throw new SessionExpired();
  if (!data.hasActivePasswordSession && !verified) return <VerifyUser text={text} onSuccess={() => setVerified(true)} />;
  return children as JSX.Element;
}
