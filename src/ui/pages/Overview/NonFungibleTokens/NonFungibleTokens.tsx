import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import type { NftPosition } from 'src/modules/zerion-api/requests/wallet-get-nft-positions';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';
import { useAddressParams } from 'src/ui/shared/user-address/useAddressParams';
import * as styles from './styles.module.css';

export function NonFungibleTokens({
  dappChain,
  selectedChain,
  onChainChange,
}: {
  dappChain: string | null;
  selectedChain: string | null;
  onChainChange: (value: string | null) => void;
}) {
  const { currency } = useCurrency();
  const { params, ready } = useAddressParams();
  const query = useQuery({
    queryKey: ['wallet/nfts', params.address, currency, selectedChain],
    queryFn: () =>
      ZerionAPI.walletGetNftPositions({
        addresses: [params.address],
        currency,
        sort: 'floor_price_high',
        chain: selectedChain ?? undefined,
        limit: 30,
      }),
    enabled: ready,
  });
  const items = (query.data as { data?: NftPosition[] } | undefined)?.data ?? [];
  return (
    <section data-dapp-chain={dappChain ?? undefined}>
      <header>
        <h2>NFTs</h2>
        {selectedChain ? (
          <button type="button" onClick={() => onChainChange(null)}>
            All Networks
          </button>
        ) : null}
      </header>
      {query.isLoading ? (
        <p>Loading…</p>
      ) : items.length ? (
        <div className={styles.grid}>
          {items.map(({ nft, amount, chain }) => (
            <Link
              className={styles.link}
              key={nft.id}
              to={`/nft/${nft.chain}/${nft.contractAddress}:${nft.tokenId}`}
            >
              {nft.metadata.content.imagePreviewUrl || nft.metadata.content.imageUrl ? (
                <img
                  src={nft.metadata.content.imagePreviewUrl || nft.metadata.content.imageUrl || ''}
                  alt={`${nft.metadata.name || 'Untitled Asset'} image`}
                />
              ) : (
                <span className={styles.placeholder} />
              )}
              <small>
                {nft.collection.name || 'Untitled collection'} · {chain.name}
              </small>
              <strong>{nft.metadata.name || 'Untitled Asset'}</strong>
              {amount.value == null ? null : (
                <span>{formatCurrencyValue(amount.value, 'en', currency)}</span>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <p>No NFTs found</p>
      )}
    </section>
  );
}
