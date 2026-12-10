import type { Fungible } from 'src/modules/zerion-api/types/Fungible';
import type { TrackedSwapAsset } from 'src/shared/types/QuoteErrorContext';
export function getTrackedSwapAsset(fungible: Fungible | null | undefined, id: string | null | undefined, chain: string | null | undefined, currency: string): TrackedSwapAsset | undefined {
  if (!fungible || fungible.id !== id) return;
  const result: TrackedSwapAsset = { name: fungible.name, address: chain ? fungible.implementations[chain]?.address ?? null : null };
  if (currency.toLowerCase() === 'usd') Object.assign(result, { usdPrice: fungible.meta.price, usdMarketCap: fungible.meta.marketCap, usdFdv: fungible.meta.fullyDilutedValuation });
  return result;
}
