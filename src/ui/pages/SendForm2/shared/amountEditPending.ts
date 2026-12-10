export function isAmountEditPending(draft: string | null, debounced: string | undefined): boolean {
  return draft !== null && draft !== (debounced ?? '');
}
