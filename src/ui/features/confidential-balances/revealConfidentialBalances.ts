import { INTERNAL_ORIGIN } from 'src/background/constants';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import type { NetworksSource } from 'src/modules/zerion-api/shared';
import type { Permit } from 'src/modules/zerion-api/requests/wallet-prepare-permits';
import type { StoredPermit } from 'src/shared/types/ConfidentialPermit';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import { walletPort } from 'src/ui/shared/channels';
import { devMenuStore } from 'src/ui/features/dev-menu/store';
import { createFakePermits } from './fakePermits';
import { signPermitBatch, type PermitSigner } from './signPermitBatch';
import { invalidateConfidentialPermits } from './useConfidentialPermits';
import { trackConfidentialEvent } from './analytics';
export const CONFIDENTIAL_CLIENT_SCOPE = 'Confidential Balances';
export async function preparePermits(address: string, source: NetworksSource): Promise<Permit[]> {
  if (devMenuStore.getState().confidentialPermitsOverride === 'fake') return createFakePermits(address);
  return (await ZerionAPI.walletPreparePermits({ address }, { source }))?.data?.permits ?? [];
}
export { PermitSigningError, type PermitSigner } from './signPermitBatch';
export const CONFIDENTIAL_TYPED_DATA_CONTEXT = { initiator: INTERNAL_ORIGIN, clientScope: CONFIDENTIAL_CLIENT_SCOPE };
export const signWithBackground: PermitSigner = (typedData: TypedData) => walletPort.request<'signTypedData_v4', { typedData: TypedData; typedDataContext: typeof CONFIDENTIAL_TYPED_DATA_CONTEXT }, string>('signTypedData_v4', { typedData, typedDataContext: CONFIDENTIAL_TYPED_DATA_CONTEXT });
export function createLedgerPermitSigner(address: string, signOnDevice: (typedData: TypedData) => Promise<string>): PermitSigner {
  return async (typedData) => {
    const signature = await signOnDevice(typedData);
    void walletPort.request('registerTypedDataSign', { typedData, address, ...CONFIDENTIAL_TYPED_DATA_CONTEXT }).catch(() => null);
    return signature;
  };
}
export async function signPermits(address: string, permits: Permit[], { sign = signWithBackground, onStep }: { sign?: PermitSigner; onStep?: (index: number) => void } = {}): Promise<StoredPermit[]> {
  const stored = await signPermitBatch(address, permits, sign, {
    onStep,
    onSigned: (index, permit) => trackConfidentialEvent({ name: 'permitSigned', params: { chain: permit.chain, index } }),
  });
  await walletPort.request('setConfidentialPermits', { address, permits: stored });
  await invalidateConfidentialPermits();
  return stored;
}
