import type { Chain } from 'src/modules/networks/Chain';

export function getSlippageOptions({ chain, userSlippage }: { chain: Chain; userSlippage: number | null }) {
  const selected = chain.toString() === 'ethereum'
    ? { default: 0.5, options: [0.2, 0.5] }
    : { default: 1, options: [0.5, 1] };
  const slippagePercent = userSlippage == null ? selected.default : userSlippage * 100;
  return { ...selected, slippage: slippagePercent / 100, slippagePercent };
}
