export const HIDDEN_FUNGIBLE_IDS_LIMIT = 500;
export const normalizeHiddenFungibleIds = (ids: readonly string[] | null | undefined): string[] => [...new Set((ids ?? []).filter(Boolean))].sort();
export function withNormalizedHiddenFungibleIds<T extends { hiddenFungibleIds?: string[] }>(params: T): Omit<T, 'hiddenFungibleIds'> & { hiddenFungibleIds?: string[] } {
  const { hiddenFungibleIds, ...rest } = params, ids = normalizeHiddenFungibleIds(hiddenFungibleIds);
  return ids.length ? { ...rest, hiddenFungibleIds: ids } : rest;
}
export function appendHiddenFungibleIds(searchParams: URLSearchParams, ids: readonly string[] | null | undefined) { for (const id of normalizeHiddenFungibleIds(ids)) searchParams.append('hiddenFungibleIds', id); return searchParams; }
