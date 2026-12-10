import type { ConnectedSiteItem } from 'src/ui/shared/requests/getPermissionsWithWallets';
import { isConnectableDapp } from './isConnectableDapp';

export function getConnectedSite(originName: string, connectedSites?: ConnectedSiteItem[] | null) {
  const site = connectedSites?.find(({ origin }) => origin === originName);
  if (site) return site;
  if (isConnectableDapp(new URL(originName))) return { origin: originName, addresses: [], wallets: [] };
}
