import BigNumber from 'bignumber.js';
import type { NftPosition } from 'src/modules/zerion-api/requests/wallet-get-nft-positions';

export function isErc721(position: NftPosition | null): boolean {
  return position?.nft.interface === 'ERC721';
}

export function isNftAmountEditable(position: NftPosition | null): boolean {
  const quantity = position?.amount.quantity;
  return quantity != null && !isErc721(position) && new BigNumber(quantity).gt(1);
}

export function isPositiveIntegerAmount(value: string | null | undefined): value is string {
  return Boolean(value && /^\d+$/.test(value) && /[1-9]/.test(value));
}

export function resolveNftRequestAmount(value: string | undefined, editable: boolean): string | null {
  if (!editable) return '1';
  return isPositiveIntegerAmount(value) ? new BigNumber(value).toFixed(0) : null;
}
