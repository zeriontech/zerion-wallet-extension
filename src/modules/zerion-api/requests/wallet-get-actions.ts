import type { ClientOptions } from '../shared';
import { CLIENT_DEFAULTS, ZerionHttpClient } from '../shared';
import type { Fungible } from '../types/Fungible';
import type { SignedPermit } from './wallet-prepare-permits';
import type { ZerionApiContext } from '../zerion-api-bare';
import { normalizePendingLists, PENDING_ACTION_STATUSES } from './wallet-get-actions-pending.normalize';

export type NFTPreview = { chain: string; contractAddress: string; tokenId: string; metadata: { name: string | null; content: { imagePreviewUrl: string | null } | null } | null };
export type Collection = { id: string | null; name: string | null; iconUrl: string | null };
export type ActionType = 'execute' | 'send' | 'receive' | 'mint' | 'burn' | 'deposit' | 'withdraw' | 'trade' | 'approve' | 'revoke' | 'deploy' | 'cancel' | 'borrow' | 'repay' | 'stake' | 'unstake' | 'claim' | 'batch_execute';
export interface Payload { currency: string; addresses: string[]; permits?: SignedPermit[]; cursor?: string; limit?: number; chain?: string; actionTypes?: ActionType[]; assetTypes?: ('fungible' | 'nft')[]; fungibleId?: string; searchQuery?: string; includeSpam?: boolean; includePending?: boolean; since?: number }
type Wallet = { name: string | null; iconUrl: string | null; address: string; premium?: boolean; trackable?: boolean };
type DApp = { id: string; name: string; iconUrl: string | null; url: string | null };
export type ActionLabel = { title?: 'to' | 'from' | 'application'; displayTitle?: string; wallet?: Wallet | null; contract: { address: string; dapp: DApp } | null };
export type Amount = { currency: string; quantity: string; value: number | null; usdValue: number | null; encrypted?: boolean };
export type ActionFee = { free: boolean; amount: Amount; fungible: Fungible | null };
export type ActionDirection = 'in' | 'out';
export type Transfer = { direction: ActionDirection; amount: Amount | null; fungible: Fungible | null; nft: NFTPreview | null };
export type Approval = { unlimited: boolean; amount: Amount | null; fungible: Fungible | null; nft: NFTPreview | null; collection: Collection | null };
export type ActionContent = { transfers: Transfer[] | null; approvals: Approval[] | null };
export type ActionChain = { id: string; name: string; iconUrl: string | null };
export type ActionTransaction = { chain: ActionChain; hash: string; explorerUrl: string | null; nonce?: number | null; sender?: string | null };
export type ActionRate = { value: number; symbol: string }[];
export type ActionStatus = 'confirmed' | 'failed' | 'pending' | 'dropped';
type Act = { type: { value: ActionType; displayValue: string }; label: ActionLabel | null; content: ActionContent | null; rate: ActionRate | null; status: ActionStatus; transaction: ActionTransaction };
export type AddressAction = { address: string; id: string; timestamp: number; status: ActionStatus; type: { value: ActionType; displayValue: string }; label: ActionLabel | null; fee: ActionFee | null; refund: { amount: Amount; fungible: Fungible | null } | null; acts: Act[] | null; content: ActionContent | null; transaction: ActionTransaction | null };
export type ActionWithoutTimestamp = Omit<AddressAction, 'timestamp'>;
export type PendingActionStatus = (typeof PENDING_ACTION_STATUSES)[number];
export type PendingAct = Omit<Act, 'status'> & { status: ActionStatus | PendingActionStatus | '' };
export type PendingActTransactionWire = Omit<PendingAct['transaction'], 'hash'> & { hash: string | null };
export type PendingActWire = Omit<PendingAct, 'status' | 'transaction'> & { status?: PendingAct['status']; transaction?: PendingActTransactionWire | null };
export type PendingActionWire = Omit<AddressAction, 'status' | 'acts'> & { status?: string | null; acts: PendingActWire[]; availableAt?: number | null; expiresAt?: number | null };
export type PendingAction = Omit<AddressAction, 'status' | 'acts'> & { status: PendingActionStatus; acts: PendingAct[]; pendingActionId: string; timestamp: number; availableAt: number | null; expiresAt: number | null };
export interface Response { data: AddressAction[]; pending: PendingAction[]; unsigned: PendingAction[]; pendingListsAvailable: boolean; meta: { pagination: { cursor: string } } | null; errors?: { title: string; detail: string }[] }
export type WalletActionsWireResponse = Omit<Response, 'pending' | 'unsigned' | 'pendingListsAvailable'> & { pending?: PendingActionWire[] | null; unsigned?: PendingActionWire[] | null };
export { PENDING_ACTION_STATUSES, normalizePendingList } from './wallet-get-actions-pending.normalize';

export async function walletGetActions(this: ZerionApiContext, params: Payload, options: ClientOptions = CLIENT_DEFAULTS): Promise<Response> {
  if (!params.addresses.length) throw new Error('Addresses param is empty');
  const provider = await this.getAddressProviderHeader(params.addresses[0]);
  const { includePending, ...rest } = params;
  const body = includePending && !params.cursor ? { ...rest, includePending } : rest;
  const result = await ZerionHttpClient.post<WalletActionsWireResponse>({ endpoint: 'wallet/get-actions/v1', body: JSON.stringify(body), headers: { 'Zerion-Wallet-Provider': provider }, ...options }, this.getKyOptions());
  const { pending, unsigned, ...common } = result;
  return { ...common, data: common.data.map((x) => ({ ...x, timestamp: x.timestamp * 1000 })), ...normalizePendingLists({ pending, unsigned }) };
}
