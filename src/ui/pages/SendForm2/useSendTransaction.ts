import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useCurrency } from 'src/modules/currency/useCurrency';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { useTransactionGetSend } from 'src/modules/zerion-api/hooks/useTransactionGetSend';
import { useHttpClientSource } from 'src/modules/zerion-api/hooks/useHttpClientSource';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import type { Amount } from 'src/modules/zerion-api/types/Amount';
import type { NetworkFeeType } from 'src/modules/zerion-api/types/NetworkFeeType';
import type { TransactionPrepareError } from 'src/modules/zerion-api/types/TransactionPrepareError';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import type { Quote2, TransactionEVM, TransactionMultichainBackend } from 'src/shared/types/Quote';
import { valueToHex } from 'src/shared/units/valueToHex';
import { fungiblePositionToAddressPosition } from 'src/ui/shared/requests/shared/fungiblePositionToAddressPosition';
import { usePreferences } from 'src/ui/features/preferences/usePreferences';
import { getSendParams } from './shared/getSendParams';
import { hexlifyTransactionData } from './shared/hexlifyTransactionData';
import { isAmountEntered } from './shared/amount';
import { prepareSendData } from './shared/prepareSendData';
import { resolveNftRequestAmount } from './shared/nftRequestAmount';
import { selectCurrentSendResponse } from './shared/selectCurrentSendResponse';
import { toLegacySendFormState } from './shared/toLegacySendFormState';
import type { SendFormState2 } from './types';

export { selectCurrentSendResponse };
export type SendQuote = Pick<Quote2, 'networkFee' | 'transactionSwap'>;
export interface SendTransactionResult {
  network: NetworkInfo | null;
  sendQuote: SendQuote | null;
  inputAmount: Amount | null;
  error: TransactionPrepareError | null;
}

const hex = (value: string | number | null | undefined) => value == null || value === '' ? null : valueToHex(value);

function backendEvm(tx: IncomingTransaction): TransactionEVM {
  return {
    type: tx.type == null ? '0x0' : valueToHex(tx.type),
    from: tx.from ?? '',
    to: tx.to ?? '',
    nonce: tx.nonce == null ? '0x0' : valueToHex(tx.nonce),
    chainId: tx.chainId == null ? '0x0' : valueToHex(tx.chainId),
    gas: hex(tx.gasLimit ?? tx.gas) ?? '0x0',
    gasPrice: hex(tx.gasPrice),
    maxFee: hex(tx.maxFeePerGas),
    maxPriorityFee: hex(tx.maxPriorityFeePerGas),
    value: hex(tx.value) ?? '0x0',
    data: typeof tx.data === 'string' ? tx.data : '0x',
    customData: null,
  };
}

function backendTransaction(tx: MultichainTransaction<IncomingTransaction>): TransactionMultichainBackend {
  return tx.evm ? { evm: backendEvm(tx.evm), solana: null } : { evm: null, solana: tx.solana ?? null };
}

function quoteFee(value: NetworkFeeType | null, currency: string): SendQuote['networkFee'] {
  return value ? {
    free: value.free,
    gasUsed: value.gasUsed ?? null,
    amount: value.amount ? { ...value.amount, currency } : null,
    fungible: value.fungible,
  } : null;
}

export function useSendTransaction({
  address,
  formState,
  position,
  resolvedInputAmount,
  network,
  exceedsBalance,
  amountEditPending,
  nftAmountEditable,
  enabled: enabledParam = true,
}: {
  address: string;
  formState: SendFormState2;
  position: FungiblePosition | null;
  resolvedInputAmount: string | null;
  network: NetworkInfo | null;
  exceedsBalance: boolean;
  amountEditPending: boolean;
  nftAmountEditable: boolean;
  enabled?: boolean;
}) {
  const { currency } = useCurrency();
  const source = useHttpClientSource();
  const { preferences } = usePreferences();
  const nftMode = Boolean(formState.nftId);
  const amount = nftMode ? resolveNftRequestAmount(formState.nftAmount, nftAmountEditable) : resolvedInputAmount;
  const data = preferences?.configurableTransactionData && formState.data && isEthereumAddress(address) && !nftMode ? hexlifyTransactionData(formState.data) : undefined;
  const params = useMemo(() => getSendParams({ currency, chain: formState.inputChain, from: address, to: formState.to ?? '', assetId: formState.nftId ?? formState.inputFungibleId ?? '', amount, isNftMode: nftMode, position, data }), [address, amount, currency, data, formState.inputChain, formState.inputFungibleId, formState.nftId, formState.to, nftMode, position]);
  const validAmount = nftMode ? amount != null : Boolean(params.max || isAmountEntered(amount));
  const ready = Boolean(address && formState.inputChain && formState.to && params.assetId && validAmount && !exceedsBalance && network);
  const useBackend = Boolean(network?.flags.supportsSending);
  const backend = useTransactionGetSend(params, { source }, { enabled: enabledParam && ready && useBackend, suspense: false });
  const addressPosition = useMemo(() => position ? fungiblePositionToAddressPosition(position) : null, [position]);
  const legacy = useMemo(() => ({ ...toLegacySendFormState(formState, resolvedInputAmount), data, nonce: undefined, networkFeeSpeed: undefined, maxPriorityFee: undefined, maxFee: undefined, gasPrice: undefined, gasLimit: undefined }), [data, formState, resolvedInputAmount]);
  const localEnabled = enabledParam && ready && !useBackend && Boolean(addressPosition);
  const local = useQuery({ enabled: localEnabled, queryKey: ['prepareSendData/SendForm2', address, addressPosition, legacy], queryFn: () => prepareSendData(address, addressPosition, legacy), staleTime: 20000, retry: 1 });
  const response = selectCurrentSendResponse(backend.data, backend.isPreviousData);
  const result = useMemo<SendTransactionResult | undefined>(() => {
    if (amountEditPending || !ready) return undefined;
    if (useBackend) return response ? { network, sendQuote: { transactionSwap: response.transactionSend, networkFee: quoteFee(response.networkFee, currency) }, inputAmount: response.inputAmount, error: response.error } : undefined;
    if (!local.data) return undefined;
    return { network: local.data.network, sendQuote: { transactionSwap: local.data.transaction ? backendTransaction(local.data.transaction) : null, networkFee: quoteFee(local.data.networkFee, currency) }, inputAmount: null, error: null };
  }, [amountEditPending, currency, local.data, network, ready, response, useBackend]);
  const backendEnabled = enabledParam && ready && useBackend;
  return { data: result, isLoading: amountEditPending || (useBackend ? backendEnabled && backend.isLoading : localEnabled && local.isLoading), isFetching: useBackend ? backend.isFetching : local.isFetching };
}
