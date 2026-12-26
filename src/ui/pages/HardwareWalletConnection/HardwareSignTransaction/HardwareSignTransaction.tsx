import React, { useImperativeHandle } from 'react';
import { ethers } from 'ethers';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import { Button, type Kind as ButtonKind } from 'src/ui/ui-kit/Button';
import { useMutation } from '@tanstack/react-query';
import { invariant } from 'src/shared/invariant';
import { prepareTransaction } from 'src/modules/ethereum/transactions/prepareTransaction';
import { nanoid } from 'nanoid';
import type { SignTransactionResult } from 'src/ui/hardware-wallet/types';
import LedgerIcon from 'jsx:src/ui/assets/ledger-icon.svg';
import { HStack } from 'src/ui/ui-kit/HStack';
import { uiGetBestKnownTransactionCount } from 'src/modules/ethereum/transactions/getBestKnownTransactionCount/uiGetBestKnownTransactionCount';
import type { Chain } from 'src/modules/networks/Chain';
import { Networks } from 'src/modules/networks/Networks';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { getNetworksStore } from 'src/modules/networks/networks-store.client';
import { TextPulse } from 'src/ui/components/TextPulse';
import {
  createTypedData,
  serializePaymasterTx,
} from 'src/modules/ethereum/account-abstraction/createTypedData';
import { shouldSignAsPaymasterTx } from 'src/modules/ethereum/account-abstraction/paymasterPolicy';
import { omit } from 'src/shared/omit';
import type { StringBase64 } from 'src/shared/types/StringBase64';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { deniedByUser, parseLedgerError } from '@zeriontech/hardware-wallet-connection';
import { ShortcutHint } from 'src/ui/components/KeyboardShortcut/ShortcutHint';
import { useWindowFocus } from 'src/ui/shared/useWindowFocus';
import {
  getLedgerIframeController,
  postLedgerSignParams,
} from 'src/ui/hardware-wallet/useLedgerIframeController';
import { hardwareMessageHandler } from '../shared/messageHandler';

export async function signRegularOrPaymasterTx({
  messageHandler,
  transaction: incomingTx,
  network,
  isZerionOriginated,
  derivationPath,
  contentWindow,
}: {
  messageHandler: Pick<typeof hardwareMessageHandler, 'request'>;
  transaction: IncomingTransaction;
  network: NetworkInfo;
  /** See `isZerionOriginatedTx` */
  isZerionOriginated: boolean;
  derivationPath: string;
  contentWindow: Window;
}): Promise<SignTransactionResult> {
  const isPaymasterTx = shouldSignAsPaymasterTx({
    transaction: incomingTx,
    network,
    isZerionOriginated,
  });
  const transaction = prepareTransaction(incomingTx);
  if (isPaymasterTx) {
    const eip712Tx = omit(transaction, ['authorizationList']);
    const typedData = createTypedData(eip712Tx);

    const ledgerSignature = await messageHandler.request<string>(
      {
        id: nanoid(),
        method: 'signTypedData_v4',
        params: { derivationPath, typedData },
      },
      contentWindow,
    );
    /**
     * Ethereum signature's `v` value can either be in range [0, 1] or [27, 28]
     * Both signatures can be valid, so this historically allowed for double spends.
     * Some systems decided to check this and accept only one kind.
     * Currently our own ledger adapter code subtracts 27 (to conform to some dapp's expectations),
     * but zkSync stack seems to expect [27, 28]
     * Therefore we add this number for this particular case
     */
    const s = ethers.Signature.from(ledgerSignature);
    if ((s.v as number) === 0 || (s.v as number) === 1) {
      s.v += 27;
    }
    const signature = ethers.Signature.from(s).serialized;
    const rawTransaction = serializePaymasterTx({
      transaction: eip712Tx,
      signature,
    });
    return { serialized: rawTransaction };
  } else {
    return await messageHandler.request<SignTransactionResult>(
      {
        id: nanoid(),
        method: 'signTransaction',
        params: { derivationPath, transaction },
      },
      contentWindow,
    );
  }
}

export async function signSolanaTransaction({
  messageHandler,
  transaction,
  derivationPath,
  contentWindow,
}: {
  messageHandler: typeof hardwareMessageHandler;
  transaction: StringBase64;
  derivationPath: string;
  contentWindow: Window;
}): Promise<StringBase64> {
  return await messageHandler.request<StringBase64>(
    {
      id: nanoid(),
      method: 'solana_signTransaction',
      params: { derivationPath, transaction },
    },
    contentWindow,
  );
}

interface SignTransactionParams {
  transaction: IncomingTransaction;
  address: string;
  chain: Chain;
  /** See `isZerionOriginatedTx` */
  isZerionOriginated: boolean;
}

interface SolanaSignTransactionParams {
  transaction: StringBase64; // base64
  address: string;
}

