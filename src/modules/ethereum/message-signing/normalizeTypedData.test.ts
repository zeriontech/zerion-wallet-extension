import { ethers } from 'ethers';
import type { TypedData } from './TypedData';
import { normalizeTypedData } from './normalizeTypedData';
import { sanitizeTypedDataRaw } from './prepareTypedData';
import { signTypedData } from './signTypedData';

const signer = new ethers.Wallet(`0x${'01'.repeat(32)}`);
const HOLDER = '0x3083A9c26582C01Ec075373A8327016A15c1269B';
const SPENDER = '0x1111111254eeb25477b68fb85ed929f73a960582';

const DAI_TYPES = {
  EIP712Domain: [
    { name: 'name', type: 'string' },
    { name: 'version', type: 'string' },
    { name: 'chainId', type: 'uint256' },
    { name: 'verifyingContract', type: 'address' },
  ],
  Permit: [
    { name: 'holder', type: 'address' },
    { name: 'spender', type: 'address' },
    { name: 'nonce', type: 'uint256' },
    { name: 'expiry', type: 'uint256' },
    { name: 'allowed', type: 'bool' },
  ],
};

function daiPermit(allowed: unknown, message: Record<string, unknown> = {}): TypedData {
  return {
    types: DAI_TYPES,
    domain: {
      name: 'Dai Stablecoin',
      version: '1',
      chainId: 1,
      verifyingContract: '0x6B175474E89094C44Da98b954EedeAC495271d0F',
    },
    primaryType: 'Permit',
    message: { holder: HOLDER, spender: SPENDER, nonce: 0, expiry: 0, allowed, ...message },
  };
}

function valueOf(type: string, value: unknown): TypedData {
  return {
    types: { Test: [{ name: 'value', type }] },
    domain: { name: 'Test' },
    primaryType: 'Test',
    message: { value },
  };
}
const normalizeValue = (type: string, value: unknown) =>
  normalizeTypedData(valueOf(type, value)).message.value;

describe('normalizeTypedData', () => {
  test.each([
    [true, true],
    [false, false],
    ['true', true],
    ['false', false],
    [1, true],
    [0, false],
  ])('DAI permit with allowed %j shows and signs %s', async (allowed, expected) => {
    const raw = sanitizeTypedDataRaw(daiPermit(allowed));
    expect(JSON.parse(raw).message.allowed).toBe(expected);

    const signature = await signTypedData(daiPermit(allowed), signer);
    const { domain, message } = daiPermit(expected);
    expect(await signTypedData(raw, signer)).toBe(signature);
    expect(ethers.verifyTypedData(domain, { Permit: DAI_TYPES.Permit }, message, signature)).toBe(
      signer.address,
    );
  });

  test.each(['False', 'no', '', '0', 2, null, undefined, {}, []])(
    'bool %j is refused',
    async (allowed) => {
      expect(() => sanitizeTypedDataRaw(daiPermit(allowed))).toThrow('allowed');
      await expect(signTypedData(daiPermit(allowed), signer)).rejects.toThrow('allowed');
    },
  );

  test('a well-formed payload is unchanged', () => {
    const permit = daiPermit(true);
    expect(JSON.stringify(normalizeTypedData(permit))).toBe(JSON.stringify(permit));
  });

  test.each([
    ['uint256', 5, 5],
    ['uint256', '5', '5'],
    ['uint256', '0x05', '0x05'],
    ['uint256', ' 5 ', '5'],
    ['uint256', String(2n ** 256n - 1n), String(2n ** 256n - 1n)],
    ['int8', '-128', '-128'],
    ['bytes', '0x', '0x'],
    ['bytes4', '0xA9059cbb', '0xA9059cbb'],
    ['address', SPENDER, SPENDER],
    ['address', HOLDER.slice(2), HOLDER],
    ['string', ' any text ', ' any text '],
    ['uint8[]', [1, ' 2'], [1, '2']],
    ['bool[2]', ['false', true], [false, true]],
  ])('%s %j becomes %j', (type, value, expected) => {
    expect(normalizeValue(type, value)).toEqual(expected);
  });

  test.each([
    ['uint8', 256],
    ['uint8', -1],
    ['int8', 128],
    ['uint256', '1e18'],
    ['uint256', '5x'],
    ['uint256', '\u200b5'],
    ['uint256', '0b11'],
    ['uint256', ''],
    ['uint256', 1.5],
    ['uint256', 2 ** 60],
    ['uint256', true],
    ['uint256', null],
    ['bytes4', '0xa9059c'],
    ['bytes', '0xabc'],
    ['bytes', 'text'],
    ['address', '0x1234'],
    ['address', 'vitalik.eth'],
    ['address', '0x3083a9c26582C01Ec075373A8327016A15c1269B'],
    ['string', 5],
    ['uint8[]', 'text'],
    ['uint8[2]', [1]],
  ])('%s %j is refused', (type, value) => {
    expect(() => normalizeValue(type, value)).toThrow('value');
  });

  test('values that are not signed are removed, at any depth', () => {
    const result = normalizeTypedData({
      types: {
        Order: [{ name: 'item', type: 'Item' }],
        Item: [{ name: 'id', type: 'uint256' }],
      },
      domain: { name: 'Test' },
      primaryType: 'Order',
      message: { note: 'Free gift', item: { id: 1, label: 'Free gift' } },
    });
    expect(result.message).toEqual({ item: { id: 1 } });
  });

  test('the primary type is the one that is signed', () => {
    const result = normalizeTypedData({
      types: {
        Real: [{ name: 'a', type: 'string' }],
        Wrapper: [{ name: 'real', type: 'Real' }],
      },
      domain: { name: 'Test' },
      primaryType: 'Claimed',
      message: { a: 'a' },
    });
    expect(result.primaryType).toBe('Real');
    expect(normalizeTypedData(result)).toEqual(result);
  });

  test('refuses payloads whose signed type is unclear', () => {
    expect(() => normalizeTypedData({ ...daiPermit(true), primaryType: 'Other' })).toThrow('type');
  });

  test.each([
    [{ chainId: '0b1' }, 'chainId'],
    [{ verifyingContract: '0x12' }, 'verifyingContract'],
    [{ note: 'Free gift' }, 'note'],
  ])('refuses the domain %j', (domain, field) => {
    expect(() =>
      normalizeTypedData({ ...daiPermit(true), domain } as unknown as TypedData),
    ).toThrow(field);
  });
});
