import { useQuery } from '@tanstack/react-query';
import { useCurrency } from 'src/modules/currency/useCurrency';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import { getNetworksStore } from 'src/modules/networks/networks-store.client';
import { normalizeChainId } from 'src/shared/normalizeChainId';
import { NetworkId } from 'src/modules/networks/NetworkId';
import { getPreferences } from 'src/ui/features/preferences/usePreferences';
import { interpretTransactions } from './interpret';
export async function interpretTxBasedOnEligibility({ address, transactions, currency, origin }: { address: string; transactions: MultichainTransaction[]; eligibilityQueryData: boolean | undefined; eligibilityQueryStatus: 'error' | 'success' | 'loading'; currency: string; origin: string }) { const first = transactions[0]; if (!first) return null; const store = await getNetworksStore(); const network = first.evm ? (await store.loadNetworksByChainId(normalizeChainId(first.evm.chainId))).getNetworkById(normalizeChainId(first.evm.chainId)) : await store.fetchNetworkById(NetworkId.Solana); if (!network?.flags.supportsSimulations) return null; const preferences = await getPreferences(); const source = preferences?.testnetMode?.on ? 'testnet' : 'mainnet'; return interpretTransactions({ address, chain: network.id, transactions, currency, origin }, { source }); }
export function useInterpretTxBasedOnEligibility({ address, transactions, eligibilityQuery, origin }: { address: string; transactions: MultichainTransaction[]; eligibilityQuery: any; origin: string }) { const { currency } = useCurrency(); return useQuery({ queryKey: ['interpretSignature', address, currency, transactions, origin, eligibilityQuery.data?.data.eligible, eligibilityQuery.status], queryFn: () => interpretTxBasedOnEligibility({ address, transactions, eligibilityQueryData: eligibilityQuery.data?.data.eligible, eligibilityQueryStatus: eligibilityQuery.status, currency, origin }) }); }
