import { ethers } from 'ethers';
import { getSignedTypes } from './signedTypes';
import { signTypedData } from './signTypedData';
import type { TypedData } from './TypedData';

const signer = new ethers.Wallet(`0x${'01'.repeat(32)}`);
const domain = { name: 'Test', version: '1', chainId: 1 };
const A = [{ name: 'a', type: 'string' }];
const B = [{ name: 'b', type: 'string' }];
const message = { a: 'a', b: 'b' };

describe('getSignedTypes', () => {
  test.each<[string, Pick<TypedData, 'types' | 'primaryType'>, string]>([
    ['the declared type', { types: { A }, primaryType: 'A' }, 'A'],
    ['the declared type next to an unused one', { types: { A, B }, primaryType: 'A' }, 'A'],
    [
      'a type other than the declared one',
      { types: { B, Wrapper: [{ name: 'b', type: 'B' }] }, primaryType: 'A' },
      'B',
    ],
    [
      'the type when EIP712Domain is present',
      { types: { A, EIP712Domain: [] }, primaryType: 'A' },
      'A',
    ],
  ])('resolves %s, matching the actual signature', async (_name, payload, expected) => {
    const signed = getSignedTypes(payload);
    expect(signed?.primaryType).toBe(expected);
    const signature = await signTypedData({ domain, message, ...payload }, signer);
    const recovered = ethers.verifyTypedData(
      domain,
      { [expected]: payload.types[expected] },
      message,
      signature,
    );
    expect(recovered).toBe(signer.address);
  });

  test.each<[string, Pick<TypedData, 'types' | 'primaryType'>]>([
    ['the declared type is missing', { types: { B }, primaryType: 'A' }],
    ['there are no types', { types: {}, primaryType: 'A' }],
    ['no type is declared', { types: { A, B }, primaryType: undefined }],
  ])('returns null when %s, and signing fails too', async (_name, payload) => {
    expect(getSignedTypes(payload)).toBeNull();
    await expect(signTypedData({ domain, message, ...payload }, signer)).rejects.toThrow();
  });
});
