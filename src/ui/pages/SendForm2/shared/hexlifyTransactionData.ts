import { hexlify, isHexString, toUtf8Bytes } from 'ethers';

export function hexlifyTransactionData(value: string): string {
  return isHexString(value) ? value : hexlify(toUtf8Bytes(value));
}
