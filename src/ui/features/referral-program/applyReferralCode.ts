import { getReferralSignerAddresses } from 'src/modules/referral-program/getReferralSignerAddresses';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { walletPort } from 'src/ui/shared/channels';
import type { WalletGroup } from 'src/shared/types/WalletGroup';
type WalletMeta = { address: string; membership: { referrer: unknown | null; referralCode: string | null } };
const referralApi = ZerionAPI as typeof ZerionAPI & { getWalletsMeta(input: { identifiers: string[] }): Promise<{ data: WalletMeta[] | null }> };
export async function applyReferralCodeToAllWallets(referralCode: string) {
  const groups = await walletPort.request<'uiGetWalletGroups', undefined, WalletGroup[]>('uiGetWalletGroups');
  const addresses = getReferralSignerAddresses(groups);
  const meta = addresses.length ? (await referralApi.getWalletsMeta({ identifiers: addresses })).data : [];
  const eligibleAddresses = (meta ?? []).filter(({ membership }) => membership.referrer === null && membership.referralCode !== referralCode).map(({ address }) => address);
  return walletPort.request('uiApplyReferralCodeToAllWallets', { referralCode, eligibleAddresses });
}
