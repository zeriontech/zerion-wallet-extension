import type { SerializableTransactionResponse } from 'src/modules/ethereum/types/TransactionResponsePlain';
import { NetworkId } from 'src/modules/networks/NetworkId';
import type { TransactionContextParams } from 'src/shared/types/SignatureContextParams';

export interface SignedTransactionFeeParams {
  fee_speed?: NonNullable<TransactionContextParams['feeSpeed']>;
  max_fee_per_gas: string | null;
  max_priority_fee_per_gas: string | null;
  fee_block: number | null;
  fee_source: string | null;
  fee_formula_version: string | null;
}

function toWeiString(value: string | number | null | undefined): string | null {
  if (value == null || value === '') {
    return null;
  }
  try {
    const wei = typeof value === 'number' ? BigInt(Math.round(value)) : BigInt(value);
    return wei > BigInt(0) ? wei.toString() : null;
  } catch {
    return null;
  }
}

/**
 * The six fee fields for `signed_transaction` (WLT-2749). Ethereum only; the
 * max fees describe what the wallet handed to the network. Fee provenance
 * comes from the displayed quote only. `signedEvm` is null on failures.
 */
export function getSignedTransactionFeeParams({
  chain,
  context,
  signedEvm,
}: {
  chain: string;
  context: TransactionContextParams;
  signedEvm: SerializableTransactionResponse | null;
}): SignedTransactionFeeParams | Record<string, never> {
  if (chain !== NetworkId.Ethereum) {
    return {};
  }
  const feeSpeed = context.feeSpeed ?? null;
  const hasAnswerSpeed = feeSpeed === 'fast' || feeSpeed === 'average';
  return {
    ...(feeSpeed ? { fee_speed: feeSpeed } : {}),
    max_fee_per_gas: toWeiString(signedEvm?.maxFeePerGas),
    max_priority_fee_per_gas: toWeiString(signedEvm?.maxPriorityFeePerGas),
    fee_block: hasAnswerSpeed ? (context.feeBlock ?? null) : null,
    fee_source: hasAnswerSpeed ? (context.feeSource ?? null) : null,
    fee_formula_version: hasAnswerSpeed ? (context.feeFormulaVersion ?? null) : null,
  };
}
