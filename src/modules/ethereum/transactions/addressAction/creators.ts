import { nanoid } from 'nanoid';
import { v5ToPlainTransactionResponse } from '../../../../background/Wallet/model/ethers-v5-types';
import { capitalize } from '../../../../shared/capitalize';
import { invariant } from '../../../../shared/invariant';
import { normalizeChainId } from '../../../../shared/normalizeChainId';
import { baseToCommon } from '../../../../shared/units/convert';
import { valueToHex } from '../../../../shared/units/valueToHex';
import { parseSolanaTransaction } from '../../../solana/transactions/parseSolanaTransaction';
import { solFromBase64 } from '../../../solana/transactions/create';
import { createChain } from '../../../networks/Chain';
import { getDecimals } from '../../../networks/asset';
import { UnsupportedNetwork } from '../../../networks/errors';
import { getTransactionObjectStatus } from '../getTransactionObjectStatus';
import { describeTransaction } from '../describeTransaction';
import type { AssetQuery } from './fetchAssetFromAPI';
import { fetchAssetFromAPI } from './fetchAssetFromAPI';
import { convertAssetToFungible, getExplorerUrl, ZERO_HASH, type LocalAddressAction } from './addressActionMain';

export type LocalActionContentRequest = { transactionAction: any; assetQuery: AssetQuery; fillActs: boolean };
export type LocalActionWithContentRequest = { addressAction: LocalAddressAction; contentRequest: LocalActionContentRequest | null };

export function getActionAssetQuery(action: any, currency: string): AssetQuery | null | undefined {
  if (action.type === 'send' || action.type === 'execute') {
    if (!action.amount) return null;
    return action.isNativeAsset
      ? { isNative: true, id: action.assetId, address: action.assetAddress, currency }
      : { isNative: false, address: action.assetAddress, currency };
  }
  if (action.type === 'revoke' || action.type === 'approve') return { isNative: false, address: action.assetAddress, currency };
  return undefined;
}

export function buildActionContent(action: any, asset: any, currency: string): any {
  const fungible = convertAssetToFungible(asset);
  if (action.type === 'revoke') {
    return { transfers: null, approvals: [{ fungible, nft: null, collection: null, unlimited: false, amount: null }] };
  }
  if ((action.type === 'send' || action.type === 'execute') && !action.amount) return null;
  if (action.type !== 'send' && action.type !== 'execute' && action.type !== 'approve') return undefined;
  const quantity = baseToCommon(action.amount, getDecimals({ asset, chain: action.chain }));
  const amount = {
    currency,
    usdValue: null,
    quantity: quantity.toFixed(),
    value: asset.price?.value == null ? null : quantity.multipliedBy(asset.price.value).toNumber(),
  };
  return action.type === 'approve'
    ? { transfers: null, approvals: [{ fungible, nft: null, collection: null, unlimited: false, amount }] }
    : { approvals: null, transfers: [{ direction: 'out', fungible, nft: null, amount }] };
}

export async function createActionContent(action: any, currency: string, source: string) {
  const query = getActionAssetQuery(action, currency);
  if (!query) return null;
  const asset = await fetchAssetFromAPI(query, source);
  return asset ? buildActionContent(action, asset, currency) : null;
}

export function applyLocalActionContent(addressAction: LocalAddressAction, request: LocalActionContentRequest, content: any): LocalAddressAction {
  return {
    ...addressAction,
    content,
    acts: request.fillActs ? ((addressAction.acts as any[])?.map((act) => ({ ...act, content })) ?? null) : addressAction.acts,
  };
}

const actionLabel = (action: any) => {
  const title = action.type === 'send' ? 'to' : action.type === 'deploy' ? 'from' : 'application';
  return {
    title,
    displayTitle: capitalize(title),
    wallet: action.type === 'send' ? { address: action.receiverAddress, name: action.receiverAddress, iconUrl: null } : null,
    contract: action.type === 'send' ? null : {
      address: action.contractAddress,
      dapp: { id: action.contractAddress, name: action.contractAddress, iconUrl: null, url: null },
    },
  };
};

