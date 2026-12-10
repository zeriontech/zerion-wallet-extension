import React from 'react';
import { Link } from 'react-router-dom';
import { useAddressParams } from 'src/ui/shared/user-address/useAddressParams';
import { useDepositSuggestedTokens } from 'src/modules/zerion-api/hooks/useDepositSuggestedTokens';
import { getOnrampEcosystem } from '../shared/ecosystem';
import { DepositSubtitle } from '../shared/DepositSubtitle';

export function DepositTokenSelect() {
  const { singleAddress } = useAddressParams();
  const query = useDepositSuggestedTokens(
    { ecosystem: singleAddress ? getOnrampEcosystem(singleAddress) : undefined },
    { enabled: Boolean(singleAddress) },
  );
  const assets = [...(query.data?.data.featuredAssets ?? []), ...(query.data?.data.assets ?? [])];
  return (
    <main>
      <h1>Buy Crypto</h1>
      <DepositSubtitle />
      {query.isLoading ? (
        <p>Loading…</p>
      ) : assets.length ? (
        assets.map((item) => {
          const params = new URLSearchParams({
            outputFungibleId: item.asset.id,
            outputChain: item.chain.id,
          });
          return (
            <Link key={`${item.asset.id}-${item.chain.id}`} to={`/deposit/form?${params}`}>
              {item.asset.name} ({item.asset.symbol}) on {item.chain.name}
            </Link>
          );
        })
      ) : (
        <p>There are no funding options at the moment</p>
      )}
    </main>
  );
}
