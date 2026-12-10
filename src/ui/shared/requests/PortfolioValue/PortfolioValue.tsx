import React from 'react';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { useWalletPortfolio } from 'src/modules/zerion-api/hooks/useWalletPortfolio';
import { useHttpClientSource } from 'src/modules/zerion-api/hooks/useHttpClientSource';
export function PortfolioValue({ address, enabled = true, listIndex, staggerHyperliquid = false, render }: { address: string; enabled?: boolean; listIndex?: number; staggerHyperliquid?: boolean; render(value: ReturnType<typeof useWalletPortfolio>): JSX.Element }) { const { currency } = useCurrency(); const query = useWalletPortfolio({ addresses: [normalizeAddress(address)], currency }, { source: useHttpClientSource() }, { enabled, hyperliquidDelayMs: staggerHyperliquid ? (listIndex ?? 0) * 1000 : 0, ...(staggerHyperliquid ? { hyperliquidRefetchOnWindowFocus: false } : {}) }); return render(query); }