async function evmAction(item: any, loadNetworkByChainId: (id: any) => Promise<any>, currency: string): Promise<LocalActionWithContentRequest> {
  invariant(item.hash, 'Must be evm tx');
  const chainId = normalizeChainId(item.transaction.chainId);
  const networks = await loadNetworkByChainId(chainId);
  let network = null;
  try { network = networks.getNetworkById(chainId); }
  catch (error) { if (!(error instanceof UnsupportedNetwork)) throw error; }

  const normalized = { ...v5ToPlainTransactionResponse(item.transaction), chainId };
  const interpretation = network ? describeTransaction(normalized, { networks, chain: createChain(network.id) }) : null;
  const fallbackLabel = interpretation ? actionLabel(interpretation) : null;
  const stored = item.addressAction;
  const assetQuery = interpretation && !stored?.content ? getActionAssetQuery(interpretation, currency) : null;
  const contentRequest = assetQuery ? { transactionAction: interpretation, assetQuery, fillActs: !stored?.acts } : null;
  const content = stored?.content || null;
  const status = getTransactionObjectStatus(item);
  const chain = {
    id: network?.id || valueToHex(item.transaction.chainId),
    name: network?.name || valueToHex(item.transaction.chainId),
    iconUrl: network?.iconUrl || '',
  };
  const transaction = { hash: item.hash, chain, explorerUrl: getExplorerUrl(network?.explorer?.txUrl || null, item.hash) };
  const fallbackType = { value: interpretation?.type || 'execute', displayValue: capitalize(interpretation?.type || 'execute') };
  const fallbackActs = [{ content, rate: null, status, label: fallbackLabel, type: fallbackType, transaction }];
  const addressAction: LocalAddressAction = {
    id: item.hash,
    address: item.transaction.from,
    timestamp: item.timestamp ?? Date.now(),
    status,
    transaction,
    rawTransaction: { ...normalized, hash: item.hash, chain: network?.id || valueToHex(item.transaction.chainId), nonce: Number(item.transaction.nonce) || 0 },
    local: true,
    relatedTransaction: item.relatedTransactionHash,
    label: stored?.label || fallbackLabel,
    type: stored?.type || fallbackType,
    refund: stored?.refund || null,
    fee: stored?.fee || null,
    acts: stored?.acts || fallbackActs,
    content,
  };
  return { addressAction, contentRequest };
}

function solanaAction(item: any, currency: string): LocalAddressAction {
  invariant(item.signature, 'Must be solana tx');
  const parsed = item.addressAction || parseSolanaTransaction(item.publicKey, solFromBase64(item.solanaBase64), currency);
  return { ...parsed, timestamp: item.timestamp, status: getTransactionObjectStatus(item), local: true, rawTransaction: null };
}

export async function pendingTransactionToAddressAction(item: any, loadNetworkByChainId: (id: any) => Promise<any>, currency: string): Promise<LocalActionWithContentRequest> {
  if (item.hash) return evmAction(item, loadNetworkByChainId, currency);
  if (item.signature) return { addressAction: solanaAction(item, currency), contentRequest: null };
  throw new Error('Unexpected TransactionObject');
}

export async function incomingTxToIncomingAddressAction(item: any, transactionAction: any, networks: any, currency: string, source: string): Promise<LocalAddressAction> {
  const network = networks.getNetworkById(normalizeChainId(item.transaction.chainId));
  const label = actionLabel(transactionAction);
  const content = await createActionContent(transactionAction, currency, source);
  const type = { value: transactionAction.type, displayValue: capitalize(transactionAction.type) };
  const transaction = { hash: ZERO_HASH, chain: { id: network.id, name: network.name, iconUrl: network.iconUrl || '' }, explorerUrl: null };
  const act = { content, rate: null, status: 'pending', label, type, transaction };
  return {
    id: nanoid(), local: true, address: item.transaction.from, status: 'pending',
    rawTransaction: { hash: ZERO_HASH, chain: network.id, nonce: item.transaction.nonce ?? -1 },
    timestamp: item.timestamp ?? Date.now(), label, type, content, fee: null, refund: null,
    transaction, acts: [act],
  };
}
