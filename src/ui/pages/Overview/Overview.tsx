import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, Route, Routes, useSearchParams } from 'react-router-dom';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import type { WalletPortfolio } from 'src/modules/zerion-api/requests/wallet-get-portfolio';
import { PageBottom } from 'src/ui/components/PageBottom';
import { PageColumn } from 'src/ui/components/PageColumn';
import { WalletAvatar } from 'src/ui/components/WalletAvatar';
import { WalletSelectButton } from 'src/ui/components/WalletSelectButton';
import { useAddressParams } from 'src/ui/shared/user-address/useAddressParams';
import { HistoryList } from '../History/History';
import { SearchLinkIcon } from '../Search';
import { ActionButtonsRow } from './ActionButtonsRow';
import { NonFungibleTokens } from './NonFungibleTokens';
import { PercentageChange } from './PercentageChange';
import { Pnl } from './PnL';
import { Positions } from './Positions';
import { WalletPositionsChart } from './WalletPositionsChart';
import * as styles from './styles.module.css';

export function Overview() {
  const { currency } = useCurrency();
  const { singleAddress: address, params, ready } = useAddressParams();
  const [search, setSearch] = useSearchParams();
  const selectedChain = search.get('chain');
  const setChain = (chain: string | null) =>
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        if (chain) next.set('chain', chain);
        else next.delete('chain');
        return next;
      },
      { replace: true },
    );
  const portfolio = useQuery({
    queryKey: ['wallet/portfolio', params.address, currency],
    queryFn: () => ZerionAPI.walletGetPortfolio({ addresses: [params.address], currency }),
    enabled: ready,
    refetchInterval: 40_000,
  });
  const value = (portfolio.data as { data?: WalletPortfolio } | undefined)?.data;

  return (
    <PageColumn style={{ paddingInline: 0 }}>
      <header className={styles.overviewHeader}>
        <div className={styles.overviewHeaderTopLine}>
          {address ? <WalletSelectButton address={address} title="Change Wallet" /> : <span />}
          <nav>
            <SearchLinkIcon />
            <Link to="/settings" title="Settings">
              ⚙
            </Link>
          </nav>
        </div>
      </header>
      <section className={styles.overviewBalanceRow}>
        {address ? <WalletAvatar address={address} size={56} borderRadius={12} /> : null}
        <PercentageChange walletPortfolio={value} currency={currency} />
      </section>
      <div style={{ padding: 16 }}>
        <ActionButtonsRow />
      </div>
      <nav className={styles.tabsScrollArea} aria-label="Portfolio sections">
        <Link to="/overview">Tokens</Link>
        <Link to="/overview/perps">Perps</Link>
        <Link to="/overview/history">History</Link>
        <Link to="/overview/pnl">Stats</Link>
        <Link to="/overview/nfts">NFTs</Link>
      </nav>
      <div style={{ padding: 16, flexGrow: 1 }}>
        <Routes>
          <Route
            path="/"
            element={
              <Positions dappChain={null} selectedChain={selectedChain} onChainChange={setChain} />
            }
          />
          <Route
            path="/history"
            element={<HistoryList selectedChain={selectedChain} onChainChange={setChain} />}
          />
          <Route
            path="/nfts"
            element={
              <NonFungibleTokens
                dappChain={null}
                selectedChain={selectedChain}
                onChainChange={setChain}
              />
            }
          />
          <Route
            path="/pnl"
            element={
              <div>
                {address ? <WalletPositionsChart address={address} /> : null}
                <Pnl />
              </div>
            }
          />
          <Route
            path="/perps"
            element={
              <section>
                <h2>Perpetuals</h2>
                <p>Trade perpetual futures from your wallet.</p>
              </section>
            }
          />
        </Routes>
        <PageBottom />
      </div>
    </PageColumn>
  );
}
