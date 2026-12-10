import { normalizeAddress } from '../../normalizeAddress';
import type { LabelAddressCopiedParams, LabelCopyScreen } from '../../types/label-events';
type Label = { title?: string | null; wallet?: { address: string; trackable?: boolean } | null };
export function getLabelAddressCopiedParams({ label, chain, actType, screen, isOwnWallet }: { label: Label; chain: string | null; actType: string; screen: LabelCopyScreen; isOwnWallet: boolean }): LabelAddressCopiedParams | null {
  if (!label.wallet || label.wallet.trackable === true || isOwnWallet) return null;
  return { address: normalizeAddress(label.wallet.address), chain, label_title: label.title ?? null, act_type: actType, screen, platform: 'extension' };
}
