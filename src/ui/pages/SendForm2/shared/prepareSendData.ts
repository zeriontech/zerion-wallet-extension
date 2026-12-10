import BigNumber from 'bignumber.js';
import type { AddressPosition } from 'src/defi-sdk.types';
import { createSendNativeOrContractTransaction } from 'src/modules/ethereum/transactions/createSendTransaction';
import { estimateGasDetailed } from 'src/modules/ethereum/transactions/fetchAndAssignGasPrice';
import { getNetworkFeeEstimation } from 'src/modules/ethereum/transactions/gasPrices/feeEstimation';
import type { GasPriceObject } from 'src/modules/ethereum/transactions/gasPrices/GasPriceObject';
import { uiGetBestKnownTransactionCount } from 'src/modules/ethereum/transactions/getBestKnownTransactionCount/uiGetBestKnownTransactionCount';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import { adjustedCheckEligibility, fetchAndAssignPaymaster } from 'src/modules/ethereum/account-abstraction/fetchAndAssignPaymaster';
import { createChain } from 'src/modules/networks/Chain';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { getBaseAssetDecimals } from 'src/modules/networks/NetworkInfo';
import { Networks } from 'src/modules/networks/Networks';
import { getAddress, getDecimals } from 'src/modules/networks/asset';
import { getNetworksStore } from 'src/modules/networks/networks-store.client';
import { solToBase64 } from 'src/modules/solana/transactions/create';
import type { NetworkFeeType } from 'src/modules/zerion-api/types/NetworkFeeType';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { invariant } from 'src/shared/invariant';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import { isNumeric } from 'src/shared/isNumeric';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import { baseToCommon, commonToBase } from 'src/shared/units/convert';
import { valueToHex } from 'src/shared/units/valueToHex';
import { getAddressType } from 'src/shared/wallet/classifiers';
import { isMatchForEcosystem } from 'src/shared/wallet/shared';
import { toConfiguration } from 'src/ui/shared/forms/networkFeeConfiguration';
import { queryGasPrices } from 'src/ui/shared/requests/useGasPrices';
import { applyConfiguration } from '../../SendTransaction/TransactionConfiguration/applyConfiguration';
import type { EmptyAddressPosition } from './EmptyAddressPosition';
import type { SendFormState } from './SendFormState';
import { buildSolanaTransfer } from './buildSolanaTransfer';

type Prepared = {
  network: NetworkInfo | null;
  transaction: MultichainTransaction<IncomingTransaction> | null;
  paymasterPossible: boolean;
  paymasterEligibility: unknown | null;
  networkFee: NetworkFeeType | null;
};

const empty = (): Prepared => ({ network: null, transaction: null, paymasterPossible: false, paymasterEligibility: null, networkFee: null });

export async function prepareSendData(
  from: string,
  position: AddressPosition | EmptyAddressPosition | null,
  state: SendFormState,
): Promise<Prepared> {
  if (!from || !state.to || !state.tokenChain) return empty();
  if (!isMatchForEcosystem(from, getAddressType(state.to))) throw new Error('Cannot send between Ethereum and Solana wallets');
  const network = await (await getNetworksStore()).fetchNetworkById(state.tokenChain);
  if (!isEthereumAddress(from)) {
    if (state.type === 'nft' || !state.tokenValue || !state.tokenAssetCode || !position) return empty();
    const { tx, fee } = await buildSolanaTransfer(from, state, position, network);
    const decimals = getBaseAssetDecimals(network);
    return {
      network,
      transaction: { solana: solToBase64(tx) },
      paymasterPossible: false,
      paymasterEligibility: null,
      networkFee: fee == null || decimals == null ? null : { free: false, amount: { quantity: baseToCommon(fee, decimals).toFixed(), value: null, usdValue: null }, fungible: network.baseAsset as never },
    };
  }
  if (!state.tokenAssetCode || !state.tokenValue || !position) return empty();
  invariant(position.asset.asset_code === state.tokenAssetCode, 'Position must match formState.tokenAssetCode');
  const chain = createChain(network.id);
  const tokenAddress = getAddress({ asset: position.asset, chain });
  if (tokenAddress === undefined) throw new Error('Token implementation is unknown in selected chain');
  const native = Networks.isNativeAsset(position.asset, network);
  let tx: IncomingTransaction = createSendNativeOrContractTransaction({
    chainId: Networks.getChainId(network),
    from,
    to: state.to,
    inputToken: tokenAddress,
    tokenInterface: native ? 'native' : 'erc20',
    value: commonToBase(state.tokenValue, getDecimals({ asset: position.asset, chain })).toFixed(0, BigNumber.ROUND_DOWN),
  });
  if (state.data && native) tx = { ...tx, data: state.data };
  let expectedGas: number | null = null;
  if (state.gasLimit) {
    invariant(isNumeric(state.gasLimit), 'Gas limit must be numeric');
    tx = { ...tx, gas: valueToHex(state.gasLimit), gasLimit: valueToHex(state.gasLimit) };
  }
  else {
    const estimate = await estimateGasDetailed(tx, network);
    expectedGas = estimate.expectedGas;
    tx = { ...tx, gas: valueToHex(estimate.gas), gasLimit: valueToHex(estimate.gas) };
  }
  const nonce = state.nonce ?? String((await uiGetBestKnownTransactionCount({ address: from, network, defaultBlock: 'pending' })).value);
  const prices = await queryGasPrices(chain);
  tx = applyConfiguration(tx, toConfiguration({ ...state, nonce }), prices);
  let paymasterEligibility: Awaited<ReturnType<typeof adjustedCheckEligibility>> | null = null;
  if (network.flags.supportsSponsoredTransactions) {
    paymasterEligibility = await adjustedCheckEligibility(tx, { source: 'mainnet', apiClient: ZerionAPI });
    if (paymasterEligibility.data.eligible) {
      tx = await fetchAndAssignPaymaster(tx, { source: 'mainnet', apiClient: ZerionAPI });
    }
  }
  const gasPrice: GasPriceObject | null = tx.gasPrice
    ? { classic: Number(tx.gasPrice), eip1559: null, optimistic: null }
    : tx.maxFeePerGas && tx.maxPriorityFeePerGas
      ? { classic: null, eip1559: { maxFee: Number(tx.maxFeePerGas), priorityFee: Number(tx.maxPriorityFeePerGas) }, optimistic: null }
      : null;
  const gas = Number(tx.gas ?? tx.gasLimit ?? 0);
  const fee = await getNetworkFeeEstimation({ transaction: tx, address: from, gas: gas || null, expectedGas, gasPrices: prices, gasPrice });
  if (!paymasterEligibility && native && position.quantity && commonToBase(state.tokenValue, getDecimals({ asset: position.asset, chain })).eq(position.quantity) && fee) {
    const adjusted = new BigNumber(position.quantity).minus(fee.maxFee ?? fee.estimatedFee);
    if (adjusted.gt(0)) tx = { ...tx, value: valueToHex(adjusted.toFixed(0)) };
  }
  const decimals = getBaseAssetDecimals(network);
  const networkFee = fee && decimals != null ? { free: false, gasUsed: expectedGas, amount: { quantity: baseToCommon(fee.estimatedFee, decimals).toFixed(), value: null, usdValue: null }, fungible: null } satisfies NetworkFeeType : null;
  return { network, transaction: { evm: tx }, paymasterPossible: network.flags.supportsSponsoredTransactions, paymasterEligibility, networkFee };
}
