import type { AnyAddressAction } from 'src/modules/ethereum/transactions/addressAction';
export const hasEncryptedPositions = (positions: { encrypted?: boolean }[] | null | undefined) => Boolean(positions?.some(({ encrypted }) => encrypted));
export function getEncryptedPositions<T extends { encrypted?: boolean }>(positions: T[] | null | undefined): T[] { return positions?.filter(({ encrypted }) => encrypted) ?? []; }
export const hasEncryptedTransfers = (action: AnyAddressAction) => Boolean(
  (action as { content?: { transfers?: Array<{ amount?: { encrypted?: boolean } | null }> | null } }).content?.transfers?.some((transfer) => transfer.amount?.encrypted),
);
