import { isObj } from 'src/shared/isObj';
import { omit } from 'src/shared/omit';
import { normalizeTypedData } from './normalizeTypedData';
import type { TypedData } from './TypedData';

function isTypedData(data: Partial<TypedData>): data is TypedData {
  return Boolean(data.domain && data.message && data.types);
}

export function isPermit({ message }: TypedData) {
  return Boolean(message.spender);
}

export function toTypedData(data: string | Partial<TypedData>): TypedData {
  if (typeof data === 'string') {
    try {
      const typedData = JSON.parse(data) as TypedData;
      return typedData;
    } catch (e) {
      throw new Error('Failed to parse typedData input');
    }
  } else {
    if (!isTypedData(data)) {
      throw new Error('typedData input object is incomplete');
    } else {
      return data;
    }
  }
}

export function prepareTypedData(data: string | Partial<TypedData>): TypedData {
  const typedData = toTypedData(data);
  return {
    ...typedData,
    // We need to remove "EIP712Domain" property from the "types" object
    // because ethers computes it automatically and crashes if we leave it
    // https://github.com/ethers-io/ethers.js/issues/687#issuecomment-714069471
    types: omit(typedData.types, ['EIP712Domain']),
  };
}

/**
 * Prepares a payload received from a site for the approval window: what is
 * shown and checked there is what gets signed. Throws when a value does not
 * match its declared type.
 */
export function sanitizeTypedDataRaw(data: string | Partial<TypedData>): string {
  let typedData: TypedData;
  try {
    typedData = toTypedData(data);
  } catch {
    // Payloads that are not typed data pass through unchanged so that
    // downstream validation reports the error to the user as before
    return typeof data === 'string' ? data : JSON.stringify(data);
  }
  if (!isObj(typedData) || !isTypedData(typedData)) {
    return typeof data === 'string' ? data : JSON.stringify(data);
  }
  return JSON.stringify(normalizeTypedData(typedData));
}
