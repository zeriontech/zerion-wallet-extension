import { ellipsis } from 'src/shared/typography';
export function truncateAddress(address: string, padding = 6) {
  return `${address.slice(0, address.startsWith('0x') ? padding + 2 : padding)}${ellipsis}${address.slice(-padding)}`;
}
