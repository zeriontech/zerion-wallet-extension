export function getEffectiveGasPrice(
  {
    gasPrice,
    maxFee,
    maxPriorityFee,
  }: { gasPrice?: number | null; maxFee?: number | null; maxPriorityFee?: number | null },
  baseFee?: number | null,
): number | null {
  if (maxFee != null || maxPriorityFee != null) {
    if (baseFee == null) return maxFee ?? null;
    const value = Math.min(maxFee ?? Infinity, baseFee + (maxPriorityFee ?? 0));
    return Number.isFinite(value) ? value : null;
  }
  return gasPrice ?? null;
}
