import { HIDDEN_FUNGIBLE_IDS_LIMIT } from 'src/modules/zerion-api/shared/hiddenFungibleIds';
export { normalizeHiddenFungibleIds } from 'src/modules/zerion-api/shared/hiddenFungibleIds';
export function addHiddenFungibleId(ids: readonly string[], id: string): string[] | null {
  if (!id || ids.includes(id)) return [...ids];
  return ids.length < HIDDEN_FUNGIBLE_IDS_LIMIT ? [...ids, id] : null;
}
export function removeHiddenFungibleId(ids: readonly string[], id: string): string[] { return ids.filter((value) => value !== id); }
export function canHideMoreFungibles(ids: readonly string[]) { return ids.length < HIDDEN_FUNGIBLE_IDS_LIMIT; }
