import { useMutation, useQuery } from '@tanstack/react-query';
import React, { useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { INTERNAL_ORIGIN } from 'src/background/constants';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { invariant } from 'src/shared/invariant';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { useBackgroundKind } from 'src/ui/components/Background';
import { FillView } from 'src/ui/components/FillView';
import { NavigationTitle } from 'src/ui/components/NavigationTitle';
import { PageBottom } from 'src/ui/components/PageBottom';
import { PageColumn } from 'src/ui/components/PageColumn';
import { PageStickyFooter } from 'src/ui/components/PageStickyFooter';
import { SignMessageButton, type SignMsgBtnHandle } from 'src/ui/components/SignMessageButton';
import { WalletAvatar } from 'src/ui/components/WalletAvatar';
import { walletPort } from 'src/ui/shared/channels';
import { emitter } from 'src/ui/shared/events';
import { useWalletsMetaByChunks } from 'src/ui/shared/requests/useWalletsMetaByChunks';
import { CircleSpinner } from 'src/ui/ui-kit/CircleSpinner';
import { Frame } from 'src/ui/ui-kit/Frame';
import { HStack } from 'src/ui/ui-kit/HStack';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
import { useGlobalPreferences } from '../../preferences/usePreferences';
import * as styles from './styles.module.css';

const formatter = new Intl.NumberFormat('en-US');

export function XpDropClaim() {
  useBackgroundKind({ kind: 'white' });
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const signRef = useRef<SignMsgBtnHandle | null>(null);
  const { globalPreferences } = useGlobalPreferences();
  const { data: wallet } = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => walletPort.request<
      'uiGetCurrentWallet',
      undefined,
      ExternallyOwnedAccount | null
    >('uiGetCurrentWallet'),
  });
  const metadata = useWalletsMetaByChunks({
    addresses: wallet ? [wallet.address] : [],
    enabled: Boolean(wallet),
  });
  const retro = metadata.data?.[0]?.membership.retro;
  const claim = useMutation({
    mutationFn: async () => {
      invariant(wallet, 'selectedWallet is required');
      invariant(signRef.current, 'SignMessageButton not found');
      const signature = await signRef.current.personalSign({
        params: ['I want to claim my Zerion Retro XP'],
        initiator: INTERNAL_ORIGIN,
        clientScope: 'Claim XP',
      });
      await (ZerionAPI as unknown as {
        claimRetro(params: { address: string; signature: string }): Promise<unknown>;
      }).claimRetro({ address: wallet.address, signature });
    },
    onSuccess: () => navigate('/xp-drop/claim/success'),
  });
  if (!wallet || metadata.isLoading) return null;
  if (!retro) {
    return (
      <>
        <NavigationTitle title="Not eligible" backTo="/overview" />
        <FillView>
          <UIText kind="body/regular" color="var(--neutral-500)" style={{ textAlign: 'center' }}>
            The selected wallet is not eligible for an XP drop.
          </UIText>
        </FillView>
      </>
    );
  }
  const total = retro.zerion.total + retro.global.total;
  return (
    <>
      <PageColumn>
        <NavigationTitle title="Claim Your XP" backTo="/overview" />
        <VStack gap={16} style={{ justifyItems: 'center', paddingTop: 24 }}>
          <WalletAvatar address={wallet.address} size={104} active={false} borderRadius={24} />
          <UIText kind="headline/h2">{wallet.name ?? wallet.address}</UIText>
          <HStack gap={8} style={{ gridAutoColumns: '1fr 1fr', width: '100%' }}>
            <Frame style={{ padding: 16 }}>
              <UIText kind="small/accent" className={styles.zerionOgGradient}>Zerion OG</UIText>
              <UIText kind="headline/h2">{formatter.format(retro.zerion.total)} XP</UIText>
            </Frame>
            <Frame style={{ padding: 16 }}>
              <UIText kind="small/accent" color="var(--neutral-700)">Activity</UIText>
              <UIText kind="headline/h2">{formatter.format(retro.global.total)} XP</UIText>
            </Frame>
          </HStack>
        </VStack>
      </PageColumn>
      <PageStickyFooter>
        <SignMessageButton
          ref={signRef}
          wallet={wallet}
          buttonKind="primary"
          holdToSign={false}
          bluetoothSupportEnabled={globalPreferences?.bluetoothSupportEnabled ?? null}
          disabled={claim.isLoading}
          onClick={() => {
            emitter.emit('buttonClicked', {
              buttonScope: 'Loaylty',
              buttonName: 'Claim XP',
              pathname,
            });
            claim.mutate();
          }}
        >
          {claim.isLoading ? <CircleSpinner /> : `Claim ${formatter.format(total)} XP`}
        </SignMessageButton>
        <PageBottom />
      </PageStickyFooter>
    </>
  );
}
