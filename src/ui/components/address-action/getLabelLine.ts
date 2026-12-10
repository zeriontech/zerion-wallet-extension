import type { ActionLabel } from 'src/modules/zerion-api/requests/wallet-get-actions';
export const RECIPIENT_FALLBACK_CAPTION = 'Recipient';
export type LabelLine =
  | { kind: 'application-contract' }
  | { kind: 'application-wallet'; caption: string | null; address: string }
  | { kind: 'address'; caption: string; address: string; name: string | null };
export function getLabelLine(label: ActionLabel | null | undefined): LabelLine | null {
  if (!label) return null;
  if (!label.wallet) return label.contract ? { kind: 'application-contract' } : null;
  if (label.title === 'application')
    return label.contract
      ? { kind: 'application-contract' }
      : {
          kind: 'application-wallet',
          caption: label.displayTitle ?? null,
          address: label.wallet.address,
        };
  return {
    kind: 'address',
    caption: label.displayTitle ?? RECIPIENT_FALLBACK_CAPTION,
    address: label.wallet.address,
    name: label.wallet.name ?? null,
  };
}
