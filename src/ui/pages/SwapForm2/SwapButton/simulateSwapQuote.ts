import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import { isIntentQuote, type Quote2 } from 'src/shared/types/Quote';
import type { InterpretResponse } from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
import type { SignatureInterpretResponse } from 'src/modules/zerion-api/requests/wallet-simulate-signature';
import type { NetworksSource } from 'src/modules/zerion-api/shared';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { prepareTypedDataForSigning } from 'src/modules/ethereum/message-signing/prepareTypedDataForSigning';
import { interpretTxBasedOnEligibility } from 'src/ui/shared/requests/uiInterpretTransaction';

export type SimulationResult = InterpretResponse | SignatureInterpretResponse | null;

export function mergeSimulationResults(transactions: SimulationResult, signature: SignatureInterpretResponse | null): SimulationResult {
  if (!signature) return transactions;
  if (!transactions?.data) return signature;
  return {
    ...signature,
    data: {
      action: signature.data.action ?? transactions.data.action,
      warnings: [...(transactions.data.warnings ?? []), ...(signature.data.warnings ?? [])],
    },
  };
}

export async function simulateSwapQuote({ address, chain, quote, transactions, currency, origin, source }: {
  address: string;
  chain: string;
  quote: Quote2;
  transactions: MultichainTransaction[];
  currency: string;
  origin: string;
  source: NetworksSource;
}): Promise<SimulationResult> {
  const transactionResult = transactions.length ? await interpretTxBasedOnEligibility({
    address, transactions, eligibilityQueryData: false, eligibilityQueryStatus: 'success', currency, origin,
  }) : null;
  const intent = isIntentQuote(quote) ? quote.intentSwap.evm : null;
  if (!intent) return transactionResult;
  const signature = await ZerionAPI.walletSimulateSignature({
    address, chain, currency, domain: origin,
    signature: { typedData: prepareTypedDataForSigning(intent) },
  }, { source });
  return mergeSimulationResults(transactionResult, signature);
}
