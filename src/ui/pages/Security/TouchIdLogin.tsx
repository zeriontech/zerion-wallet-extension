import React from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { PublicUser } from 'src/shared/types/User';
import { accountPublicRPCPort } from 'src/ui/shared/channels';
import { getPasskeyTitle, getPasswordWithPasskey } from './passkey';
export function TouchIdLogin({ user, onSuccess, style }: { user: PublicUser; onSuccess: () => void; style?: React.CSSProperties }) {
  const enabled = useQuery({ queryKey: ['account/getPasskeyEnabled'], queryFn: () => accountPublicRPCPort.request<'getPasskeyEnabled', undefined, boolean>('getPasskeyEnabled', undefined), useErrorBoundary: true });
  const login = useMutation({ mutationFn: async () => accountPublicRPCPort.request('login', { user, password: await getPasswordWithPasskey() }), onSuccess });
  if (!enabled.data) return null;
  const title = getPasskeyTitle();
  return <div style={style}><button autoFocus aria-label={`Login with ${title}`} title={`Unlock with ${title}`} disabled={login.isLoading} onClick={() => login.mutate()}>{login.isLoading ? 'Unlocking…' : title}</button>{login.error && <p>{(login.error as Error).message || 'unknown error'}</p>}</div>;
}
