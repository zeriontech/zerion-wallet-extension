import React, { useEffect, useMemo, useState } from 'react';
import { NavigationType, useNavigate, useNavigationType, useParams } from 'react-router-dom';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { invariant } from 'src/shared/invariant';
import { NavigationTitle } from 'src/ui/components/NavigationTitle';
import { PageColumn } from 'src/ui/components/PageColumn';
import { StickyBottomPanel } from 'src/ui/ui-kit/BottomPanel';
import { Button } from 'src/ui/ui-kit/Button';
import { HStack } from 'src/ui/ui-kit/HStack';
import { VStack } from 'src/ui/ui-kit/VStack';
import SwapIcon from 'jsx:src/ui/assets/actions/swap.svg';
import SendIcon from 'jsx:src/ui/assets/actions/send.svg';
import { UIText } from 'src/ui/ui-kit/UIText';
import { PageTop } from 'src/ui/components/PageTop';
import { useAssetFullInfo } from 'src/modules/zerion-api/hooks/useAssetFullInfo';
import { useQuery } from '@tanstack/react-query';
import { walletPort } from 'src/ui/shared/channels';
import { useAddressParams } from 'src/ui/shared/user-address/useAddressParams';
import { isReadonlyAccount } from 'src/shared/types/validators';
import { useWalletAssetDetails } from 'src/modules/zerion-api/hooks/useWalletAssetDetails';
import { useWalletSimplePositions } from 'src/modules/zerion-api/hooks/useWalletSimplePositions';
import { useWalletGroupedPositions } from 'src/modules/zerion-api/hooks/useWalletGroupedPositions';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { useBackgroundKind } from 'src/ui/components/Background';
import { UnstyledLink } from 'src/ui/ui-kit/UnstyledLink';
import { useWalletPortfolio } from 'src/modules/zerion-api/hooks/useWalletPortfolio';
import { useHttpClientSource } from 'src/modules/zerion-api/hooks/useHttpClientSource';
import { NetworkId } from 'src/modules/networks/NetworkId';
import { CircleSpinner } from 'src/ui/ui-kit/CircleSpinner';
import { whiteBackgroundKind } from 'src/ui/components/Background/Background';
import { useWalletAssetPnl } from 'src/modules/zerion-api/hooks/useWalletAssetPnl';
import {
  AssetMoreMenu,
  HiddenAssetBanner,
  HideTokenHint,
  shouldShowHideTokenHint,
  useHideTokenHint,
  reportAssetSpam,
  trackAssetVisibilityChanged,
  useHiddenFungibleActions,
  useHiddenFungibleIds,
} from 'src/ui/features/hidden-assets';
import { usePremiumStatus } from 'src/ui/features/premium/getPremiumStatus';
import { useDialog2 } from 'src/ui/ui-kit/ModalDialogs/Dialog2';
import { ReceiverAddressDialog } from 'src/ui/components/ReceiverAddressDialog';
import { AssetHistory } from './AssetHistory';
import { AssetAddressStats } from './AssetAddressDetails';
import { AssetGlobalStats } from './AssetGlobalStats';
import { AssetTitleAndChart } from './AssetTitleAndChart';
import { AssetResources } from './AssetResources';
import { AssetDefaultHeader, AssetHeader as AssetScrolledHeader } from './AssetHeader';
import { AssetDescription } from './AssetDescription';
import * as styles from './styles.module.css';

