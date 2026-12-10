export function getStepAddressActions<A>({ interpretationAction, fallbackApproveAction, fallbackSwapAction }: {
  interpretationAction: A | null;
  fallbackApproveAction: A | null;
  fallbackSwapAction: A;
}): { approve: A | null; swap: A } {
  return { approve: fallbackApproveAction, swap: interpretationAction ?? fallbackSwapAction };
}
