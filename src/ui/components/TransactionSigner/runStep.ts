import { invariant } from 'src/shared/invariant';
import type { SignTransactionResult } from 'src/shared/types/SignTransactionResult';
import type { StringBase64 } from 'src/shared/types/StringBase64';
import { isDeviceAccount } from 'src/shared/types/validators';
import { prepareTransaction } from 'src/modules/ethereum/transactions/prepareTransaction';
import { getNetworksStore } from 'src/modules/networks/networks-store.client';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import {
  prepareForSignByLedger,
  signRegularOrPaymasterTx,
  signSolanaTransaction,
} from 'src/ui/pages/HardwareWalletConnection/HardwareSignTransaction/HardwareSignTransaction';
import { hardwareMessageHandler } from 'src/ui/pages/HardwareWalletConnection/shared/messageHandler';
import { walletPort } from 'src/ui/shared/channels';
import { emitter } from 'src/ui/shared/events';
import { signIntent } from 'src/ui/shared/forms/trading/signIntent';
import { getLedgerIframeController } from 'src/ui/hardware-wallet/useLedgerIframeController';
import { waitForTransactionResolve } from 'src/ui/transactions/useLocalTransactionStatus';
import { TransactionFailedOnChainError } from './errors';
import { runOrderStep } from './runOrderStep';
import type { RunStep } from './runQueue';
import { emitQueueEvent, type QueueRecord } from './store';
import type { OrderStepParams, SendTxParams } from './types';

async function software(params: SendTxParams): Promise<SignTransactionResult> {
  const { transaction, ...context } = params;
  if (transaction.evm)
    return { evm: await walletPort.request('signAndSendTransaction', [transaction.evm, context]) };
  invariant(context.method !== 'signAllTransactions', 'TransactionSigner: Use kind: "signAll" for signAllTransactions');
  const method = context.method === 'signTransaction'
    ? 'solana_signTransaction'
    : 'solana_signAndSendTransaction';
  return {
    solana: await walletPort.request(method, { transaction: transaction.solana, params: context }),
  };
}
function ledgerWindow() {
  const controller = getLedgerIframeController();
  invariant(controller, 'Ledger iframe controller not mounted');
  const contentWindow = controller.getContentWindow();
  invariant(contentWindow, 'Ledger iframe contentWindow not available');
  return contentWindow;
}
async function hardware(queue: QueueRecord, params: SendTxParams): Promise<SignTransactionResult> {
  const wallet = queue.options.wallet;
  invariant(isDeviceAccount(wallet), 'signSendStepHardware: wallet must be a DeviceAccount');
  const { transaction, ...context } = params;
  if (transaction.evm) {
    const network = await (await getNetworksStore()).fetchNetworkById(context.chain);
    const prepared = await prepareForSignByLedger({ transaction: transaction.evm, address: wallet.address, network });
    const signed = await signRegularOrPaymasterTx({
      transaction: prepareTransaction(prepared),
      messageHandler: hardwareMessageHandler,
      derivationPath: wallet.derivationPath,
      contentWindow: ledgerWindow(),
    });
    return {
      evm: await walletPort.request('sendSignedTransaction', { serialized: signed.serialized, txContext: context }),
    };
  }
  invariant(context.method !== 'signAllTransactions', 'TransactionSigner: signAllTransactions is not supported for hardware wallets');
  const signed = await signSolanaTransaction({
    transaction: transaction.solana,
    messageHandler: hardwareMessageHandler,
    derivationPath: wallet.derivationPath,
    contentWindow: ledgerWindow(),
  });
  return {
    solana: await walletPort.request('solana_sendTransaction', {
      signed: signed as StringBase64,
      publicKey: wallet.address,
      params: context,
    }),
  };
}
function order(queue: QueueRecord, params: OrderStepParams, index: number) {
  const wallet = queue.options.wallet;
  return runOrderStep({
    params,
    index,
    deps: {
      signIntent: (intent) => signIntent({ wallet, intent }),
      executeOrder: async (payload) => ({
        orderId: (await ZerionAPI.transactionExecuteOrder(payload)).data.orderId,
      }),
      reportOrderPlaced: (report) => walletPort.request('uiReportOrderPlaced', report),
      reportExecuteOrderFailure: (failure) => emitter.emit('executeOrderFailed', failure),
      emit: (event) => emitQueueEvent(queue.queueId, event),
      address: wallet.address,
      nowSeconds: () => Math.floor(Date.now() / 1000),
      signal: queue.abortController.signal,
    },
  });
}
export const runStep: RunStep = async ({ queue, step, index }) => {
  if (step.kind === 'order') return order(queue, step.params, index);
  emitQueueEvent(queue.queueId, { type: 'step-signing', index });
  let result: SignTransactionResult | null = null;
  if (step.kind === 'send')
    result = isDeviceAccount(queue.options.wallet)
      ? await hardware(queue, step.params)
      : await software(step.params);
  invariant(result, 'Step result is unexpectedly null');
  const hash = result.evm?.hash || (Array.isArray(result.solana) ? result.solana[0].signature : result.solana?.signature);
  if (hash) {
    emitQueueEvent(queue.queueId, { type: 'step-pending', index, txHash: hash });
    const status = await waitForTransactionResolve(hash);
    if (status === 'failed' || status === 'dropped')
      throw new TransactionFailedOnChainError(status, hash);
  }
  return result;
};
