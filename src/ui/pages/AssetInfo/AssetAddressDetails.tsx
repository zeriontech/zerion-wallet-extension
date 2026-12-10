import React from 'react';
import type { AssetFullInfo } from 'src/modules/zerion-api/requests/asset-get-fungible-full-info';
import { AssetDefaultHeader } from './AssetHeader';

export function AssetAddressStats({
  address,
  assetFullInfo,
  premiumStatus,
  isEncrypted = false,
}: {
  address: string;
  assetFullInfo: AssetFullInfo;
  wallet: unknown;
  walletAssetDetails: unknown;
  assetAddressPnlQuery: unknown;
  assetPositionsQuery: unknown;
  premiumStatus: unknown;
  isEncrypted?: boolean;
}) {
  return (
    <section data-address={address} data-premium={Boolean(premiumStatus) || undefined}>
      <AssetDefaultHeader asset={assetFullInfo.fungible} />
      <p>{isEncrypted ? '••••' : address}</p>
    </section>
  );
}
