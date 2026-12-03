import { applyDappMaxFee } from './applyDappMaxFee';

describe('applyDappMaxFee', () => {
  // `applyConfiguration` returns an immer-frozen transaction; assigning to it
  // used to throw "Cannot assign to read only property 'maxFeePerGas'".
  test('raises maxFeePerGas on a frozen transaction without mutating it', () => {
    const tx = Object.freeze({ maxFeePerGas: '0x1', maxPriorityFeePerGas: '0x1' });
    const result = applyDappMaxFee(tx, '0x2', 'fast');
    expect(result).not.toBe(tx);
    expect(Number(result.maxFeePerGas)).toBe(2);
    expect(tx.maxFeePerGas).toBe('0x1');
  });

  test('keeps the configured max fee when it is already higher', () => {
    const tx = { maxFeePerGas: '0x5' };
    expect(applyDappMaxFee(tx, '0x2', 'fast')).toBe(tx);
  });

  test('ignores the dapp max fee for a custom speed', () => {
    const tx = { maxFeePerGas: '0x1' };
    expect(applyDappMaxFee(tx, '0x2', 'custom')).toBe(tx);
  });
});
