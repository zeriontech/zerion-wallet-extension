export interface SignedTransactionFeeParams { fee_speed?: 'fast' | 'average' | 'custom'; max_fee_per_gas: string | null; max_priority_fee_per_gas: string | null; fee_block: number | null; fee_source: string | null; fee_formula_version: string | null }
const wei = (value: string | number | null | undefined) => { try { const result = typeof value === 'number' ? BigInt(Math.round(value)) : BigInt(value || 0); return result > 0 ? result.toString() : null; } catch { return null; } };
export function getSignedTransactionFeeParams({ chain, context, signedEvm }: { chain: string; context: { feeSpeed?: 'fast' | 'average' | 'custom'; feeBlock?: number; feeSource?: string; feeFormulaVersion?: string }; signedEvm: { maxFeePerGas?: string | number | null; maxPriorityFeePerGas?: string | number | null } | null }) {
  if (chain !== 'ethereum') return {};
  const answered = context.feeSpeed === 'fast' || context.feeSpeed === 'average';
  return { ...(context.feeSpeed ? { fee_speed: context.feeSpeed } : {}), max_fee_per_gas: wei(signedEvm?.maxFeePerGas), max_priority_fee_per_gas: wei(signedEvm?.maxPriorityFeePerGas), fee_block: answered ? context.feeBlock ?? null : null, fee_source: answered ? context.feeSource ?? null : null, fee_formula_version: answered ? context.feeFormulaVersion ?? null : null };
}
