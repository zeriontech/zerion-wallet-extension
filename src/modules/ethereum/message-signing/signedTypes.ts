import { TypedDataEncoder } from 'ethers';
import { omit } from 'src/shared/omit';
import type { TypedData } from './TypedData';
import { removeUnusedTypes } from './removeUnusedTypes';

export interface SignedTypes {
  /** The struct the signature covers */
  primaryType: string;
  /** Types used to encode that struct, without `EIP712Domain` */
  types: TypedData['types'];
}

/**
 * Resolves the type that signing will use, or null when the payload cannot be
 * signed. The signer works the root struct out from `types`, so the payload's
 * own `primaryType` is only a claim: the two can differ, and nothing shown to
 * the user may rely on that claim.
 */
export function getSignedTypes({
  types: allTypes,
  primaryType,
}: Pick<TypedData, 'types' | 'primaryType'>): SignedTypes | null {
  try {
    const types = removeUnusedTypes(omit(allTypes, ['EIP712Domain']), primaryType);
    return { types, primaryType: TypedDataEncoder.getPrimaryType(types) };
  } catch {
    return null;
  }
}
