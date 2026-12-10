import { normalizeChainId } from '../../../shared/normalizeChainId';
const prefix = 'zerion-custom-network-';
export const toCustomNetworkId = (chainId: string) => `${prefix}${normalizeChainId(chainId)}`;
export const isCustomNetworkId = (id: string) => id.startsWith(prefix);
export function remapPinnedChains(pins: string[] | undefined, changes: Map<string, string>) { return pins?.length && changes.size ? [...new Set(pins.map((id) => changes.get(id) ?? id))] : pins; }
export function reorderPinnedChains(current: string[], visible: string[]) {
  const wanted = new Set(visible), indexes = current.flatMap((id, index) => wanted.has(id) ? [index] : []);
  if (indexes.length !== visible.length) return [...visible, ...current.filter((id) => !wanted.has(id))];
  const next = current.slice(); indexes.forEach((slot, index) => { next[slot] = visible[index]; }); return next;
}