export function AssetInfo() {
  const { asset_code } = useParams();
  invariant(asset_code, 'Asset Code is required');
  const navigate = useNavigate();
  const recipientDialog = useDialog2();
  const navigationType = useNavigationType();
  useEffect(() => {
    if (navigationType === NavigationType.Push) {
      window.scrollTo(0, 0);
    }
  }, [navigationType]);
  useBackgroundKind(whiteBackgroundKind);

  const { currency } = useCurrency();
  const { data: assetFullInfoData, isLoading } = useAssetFullInfo(
    { currency, fungibleId: asset_code },
    { source: useHttpClientSource() },
  );
  const assetFullInfo = assetFullInfoData?.data;
  const { ready, params } = useAddressParams();
  const {
    rawHiddenFungibleIds,
    hiddenFungibleIds,
    isReady: hiddenIdsAreReady,
    canHideMore,
  } = useHiddenFungibleIds();
  const { hide, unhide } = useHiddenFungibleActions();
  const { hasSeenHideTokenHint, markSeen: markHideTokenHintSeen } = useHideTokenHint();
  const [hideHintAssetId, setHideHintAssetId] = useState<string | null>(null);
  const [hideHintDismissedFor, setHideHintDismissedFor] = useState<string | null>(null);
  const isHidden = hiddenIdsAreReady && hiddenFungibleIds.includes(asset_code);
  const isHideHintEligible = shouldShowHideTokenHint({
    fullInfo: assetFullInfo,
    hiddenFungibleIds: rawHiddenFungibleIds,
    hiddenListReady: hiddenIdsAreReady,
    hasSeenHint: hasSeenHideTokenHint,
    isHidden,
  });
  useEffect(() => {
    if (!isHideHintEligible || hideHintDismissedFor === asset_code) {
      return;
    }
    // The hint is one-time: showing it is what marks it as seen. State is keyed
    // by asset id so the router reusing this component for another asset cannot
    // show the hint there, and a failed write does not retry on every render.
    setHideHintAssetId(asset_code);
    markHideTokenHintSeen();
  }, [isHideHintEligible, hideHintDismissedFor, asset_code, markHideTokenHintSeen]);
  const showHideHint =
    hideHintAssetId === asset_code && hideHintDismissedFor !== asset_code && !isHidden;
  const { data: portfolioData } = useWalletPortfolio(
    {
      addresses: [params.address],
      currency,
      nftPriceType: 'not_included',
    },
    { source: useHttpClientSource() },
    { enabled: ready },
  );
  const { data: walletData } = useWalletAssetDetails(
    {
      assetId: asset_code,
      currency,
      groupBy: ['by-app'],
      addresses: [params.address],
    },
    { source: useHttpClientSource() },
    { enabled: ready },
  );
  const { data: simplePositionsData } = useWalletSimplePositions(
    { address: params.address, currency },
    { source: useHttpClientSource() },
    { enabled: ready },
  );

  // Position-level 24h Return (the figure iOS shows), scoped to this asset
  const assetPositionsQuery = useWalletGroupedPositions(
    {
      addresses: [params.address],
      currency,
      groupBy: ['by-position'],
      assetIds: [asset_code],
    },
    { source: useHttpClientSource() },
    { enabled: ready },
  );

  const { isPremium, walletsMetaQuery } = usePremiumStatus({
    address: params.address,
  });

  const assetAddressPnlQuery = useWalletAssetPnl(
    {
      addresses: [params.address],
      fungibleId: asset_code,
      currency,
    },
    { source: useHttpClientSource() },
    { enabled: ready && isPremium },
  );

  const { data: wallet } = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => {
      return walletPort.request('uiGetCurrentWallet');
    },
  });

  const chainWithTheBiggestBalance =
    walletData?.data?.chainsDistribution?.at(0)?.chain.id ||
    assetFullInfo?.extra.mainChain ||
    NetworkId.Ethereum;

  const premiumStatus = useMemo(() => {
    return {
      isPremium,
      isLoading: walletsMetaQuery.isLoading,
    };
  }, [isPremium, walletsMetaQuery.isLoading]);

  if (isLoading || !wallet || !walletData) {
    return (
      <>
        <NavigationTitle title={null} documentTitle={`${asset_code} - info`} />
        <PageColumn style={{ alignItems: 'center', justifyContent: 'center' }}>
          <CircleSpinner />
        </PageColumn>
      </>
    );
  }

  if (!assetFullInfo?.fungible) {
    return (
      <PageColumn>
        <NavigationTitle title="Unknown Token" documentTitle="Unknown Token" />
        <PageTop />
        <VStack
          gap={16}
          style={{
            flexGrow: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingBottom: 72,
          }}
        >
          <UIText kind="body/regular" style={{ textAlign: 'center' }}>
            We don't track this token's info
          </UIText>
        </VStack>
      </PageColumn>
    );
  }

  const hideAsset = (entryPoint: 'menu' | 'hint' = 'menu') => {
    const next = hide(asset_code);
    if (!next) {
      return;
    }
    reportAssetSpam(asset_code, params.address);
    trackAssetVisibilityChanged({
      isHidden: true,
      assetId: asset_code,
      assetName: assetFullInfo.fungible.name,
      assetSymbol: assetFullInfo.fungible.symbol,
      entryPoint,
      screenName: 'Asset',
      walletAddress: params.address,
      hiddenAssetsCount: next.length,
    });
  };

  const unhideAsset = (entryPoint: 'menu' | 'banner') => {
    const next = unhide(asset_code);
    if (!next) {
      return;
    }
    trackAssetVisibilityChanged({
      isHidden: false,
      assetId: asset_code,
      assetName: assetFullInfo.fungible.name,
      assetSymbol: assetFullInfo.fungible.symbol,
      entryPoint,
      screenName: 'Asset',
      walletAddress: params.address,
      hiddenAssetsCount: next.length,
    });
  };

  const isWatchedAddress = isReadonlyAccount(wallet);
  const isEmptyBalance = walletData?.data.totalValue === 0;

  const chainForSwap = isEmptyBalance ? assetFullInfo.extra.mainChain : chainWithTheBiggestBalance;

  const biggestInputPosition = isEmptyBalance
    ? (simplePositionsData?.data ?? [])
        .filter((p) => p.fungible.id !== asset_code)
        .reduce<FungiblePosition | null>(
          (max, p) => ((p.amount.value ?? 0) > (max?.amount.value ?? 0) ? p : max),
          null,
        )
    : null;
  const inputChainForBuy = biggestInputPosition?.chain.id ?? chainForSwap;

  const outputChainForBuy =
    inputChainForBuy in assetFullInfo.fungible.implementations
      ? inputChainForBuy
      : assetFullInfo.extra.mainChain;

  const swapUrl = isEmptyBalance
    ? biggestInputPosition
      ? `/swap-form?inputChain=${inputChainForBuy}&inputFungibleId=${biggestInputPosition.fungible.id}&outputChain=${outputChainForBuy}&outputFungibleId=${asset_code}`
      : `/swap-form?outputChain=${assetFullInfo.extra.mainChain}&outputFungibleId=${asset_code}`
    : `/swap-form?inputChain=${chainForSwap}&inputFungibleId=${asset_code}`;

  return (
    <PageColumn>
      <NavigationTitle
        title={
          <div className={styles.headerContainer}>
            <AssetDefaultHeader asset={assetFullInfo.fungible} className={styles.defaultHeader} />
            <AssetScrolledHeader asset={assetFullInfo.fungible} className={styles.header} />
          </div>
        }
        documentTitle={`${assetFullInfo.fungible.name} - info`}
        elementEnd={
          <AssetMoreMenu
            asset={assetFullInfo.fungible}
            isHidden={isHidden}
            canHideMore={hiddenIdsAreReady && canHideMore}
            onHide={() => hideAsset('menu')}
            onUnhide={() => unhideAsset('menu')}
          />
        }
      />
      <PageTop />
      <VStack gap={24} style={{ flexGrow: 1, alignContent: 'start', paddingBottom: 72 }}>
        {isHidden ? <HiddenAssetBanner onUnhide={() => unhideAsset('banner')} /> : null}
        {showHideHint ? (
          <HideTokenHint
            onHide={() => {
              setHideHintDismissedFor(asset_code);
              hideAsset('hint');
            }}
            onDismiss={() => setHideHintDismissedFor(asset_code)}
          />
        ) : null}
        <AssetTitleAndChart asset={assetFullInfo.fungible} address={params.address} />
        <AssetGlobalStats assetFullInfo={assetFullInfo} />
        <AssetAddressStats
          address={params.address}
          wallet={wallet}
          assetFullInfo={assetFullInfo}
          walletAssetDetails={walletData.data}
          assetAddressPnlQuery={assetAddressPnlQuery}
          assetPositionsQuery={assetPositionsQuery}
          premiumStatus={premiumStatus}
          isEncrypted={Boolean(
            simplePositionsData?.data.some(
              (position) => position.fungible.id === asset_code && position.amount.encrypted,
            ),
          )}
        />
        <AssetResources assetFullInfo={assetFullInfo} />
        <AssetDescription assetFullInfo={assetFullInfo} />
        <AssetHistory fungibleId={asset_code} address={params.address} />
      </VStack>
      {isWatchedAddress || !portfolioData ? null : (
        <StickyBottomPanel
          style={{ padding: 0, background: 'none', boxShadow: 'none' }}
          backdropStyle={{ top: -16 }}
        >
          <HStack
            gap={8}
            style={{
              width: '100%',
              gridTemplateColumns: isEmptyBalance ? '1fr' : '1fr auto auto',
            }}
          >
            <Button kind="primary" size={48} as={UnstyledLink} to={swapUrl}>
              <HStack gap={8} alignItems="center" justifyContent="center">
                <SwapIcon style={{ width: 20, height: 20 }} />
                <UIText kind="body/accent">{isEmptyBalance ? 'Buy' : 'Swap'}</UIText>
              </HStack>
            </Button>
            {isEmptyBalance ? null : (
              <Button
                kind="primary"
                size={48}
                onClick={() => recipientDialog.openDialog()}
                style={{ padding: 14 }}
                aria-label="Send Token"
              >
                <SendIcon style={{ width: 20, height: 20 }} />
              </Button>
            )}
          </HStack>
          <ReceiverAddressDialog
            open={recipientDialog.open}
            onClose={recipientDialog.closeDialog}
            title="Recipient"
            onSelect={(address) => {
              navigate(
                `/send-form?to=${address}&inputFungibleId=${asset_code}&inputChain=${chainWithTheBiggestBalance}`,
              );
            }}
          />
        </StickyBottomPanel>
      )}
    </PageColumn>
  );
}
