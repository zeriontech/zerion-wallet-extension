import confetti from 'canvas-confetti';
import React, { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { useBackgroundKind } from 'src/ui/components/Background';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { FillView } from 'src/ui/components/FillView';
import { NavigationTitle } from 'src/ui/components/NavigationTitle';
import { PageBottom } from 'src/ui/components/PageBottom';
import { PageColumn } from 'src/ui/components/PageColumn';
import { PageStickyFooter } from 'src/ui/components/PageStickyFooter';
import { walletPort } from 'src/ui/shared/channels';
import { emitter } from 'src/ui/shared/events';
import { useWalletParams } from 'src/ui/shared/requests/useWalletParams';
import { Button } from 'src/ui/ui-kit/Button';
import { TextAnchor } from 'src/ui/ui-kit/TextAnchor';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';

const origin = 'https://app.zerion.io';

export function XpDropClaimSuccess() {
  useBackgroundKind({ kind: 'white' });
  const { pathname } = useLocation();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const { data: wallet } = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => walletPort.request<
      'uiGetCurrentWallet',
      undefined,
      ExternallyOwnedAccount | null
    >('uiGetCurrentWallet'),
  });
  const walletParams = useWalletParams(wallet);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!canvas.current) return;
      confetti.create(canvas.current, { useWorker: true, resize: true })({
        disableForReducedMotion: true,
        particleCount: 200,
        spread: 80,
        origin: { y: 0.6 },
      });
    }, 500);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <canvas ref={canvas} style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }} />
      <PageColumn>
        <NavigationTitle title={null} documentTitle="Claim Finished" backTo="/overview" />
        <FillView>
          <VStack gap={21} style={{ justifyItems: 'center' }}>
            <UIText kind="headline/h1">Claim Finished!</UIText>
          </VStack>
        </FillView>
      </PageColumn>
      {wallet ? (
        <PageStickyFooter>
          <Button
            as={TextAnchor}
            kind="primary"
            href={`${origin}/rewards?${walletParams}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              emitter.emit('buttonClicked', {
                buttonScope: 'Loaylty',
                buttonName: 'Rewards',
                pathname,
              });
              walletPort.request('acceptOrigin', { origin, address: wallet.address });
            }}
          >
            Explore Rewards
          </Button>
          <PageBottom />
        </PageStickyFooter>
      ) : null}
    </>
  );
}
