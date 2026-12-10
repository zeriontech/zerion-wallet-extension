import { getAddress } from 'ethers';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { Permission } from 'src/shared/types/Permission';
import type { WalletGroup } from 'src/shared/types/WalletGroup';
import { walletPort } from '../channels';
export type ConnectedSiteItem = Permission & { origin: string; wallets: ExternallyOwnedAccount[] };
export async function getPermissionsWithWallets() { const [permissions, groups] = await Promise.all([walletPort.request('getOriginPermissions') as Promise<Record<string, Permission>>, walletPort.request('uiGetWalletGroups') as Promise<WalletGroup[] | null>]); if (!groups) return null; const wallets = new Map(groups.flatMap((group) => group.walletContainer.wallets).map((wallet) => [normalizeAddress(wallet.address), wallet])); return Object.entries(permissions).map(([origin, permission]) => ({ ...permission, origin, wallets: permission.addresses.map((address) => wallets.get(address) ?? { address: isEthereumAddress(address) ? getAddress(address) : address, name: null }) })); }
