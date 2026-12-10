import React, { useId } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { PublicUser } from 'src/shared/types/User';
import { accountPublicRPCPort } from 'src/ui/shared/channels';
import { zeroizeAfterSubmission } from 'src/ui/shared/zeroize-submission';
import { Button } from 'src/ui/ui-kit/Button';
import { Input } from 'src/ui/ui-kit/Input';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
export function VerifyUser({ text, style, buttonTitle = 'Unlock', onSuccess }: { text?: React.ReactNode; style?: React.CSSProperties; buttonTitle?: React.ReactNode; onSuccess: () => void }) {
  const { data: user, isLoading } = useQuery({ queryKey: ['account/getExistingUser'], queryFn: () => accountPublicRPCPort.request('getExistingUser'), useErrorBoundary: true });
  const login = useMutation({ mutationFn: ({ user, password }: { user: PublicUser; password: string }) => accountPublicRPCPort.request('login', { user, password }), onSuccess() { zeroizeAfterSubmission(); onSuccess(); } });
  const id = useId();
  if (isLoading) return null;
  return <VStack gap={32} style={{ flexGrow: 1, alignContent: 'stretch', alignItems: 'stretch', gridTemplateRows: 'auto 1fr' }}><VStack gap={4}><UIText kind="headline/h1">Enter Password</UIText><UIText kind="body/regular">{text}</UIText></VStack><form style={{ justifySelf: 'stretch', flexGrow: 1, display: 'flex', flexDirection: 'column', ...style }} onSubmit={(event) => { event.preventDefault(); const password = new FormData(event.currentTarget).get('password') as string | undefined; if (!password) return; if (!user) throw new Error('Cannot login: user not found'); login.mutate({ user, password }); }}><VStack gap={16} style={{ flexGrow: 1, gridTemplateRows: '1fr auto' }}><VStack gap={4}><Input id={id} autoFocus={true} type="password" name="password" placeholder="Enter password" required={true} />{login.error ? <UIText kind="caption/regular" color="var(--negative-500)">{(login.error as Error).message || 'unknown error'}</UIText> : null}</VStack><Button disabled={login.isLoading}>{login.isLoading ? 'Checking...' : buttonTitle}</Button></VStack></form></VStack>;
}
