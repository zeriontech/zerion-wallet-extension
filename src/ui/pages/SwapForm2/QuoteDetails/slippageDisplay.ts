import { createChain } from 'src/modules/networks/Chain';
import type { Quote2 } from 'src/shared/types/Quote';
import { getSlippageOptions } from 'src/ui/shared/forms/trading/getSlippageOptions';
import type { SwapFormState2 } from '../types';

/**
 * Slippage the quote actually applied, in percent.
 *
 * v3 reports it as `slippage`; `finalSlippage` is the v2 name and can still
 * appear in older payloads and fixtures.
 */
export function getAppliedSlippage(quote: Quote2 | null): number | null {
  return quote?.slippage ?? quote?.finalSlippage ?? null;
}

export function getSlippageDisplay(formState: SwapFormState2, quote: Quote2 | null): string {
  if (formState.slippage != null && formState.slippage !== 'auto') {
    const { slippagePercent } = getSlippageOptions({
      chain: createChain(formState.inputChain),
      userSlippage: Number(formState.slippage),
    });
    return `${slippagePercent}%`;
  }
  const appliedSlippage = getAppliedSlippage(quote);
  if (appliedSlippage != null) {
    return `Auto \u00b7 ${appliedSlippage}%`;
  }
  return 'Auto';
}
