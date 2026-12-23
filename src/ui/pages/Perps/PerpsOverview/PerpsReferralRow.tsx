import React, { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import CloseIcon from 'jsx:src/ui/assets/close.svg';
import HyperliquidLogo from 'jsx:src/ui/assets/hyperliquid-logo.svg';
import { REFERRAL_QUERY_KEY, useReferral } from 'src/modules/hyperliquid/hooks/useReferral';
import { pickPrompt } from 'src/modules/hyperliquid/prompts/pickPrompt';
import { fetchHyperliquidPromptConfig } from 'src/modules/hyperliquid/prompts/promptConfig';
import {
  dismissReferralRow,
  isReferralRowDismissed,
} from 'src/modules/hyperliquid/prompts/promptStorage';
import { runSetReferrer } from 'src/modules/hyperliquid/useCases/runSetReferrer';
import { getError } from 'src/shared/errors/getError';
import type { HyperliquidPromptParams } from 'src/shared/types/hyperliquid-events';
import { isDeviceAccount, isReadonlyAccount } from 'src/shared/types/validators';
import { walletPort } from 'src/ui/shared/channels';
import { emitter } from 'src/ui/shared/events';
import { Button } from 'src/ui/ui-kit/Button';
import { Frame } from 'src/ui/ui-kit/Frame';
import { HStack } from 'src/ui/ui-kit/HStack';
import { UIText } from 'src/ui/ui-kit/UIText';
import { UnstyledButton } from 'src/ui/ui-kit/UnstyledButton';
import { VStack } from 'src/ui/ui-kit/VStack';

function report(params: Pick<HyperliquidPromptParams, 'action' | 'error_message'>) {
  emitter.emit('hyperliquidPrompt', { prompt: 'referral', surface: 'perps_tab', ...params });
}

/** Offers our referral code until the wallet adds one or dismisses the row */
export function PerpsReferralRow({
  address,
  accountValue,
}: {
  address: string;
  /** `null` until it is known */
  accountValue: number | null;
}) {
  const queryClient = useQueryClient();
  const { data: config } = useQuery({
    queryKey: ['hyperliquid/promptConfig'],
    queryFn: fetchHyperliquidPromptConfig,
    suspense: false,
    retry: 0,
    staleTime: 60_000,
  });
  const { data: isDismissed } = useQuery({
    queryKey: ['hyperliquid/isReferralRowDismissed', address],
    queryFn: () => isReferralRowDismissed(address),
    suspense: false,
  });
  const { data: wallet } = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => walletPort.request('uiGetCurrentWallet'),
    suspense: false,
  });
  const isEnabled = config?.enabled.referral === true && isDismissed === false;
  const { data: referral } = useReferral({ address }, { enabled: isEnabled });

  const prompt = pickPrompt({
    canSign: wallet != null && !isReadonlyAccount(wallet) && !isDeviceAccount(wallet),
    referralCode: config?.referralCode,
    referral,
    account: accountValue == null ? null : { accountValue, positions: [] },
  });
  const code = isEnabled && prompt.kind === 'referral' ? prompt.code : null;

  const isShown = code != null;
  useEffect(() => {
    if (isShown) report({ action: 'shown' });
  }, [isShown, address]);

  const addCode = useMutation({
    mutationFn: (code: string) => runSetReferrer({ code }),
    onMutate: () => report({ action: 'clicked' }),
    onSuccess: () => {
      report({ action: 'applied' });
      return queryClient.invalidateQueries([REFERRAL_QUERY_KEY, address]);
    },
    onError: (error) => report({ action: 'failed', error_message: getError(error).message }),
  });
  const dismiss = useMutation({
    mutationFn: () => dismissReferralRow(address),
    onMutate: () => report({ action: 'dismissed' }),
    onSuccess: () => queryClient.invalidateQueries(['hyperliquid/isReferralRowDismissed', address]),
  });

  // The exchange has the code once the request succeeds; the API may lag behind
  if (!code || addCode.isSuccess) {
    return null;
  }

  return (
    <div style={{ paddingInline: 16 }}>
      <Frame>
        <HStack
          gap={12}
          alignItems="center"
          style={{ padding: 6, gridTemplateColumns: 'auto 1fr auto auto' }}
        >
          <HyperliquidLogo style={{ width: 36, height: 36 }} />
          <VStack gap={0}>
            <UIText kind="small/accent">Pay 4% less on fees</UIText>
            <UIText kind="caption/regular" color="var(--neutral-600)">
              Add Zerion&apos;s code. No gas.
            </UIText>
          </VStack>
          <Button
            kind="primary"
            size={32}
            style={{ paddingInline: 14 }}
            onClick={() => addCode.mutate(code)}
            disabled={addCode.isLoading}
          >
            Add code
          </Button>
          <UnstyledButton
            type="button"
            aria-label="Dismiss"
            title="Dismiss"
            onClick={() => dismiss.mutate()}
            style={{ display: 'flex', color: 'var(--neutral-600)' }}
          >
            <CloseIcon style={{ width: 20, height: 20 }} />
          </UnstyledButton>
        </HStack>
      </Frame>
    </div>
  );
}
