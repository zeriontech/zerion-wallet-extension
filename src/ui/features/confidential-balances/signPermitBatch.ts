import type { Permit } from 'src/modules/zerion-api/requests/wallet-prepare-permits';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import { prepareTypedDataForSigning } from 'src/modules/ethereum/message-signing/prepareTypedDataForSigning';
import { toStoredPermit } from 'src/shared/confidential-balances/permits';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { StoredPermit } from 'src/shared/types/ConfidentialPermit';
import { validatePermitPayload } from './permitPayload';

export type PermitSigner = (typedData: TypedData) => Promise<string>;
export class PermitSigningError extends Error {
  name = 'PermitSigningError';
  constructor(public index: number, public cause: unknown) { super(cause instanceof Error ? cause.message : String(cause)); }
}
export async function signPermitBatch(
  address: string,
  permits: Permit[],
  sign: PermitSigner,
  callbacks: { onStep?: (index: number) => void; onSigned?: (index: number, permit: Permit) => void } = {},
): Promise<StoredPermit[]> {
  permits.forEach((permit, index) => {
    try { validatePermitPayload(permit); } catch (error) { throw new PermitSigningError(index, error); }
  });
  const result: StoredPermit[] = [];
  for (let index = 0; index < permits.length; index += 1) {
    const permit = permits[index];
    callbacks.onStep?.(index);
    try {
      const signature = await sign(prepareTypedDataForSigning(permit.eip712));
      result.push(toStoredPermit(normalizeAddress(address), permit, signature));
    } catch (error) { throw new PermitSigningError(index, error); }
    callbacks.onSigned?.(index, permit);
  }
  return result;
}
export type SigningStepState = 'signed' | 'signing' | 'pending';
export function getSigningStepState(index: number, currentIndex: number): SigningStepState {
  return index < currentIndex ? 'signed' : index === currentIndex ? 'signing' : 'pending';
}
