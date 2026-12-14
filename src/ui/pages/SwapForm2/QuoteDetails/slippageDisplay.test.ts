import type { Quote2 } from 'src/shared/types/Quote';
import type { SwapFormState2 } from '../types';
import { getAppliedSlippage, getSlippageDisplay } from './slippageDisplay';

const baseFormState: SwapFormState2 = {
  inputChain: 'ethereum',
  inputFungibleId: 'eth',
  outputChain: 'ethereum',
  outputFungibleId: 'usdc',
};

function quote(fields: Partial<Quote2>): Quote2 {
  return { autoSlippage: null, finalSlippage: null, ...fields } as Quote2;
}

describe('getAppliedSlippage', () => {
  test('prefers the v3 slippage field', () => {
    expect(getAppliedSlippage(quote({ slippage: 2, finalSlippage: 0.5 }))).toBe(2);
  });

  test('falls back to the v2 finalSlippage field', () => {
    expect(getAppliedSlippage(quote({ finalSlippage: 0.5 }))).toBe(0.5);
  });

  test('returns null when the quote carries no slippage', () => {
    expect(getAppliedSlippage(null)).toBeNull();
    expect(getAppliedSlippage(quote({}))).toBeNull();
  });
});

describe('getSlippageDisplay', () => {
  test('auto mode shows the slippage the v3 quote reports', () => {
    expect(getSlippageDisplay(baseFormState, quote({ slippage: 2 }))).toBe('Auto \u00b7 2%');
  });

  test('auto mode falls back to the v2 field', () => {
    expect(getSlippageDisplay(baseFormState, quote({ finalSlippage: 0.5 }))).toBe(
      'Auto \u00b7 0.5%',
    );
  });

  test('auto mode without a quote value shows just Auto', () => {
    expect(getSlippageDisplay(baseFormState, quote({}))).toBe('Auto');
    expect(getSlippageDisplay(baseFormState, null)).toBe('Auto');
  });

  test('explicit auto behaves like unset slippage', () => {
    expect(getSlippageDisplay({ ...baseFormState, slippage: 'auto' }, quote({ slippage: 1 }))).toBe(
      'Auto \u00b7 1%',
    );
  });

  test('manual mode shows the configured percent and ignores the quote', () => {
    expect(
      getSlippageDisplay({ ...baseFormState, slippage: '0.005' }, quote({ slippage: 2 })),
    ).toBe('0.5%');
  });
});