export interface SignTransactionHandle {
  signTransaction: (params: SignTransactionParams) => Promise<string>;
  solana_signTransaction: ({
    transaction,
    address,
  }: SolanaSignTransactionParams) => Promise<string>;
}

export async function prepareForSignByLedger({
  transaction,
  address,
  network,
}: {
  transaction: IncomingTransaction;
  address: string;
  network: NetworkInfo;
}) {
  const value = { ...transaction };
  if (value.nonce == null) {
    const { value: nonce } = await uiGetBestKnownTransactionCount({
      address,
      network,
      defaultBlock: 'pending',
    });
    value.nonce = nonce;
  }
  if (!value.chainId) {
    const chainId = Networks.getChainId(network);
    invariant(chainId, 'Unable to find chainId for transaction');
    value.chainId = chainId;
  }
  return value;
}

function getControllerContentWindow(): Window {
  const controller = getLedgerIframeController();
  invariant(
    controller,
    'Ledger iframe controller is not mounted. Render <TransactionSigner /> at the app root.',
  );
  const win = controller.getContentWindow();
  invariant(win, 'Ledger iframe contentWindow is not available');
  return win;
}

export const HardwareSignTransaction = React.forwardRef(function HardwareSignTransaction(
  {
    ecosystem,
    derivationPath,
    isSending,
    children,
    buttonTitle,
    bluetoothSupportEnabled,
    keyboardShortcutEnabled,
    buttonKind = 'primary',
    ...buttonProps
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    ecosystem: BlockchainType;
    derivationPath: string;
    isSending: boolean;
    buttonTitle?: React.ReactNode;
    buttonKind?: ButtonKind;
    bluetoothSupportEnabled: boolean;
    keyboardShortcutEnabled: boolean;
  },
  ref: React.Ref<SignTransactionHandle>,
) {
  // Push ecosystem (and bluetooth, in case the global hook hasn't yet) into
  // the iframe so /signConnector renders the right UI for this click.
  function pushParams() {
    postLedgerSignParams({
      ecosystem,
      supportBluetooth: Boolean(bluetoothSupportEnabled),
    });
  }

  const { mutateAsync: signTransaction, ...signMutation } = useMutation({
    mutationFn: async ({
      transaction,
      address,
      chain,
      isZerionOriginated,
    }: SignTransactionParams): Promise<string> => {
      pushParams();
      const networksStore = await getNetworksStore();
      const network = await networksStore.fetchNetworkById(chain.toString());
      const txForLedger = await prepareForSignByLedger({
        transaction,
        address,
        network,
      });
      const normalizedTransaction = prepareTransaction(txForLedger);
      const contentWindow = getControllerContentWindow();
      try {
        const result = await signRegularOrPaymasterTx({
          transaction: normalizedTransaction,
          network,
          isZerionOriginated,
          messageHandler: hardwareMessageHandler,
          derivationPath,
          contentWindow,
        });
        return result.serialized;
      } catch (error) {
        const normalizedError = parseLedgerError(error);
        if (deniedByUser(normalizedError)) {
          throw new Error('Signature denied by user');
        }
        throw normalizedError;
      }
    },
  });

  const { mutateAsync: solana_signTransaction, ...signSolanaMutation } = useMutation({
    mutationFn: async ({ transaction }: SolanaSignTransactionParams): Promise<string> => {
      pushParams();
      const contentWindow = getControllerContentWindow();
      try {
        const result = await signSolanaTransaction({
          transaction,
          messageHandler: hardwareMessageHandler,
          derivationPath,
          contentWindow,
        });
        return result;
      } catch (error) {
        const normalizedError = parseLedgerError(error);
        if (deniedByUser(normalizedError)) {
          throw new Error('Signature denied by user');
        }
        throw normalizedError;
      }
    },
  });

  useImperativeHandle(ref, () => ({
    signTransaction,
    solana_signTransaction,
  }));

  const windowFocused = useWindowFocus();

  return signMutation.isLoading || signSolanaMutation.isLoading ? (
    <Button kind="loading-border" disabled={true} title="Follow instructions on your ledger device">
      <TextPulse>Sign on Device</TextPulse>
    </Button>
  ) : (
    <Button
      kind={buttonKind}
      disabled={signMutation.isLoading || signSolanaMutation.isLoading || isSending}
      style={{
        paddingInline: keyboardShortcutEnabled ? 0 : 16, // fit longer button label
      }}
      {...buttonProps}
    >
      <HStack gap={8} alignItems="center" justifyContent="center">
        <LedgerIcon />
        {children || // all this will definitely be refactored soon
          (isSending ? 'Sending' : buttonTitle || 'Sign with Ledger')}
        {!isSending && keyboardShortcutEnabled && windowFocused ? <ShortcutHint /> : null}
      </HStack>
    </Button>
  );
});
