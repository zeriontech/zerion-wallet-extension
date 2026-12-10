import { lookupAddressName } from 'src/modules/name-service';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';

export interface WalletInfo { portfolio: number; name: null | string }

export async function getWalletInfo(address: string, currency: string): Promise<WalletInfo> {
  const [name, response] = await Promise.all([
    lookupAddressName(address),
    ZerionAPI.walletGetPortfolio({ addresses: [address], currency }, { source: 'mainnet' }) as Promise<{ data: { totalValue: number } }>,
  ]);
  return { name, portfolio: response.data.totalValue };
}
