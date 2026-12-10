import { nanoid } from 'nanoid';
import type { MultichainTransaction } from '../../../../shared/types/MultichainTransaction';
import { invariant } from '../../../../shared/invariant';
export type LocalAddressAction = Record<string, unknown> & { local: true };
export type LocalActionTransaction = { chain: { id: string; name: string; iconUrl: string }; hash: string | null; explorerUrl: string | null };
export type AnyAddressAction = LocalAddressAction | Record<string, unknown>;
export type ActionApplication = { address: string; dapp: unknown };
export const ZERO_HASH = `0x${'0'.repeat(64)}`;
export const isLocalAddressAction = (action: AnyAddressAction): action is LocalAddressAction => action.local === true;
export function convertAssetToFungible(asset: any) { return asset ? { id: asset.id || asset.asset_code, name: asset.name, symbol: asset.symbol, iconUrl: asset.icon_url || null, implementations: asset.implementations || {}, new: false, verified: asset.is_verified, meta: { circulatingSupply: null, totalSupply: null, price: asset.price?.value || null, marketCap: null, fullyDilutedValuation: null, relativeChange1d: asset.price?.relative_change_24h || null, relativeChange30d: null, relativeChange90d: null, relativeChange365d: null } } : null; }
export function convertNftToNftPreview(nft: any) { return nft ? { chain: nft.chain, contractAddress: nft.contract_address, tokenId: nft.token_id, metadata: { name: nft.metadata?.name || null, content: { imagePreviewUrl: nft.metadata?.content?.image_preview_url || null } } } : null; }
export const getExplorerUrl = (template: string | null, hash: string | null) => template && hash ? template.replace('{HASH}', hash) : null;
const chain = (network: any) => ({ id: network.id, name: network.name, iconUrl: network.iconUrl || '' });
const raw = (transaction: MultichainTransaction | null, network: any) => transaction?.evm ? { ...transaction.evm, chain: network.id, hash: (transaction.evm as any).hash || ZERO_HASH, nonce: -1, value: transaction.evm.value ?? undefined } : { chain: network.id, hash: ZERO_HASH, nonce: -1 };
function common(address: string, type: { value: string; displayValue: string }, content: any, actionTransaction: any, label: any, acts: any[], transaction: MultichainTransaction | null, network: any): LocalAddressAction { return { id: nanoid(), timestamp: Date.now(), address, content, transaction: actionTransaction, acts, status: 'pending', type, label, fee: null, refund: null, local: true, rawTransaction: raw(transaction, network) }; }
export function createSendTokenAddressAction({ transaction, hash, sendAsset, sendAmount, address, network, receiverAddress, explorerUrl }: any): LocalAddressAction {
  const content = { approvals: null, transfers: [{ direction: 'out', amount: sendAmount, fungible: convertAssetToFungible(sendAsset), nft: null }] }, tx = { chain: chain(network), hash, explorerUrl }, label = { contract: null, wallet: receiverAddress ? { address: receiverAddress, name: null, iconUrl: null } : null }, type = { value: 'send', displayValue: 'Send' };
  return common(address, type, content, tx, label, [{ content, status: 'pending', label, rate: null, transaction: tx, type }], transaction, network);
}
export function createSendNFTAddressAction({ transaction, hash, sendAsset, sendAmount, address, network, receiverAddress, explorerUrl }: any): LocalAddressAction {
  const content = { approvals: null, transfers: [{ direction: 'out', amount: sendAmount, fungible: null, nft: convertNftToNftPreview(sendAsset) }] }, tx = { chain: chain(network), hash, explorerUrl }, label = { contract: null, wallet: { address: receiverAddress, name: null, iconUrl: null } }, type = { value: 'send', displayValue: 'Send' };
  return common(address, type, content, tx, label, [{ content, status: 'pending', label, rate: null, transaction: tx, type }], transaction, network);
}
export function createTradeAddressAction({ address, transaction, hash, spendAmount, spendFungible, receiveAmount, receiveFungible, network, rate, explorerUrl, type = 'trade', application = null }: any): LocalAddressAction {
  const display = type === 'deposit' ? 'Deposit' : type === 'withdraw' ? 'Withdraw' : 'Trade', actionType = { value: type, displayValue: display }, content = { approvals: null, transfers: [{ direction: 'out', amount: spendAmount, fungible: spendFungible, nft: null }, { direction: 'in', amount: receiveAmount, fungible: receiveFungible, nft: null }] }, tx = { chain: chain(network), hash, explorerUrl };
  return common(address, actionType, content, tx, application ? { title: 'application', displayTitle: 'Application', wallet: null, contract: application } : null, [{ content, label: null, rate, status: 'pending', type: actionType, transaction: tx }], transaction, network);
}
export function createBridgeAddressAction({ address, transaction, hash, spendAmount, spendFungible, receiveAmount, receiveFungible, inputNetwork, outputNetwork, explorerUrl, receiverAddress, application = null }: any): LocalAddressAction {
  const content = { approvals: null, transfers: [{ direction: 'out', amount: spendAmount, fungible: spendFungible, nft: null }, { direction: 'in', amount: receiveAmount, fungible: receiveFungible, nft: null }] }, inputTx = { chain: chain(inputNetwork), hash, explorerUrl }, outputTx = { chain: chain(outputNetwork), hash, explorerUrl }, send = { value: 'send', displayValue: 'Send' }, secondContent = { approvals: null, transfers: [{ direction: receiverAddress ? 'out' : 'in', amount: receiveAmount, fungible: receiveFungible, nft: null }] };
  const receiverLabel = receiverAddress ? { contract: null, wallet: { address: receiverAddress, name: null, iconUrl: null } } : null;
  const result = common(address, { value: 'send', displayValue: receiverAddress ? 'Send' : 'Bridge' }, content, inputTx, receiverLabel || (application ? { title: 'application', displayTitle: 'Application', wallet: null, contract: application } : null), [{ content, label: null, rate: null, status: 'pending', type: send, transaction: inputTx }, { content: secondContent, label: receiverLabel, rate: null, status: 'pending', type: receiverAddress ? send : { value: 'receive', displayValue: 'Receive' }, transaction: outputTx }], transaction, inputNetwork);
  return result;
}
export function createApproveAddressAction({ transaction, hash, explorerUrl, fungible, amount, network }: any): LocalAddressAction {
  const content = { transfers: null, approvals: [{ fungible, nft: null, collection: null, unlimited: false, amount }] }, tx = { chain: chain(network), hash, explorerUrl }, type = { value: 'approve', displayValue: 'Approve' };
  return common(transaction.from, type, content, tx, null, [{ content, label: null, rate: null, status: 'pending', type, transaction: tx }], { evm: transaction }, network);
}
export function createAcceleratedAddressAction(originalAddressAction: LocalAddressAction, transaction: any): LocalAddressAction {
  invariant(originalAddressAction.rawTransaction, 'Missing initial transaction data to create a cancel transaction');
  const previous = originalAddressAction.rawTransaction as { chain: string; hash: string };
  return { ...originalAddressAction, id: nanoid(), timestamp: Date.now(), local: true, rawTransaction: raw({ evm: transaction }, { id: previous.chain }), relatedTransaction: previous.hash };
}
export function createCancelAddressAction(originalAddressAction: LocalAddressAction, transaction: any): LocalAddressAction {
  invariant(originalAddressAction.rawTransaction, 'Missing initial transaction data to create a cancel transaction');
  const previous = originalAddressAction.rawTransaction as { chain: string; hash: string }, type = { displayValue: 'Send', value: 'send' }, actionTransaction = originalAddressAction.transaction;
  return { id: nanoid(), timestamp: Date.now(), local: true, address: transaction.from, type, label: null, content: null, rawTransaction: raw({ evm: transaction }, { id: previous.chain }), relatedTransaction: previous.hash, fee: null, refund: null, status: 'pending', transaction: actionTransaction, acts: actionTransaction ? [{ content: null, label: null, rate: null, status: 'pending', type, transaction: actionTransaction }] : [] };
}
export function getActionApproval(action: AnyAddressAction) {
  const act = (action as any)?.acts?.length === 1 ? (action as any).acts[0] : null;
  return act?.content?.approvals?.length === 1 && !act.content.transfers ? act.content.approvals[0] : null;
}
