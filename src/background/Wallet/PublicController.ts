import { ethers } from 'ethers';
import { nanoid } from 'nanoid';
import type { NotificationWindow, NotificationWindowProps } from 'src/background/NotificationWindow/NotificationWindow';
import { INTERNAL_SYMBOL_CONTEXT } from 'src/background/constants';
import { InvalidParams, MethodNotImplemented, OriginNotAllowed, SwitchChainError, UserRejected, UserRejectedTxSignature } from 'src/shared/errors/errors';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import { sanitizeTypedDataRaw } from 'src/modules/ethereum/message-signing/prepareTypedData';
import type { AddEthereumChainParameter } from 'src/modules/ethereum/types/AddEthereumChainParameter';
import { getNetworksStore } from 'src/modules/networks/networks-store.background';
import { phishingDefenceService } from 'src/modules/phishing-defence/phishing-defence-service';
import { base64ToUint8Array } from 'src/modules/crypto';
import { isSolanaAddress } from 'src/modules/solana/shared';
import type { SolSignTransactionResult } from 'src/modules/solana/transactions/SolTransactionResponse';
import type { ChannelContext } from 'src/shared/types/ChannelContext';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { isKnownDapp } from 'src/shared/dapps/known-dapps';
import { invariant } from 'src/shared/invariant';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { normalizeChainId } from 'src/shared/normalizeChainId';
import { getWalletNameFlagsByOrigin } from 'src/shared/preferences-helpers';
import { isDeviceAccount } from 'src/shared/types/validators';
import { isMatchForEcosystem } from 'src/shared/wallet/shared';
import { emitter } from '../events';
import type { PublicMethodParams, Wallet } from './Wallet';

interface Web3WalletPermission { parentCapability: string; date?: number; }

export class PublicController {
  public notificationWindow: NotificationWindow;

  constructor(public wallet: Wallet, { notificationWindow }: { notificationWindow: NotificationWindow }) {
    this.notificationWindow = notificationWindow;
  }

  private async safeOpen<T>(origin: string, props: NotificationWindowProps<T>) {
    const id = await this.notificationWindow.open(props);
    void phishingDefenceService.checkDapp(origin).then((result) => {
      if (result.status === 'phishing' && !result.isWhitelisted) {
        void phishingDefenceService.blockOriginWithWarning(origin);
        this.notificationWindow.emit('reject', { id, error: new UserRejected('Malicious DApp') });
      }
    });
  }

  async showCorrectEcosystemWalletSelection(input: { context?: Partial<ChannelContext>; ecosystem: BlockchainType }) {
    const selected = this.wallet.readCurrentAddress();
    if (selected && isMatchForEcosystem(selected, input.ecosystem)) return;
    invariant(input.context?.origin, 'This method requires origin');
    const origin = input.context.origin;
    return new Promise<void>((resolve, reject) => this.safeOpen(origin, {
      route: '/selectConnectedWallet',
      search: `?origin=${encodeURIComponent(origin)}&ecosystem=${input.ecosystem}`,
      requestId: `${origin}:ecosystem-switch:${nanoid()}`,
      tabId: input.context?.tabId ?? null,
      onResolve: async ({ address }: { address: string }) => {
        invariant(isMatchForEcosystem(address, input.ecosystem), 'Selected address does not match required ecosystem');
        await this.wallet.setCurrentAddress({ params: { address }, context: INTERNAL_SYMBOL_CONTEXT });
        resolve();
      },
      onDismiss: () => reject(new UserRejected('User rejected ecosystem wallet switch')),
    }));
  }

  private async account(context: Partial<ChannelContext> | undefined, ecosystem: BlockchainType) {
    this.wallet.ensureCurrentAddress();
    await this.showCorrectEcosystemWalletSelection({ context, ecosystem });
    const currentAddress = this.wallet.ensureCurrentAddress();
    if (!this.wallet.allowedOrigin(context, currentAddress)) throw new OriginNotAllowed();
    return { currentAddress, origin: context!.origin!, tabId: context!.tabId || null };
  }

  private async signingDialog<T>(input: {
    origin: string; tabId: number | null; id: string | number; ecosystem: BlockchainType;
    route: string; search: string;
  }): Promise<T> {
    const wallet = this.wallet.getCurrentWalletSync({ context: INTERNAL_SYMBOL_CONTEXT });
    const preferences = await this.wallet.getGlobalPreferences({ context: INTERNAL_SYMBOL_CONTEXT });
    const device = wallet ? isDeviceAccount(wallet) : false;
    return new Promise<T>((resolve, reject) => this.safeOpen<T>(input.origin, {
      requestId: `${input.origin}:${input.id}`, route: input.route, search: input.search,
      tabId: input.tabId, height: input.ecosystem === 'evm' && device ? 800 : undefined,
      type: device && preferences.bluetoothSupportEnabled ? 'tab' : undefined,
      onResolve: resolve,
      onDismiss: () => reject(new UserRejectedTxSignature()),
    }));
  }

  async eth_accounts({ context }: PublicMethodParams) {
    const address = this.wallet.readCurrentAddress();
    return address && this.wallet.allowedOrigin(context, address) ? [address] : [];
  }

  async sol_connect({ context, id }: PublicMethodParams) {
    invariant(context?.origin, 'This method requires origin');
    return this.eth_requestAccounts({ context, id, params: [] }, { ecosystem: 'solana' });
  }
  async sol_disconnect({ context }: PublicMethodParams) {
    invariant(context?.origin, 'This method requires origin');
    return this.wallet.removeSolanaPermissions({ context: INTERNAL_SYMBOL_CONTEXT, params: { origin: context.origin } });
  }
  async sol_signTransaction(input: PublicMethodParams<{ txBase64: string; clientScope?: string }>) {
    return this.sol_signAndSendTransaction({ ...input, params: { ...input.params, method: 'signTransaction' } });
  }
  async sol_signAndSendTransaction({ id, params, context }: PublicMethodParams<{
    txBase64: string; clientScope?: string; method?: 'signAndSendTransaction' | 'signTransaction';
  }>): Promise<SolSignTransactionResult> {
    const owner = await this.account(context, 'solana');
    const query = new URLSearchParams({ origin: owner.origin, transaction: params.txBase64,
      ecosystem: 'solana', method: params.method ?? 'signAndSendTransaction' });
    if (params.clientScope) query.append('clientScope', params.clientScope);
    return this.signingDialog({ ...owner, id, ecosystem: 'solana', route: '/sendTransaction', search: `?${query}` });
  }
  async sol_signAllTransactions({ id, params, context }: PublicMethodParams<{ transactionsBase64: string[]; clientScope?: string }>): Promise<SolSignTransactionResult[]> {
    const owner = await this.account(context, 'solana');
    const query = new URLSearchParams({ origin: owner.origin, transactions: JSON.stringify(params.transactionsBase64), ecosystem: 'solana', method: 'signAllTransactions' });
    if (params.clientScope) query.append('clientScope', params.clientScope);
    return this.signingDialog({ ...owner, id, ecosystem: 'solana', route: '/sendTransaction', search: `?${query}` });
  }
  async sol_signMessage({ id, params, context }: PublicMethodParams<{ messageSerialized: string; clientScope?: string }>) {
    const owner = await this.account(context, 'solana');
    invariant(isSolanaAddress(owner.currentAddress));
    const query = new URLSearchParams({ method: 'signMessage', origin: owner.origin,
      message: ethers.hexlify(base64ToUint8Array(params.messageSerialized)) });
    if (params.clientScope) query.append('clientScope', params.clientScope);
    return this.signingDialog({ ...owner, id, ecosystem: 'solana', route: '/signMessage', search: `?${query}` });
  }

  async eth_requestAccounts(
    { context, id, params }: PublicMethodParams<[] | [{ nonEip6963Request?: boolean }] | null>,
    options: { ecosystem: BlockchainType } = { ecosystem: 'evm' },
  ): Promise<string[]> {
    const selected = this.wallet.readCurrentAddress();
    if (selected && isMatchForEcosystem(selected, options.ecosystem) && this.wallet.allowedOrigin(context, selected)) {
      emitter.emit('requestAccountsResolved', { origin: context.origin, address: selected, explicitly: false });
      return [isEthereumAddress(selected) ? selected.toLowerCase() : selected];
    }
    if (!context?.origin) throw new Error('This method requires origin');
    const origin = context.origin;
    return new Promise((resolve, reject) => this.safeOpen(origin, {
      route: '/requestAccounts',
      search: `?origin=${origin}&nonEip6963Request=${params?.[0]?.nonEip6963Request ? 'yes' : 'no'}&ecosystem=${options.ecosystem}`,
      requestId: `${origin}:${id}`, tabId: context.tabId || null,
      onResolve: async (result: { address: string; origin: string }) => {
        invariant(result.address, 'Invalid arguments: missing address');
        invariant(result.origin, 'Invalid arguments: missing origin');
        invariant(result.origin === origin, 'Resolved origin mismatch');
        invariant(isMatchForEcosystem(result.address, options.ecosystem), 'Wrong addr for ecosystem');
        if (normalizeAddress(result.address) !== normalizeAddress(this.wallet.ensureCurrentAddress())) {
          await this.wallet.setCurrentAddress({ params: { address: result.address }, context: INTERNAL_SYMBOL_CONTEXT });
        }
        await this.wallet.acceptOrigin({ params: { origin, address: result.address }, context: INTERNAL_SYMBOL_CONTEXT });
        const accounts = await this.eth_accounts({ context, id });
        emitter.emit('requestAccountsResolved', { origin, address: result.address, explicitly: true });
        resolve(accounts.map(normalizeAddress));
      },
      onDismiss: () => reject(new UserRejected('User Rejected the Request')),
    }));
  }

  async eth_chainId({ context }: PublicMethodParams): Promise<string> {
    if (!context?.origin) throw new Error('Unknown sender origin');
    return this.wallet.getChainIdForOrigin({ origin: context.origin });
  }
  async net_version(input: PublicMethodParams) { return String(parseInt(await this.eth_chainId(input))); }

  async eth_sendTransaction({ params, context, id }: PublicMethodParams<[IncomingTransaction, { clientScope?: string }?]>) {
    const owner = await this.account(context, 'evm');
    const transaction = params[0];
    invariant(transaction, () => new InvalidParams());
    const query = new URLSearchParams({ origin: owner.origin, transaction: JSON.stringify(transaction) });
    if (params[1]?.clientScope) query.append('clientScope', params[1].clientScope);
    await this.wallet.ensureTestnetModeForTx({ transaction, initiator: owner.origin, tabId: owner.tabId });
    return this.signingDialog({ ...owner, id, ecosystem: 'evm', route: '/sendTransaction', search: `?${query}` });
  }

  async eth_signTypedData_v4({ context, params: [address, data], id }: PublicMethodParams<[string, TypedData | string]>) {
    const owner = await this.account(context, 'evm');
    if (normalizeAddress(address) !== normalizeAddress(owner.currentAddress)) {
      throw new Error(`Address parameter is different from currently selected address. Expected: ${owner.currentAddress}, received: ${address}`);
    }
    const query = new URLSearchParams({ origin: owner.origin, typedDataRaw: sanitizeTypedDataRaw(data), method: 'eth_signTypedData_v4' });
    return this.signingDialog({ ...owner, id, ecosystem: 'evm', route: '/signTypedData', search: `?${query}` });
  }
  async eth_signTypedData() { throw new MethodNotImplemented('eth_signTypedData: Not Implemented'); }
  async eth_sign() { throw new MethodNotImplemented('eth_sign: Not Implemented'); }

  async personal_sign({ id, params, context }: PublicMethodParams<[string, string, string, { clientScope?: string }?]>) {
    if (!params.length) throw new InvalidParams();
    const owner = await this.account(context, 'evm');
    let address: string;
    let message: string;
    if (isEthereumAddress(params[1])) [message, address] = [params[0], params[1]];
    else if (isEthereumAddress(params[0])) [address, message] = [params[0], params[1]];
    else throw new Error(`Address is required for "personal_sign" method. Received [${params[0]}, ${params[1]}]`);
    if (normalizeAddress(address) !== normalizeAddress(owner.currentAddress)) {
      throw new Error(`Address parameter is different from currently selected address. Received: ${address}`);
    }
    const query = new URLSearchParams({ method: 'personal_sign', origin: owner.origin, message });
    if (params[3]?.clientScope) query.append('clientScope', params[3].clientScope);
    return this.signingDialog({ ...owner, id, ecosystem: 'evm', route: '/signMessage', search: `?${query}` });
  }

  async wallet_switchEthereumChain({ params, context, id }: PublicMethodParams<[{ chainId?: string | number }]>): Promise<null | object> {
    if (!context?.origin) throw new OriginNotAllowed();
    invariant(params[0], () => new InvalidParams());
    invariant(params[0].chainId, 'ChainId is a required param for wallet_switchEthereumChain method');
    const chainId = normalizeChainId(params[0].chainId);
    await this.wallet.ensureTestnetModeForChainId(chainId, context.tabId || null);
    const store = getNetworksStore(await this.wallet.getPreferences({ context: INTERNAL_SYMBOL_CONTEXT }));
    const networks = await store.loadNetworksByChainId(chainId);
    const origin = context.origin;
    const change = () => {
      const chain = networks.getChainById(chainId);
      this.wallet.setChainForOrigin({ evmChain: chain, origin });
      this.wallet.addVisitedEthereumChainInternal(chain);
    };
    const selected = this.wallet.readCurrentAddress();
    if (!selected || !this.wallet.allowedOrigin(context, selected)) {
      return new Promise((resolve, reject) => this.safeOpen(origin, {
        requestId: `${origin}:${id}`, route: '/switchEthereumChain',
        search: `?origin=${origin}&chainId=${chainId}`, tabId: context.tabId || null,
        onResolve: () => { change(); setTimeout(() => resolve(null)); },
        onDismiss: () => reject(new UserRejected('User Rejected the Request')),
      }));
    }
    if (chainId === await this.wallet.getChainIdForOrigin({ origin })) return null;
    try { change(); return new Promise((resolve) => setTimeout(() => resolve(null))); }
    catch (error) {
      emitter.emit('switchChainError', chainId, origin, error);
      throw new SwitchChainError(`Chain not configured: ${params[0].chainId}`);
    }
  }

  async wallet_getWalletNameFlags({ params: { origin } }: PublicMethodParams<{ origin: string }>) {
    return getWalletNameFlagsByOrigin(await this.wallet.getGlobalPreferences({ context: INTERNAL_SYMBOL_CONTEXT }), origin);
  }
  async wallet_registerEip6963Support({ context }: PublicMethodParams) {
    invariant(context?.origin, 'This method requires origin');
    emitter.emit('eip6963SupportDetected', { origin: context.origin });
  }
  async wallet_getGlobalPreferences() { return this.wallet.getGlobalPreferences({ context: INTERNAL_SYMBOL_CONTEXT }); }

  private permission(params: [{ [name: string]: unknown }]): Web3WalletPermission[] {
    if (params?.[0] && 'eth_accounts' in params[0]) return [{ parentCapability: 'eth_accounts' }];
    throw new InvalidParams();
  }
  async wallet_requestPermissions({ id, context, params }: PublicMethodParams<[{ [name: string]: unknown }]>) {
    await this.eth_requestAccounts({ context, id, params: [] });
    return this.permission(params);
  }
  async wallet_getPermissions({ context }: PublicMethodParams): Promise<Web3WalletPermission[]> {
    const address = this.wallet.readCurrentAddress();
    return address && this.wallet.allowedOrigin(context, address) ? [{ parentCapability: 'eth_accounts' }] : [];
  }
  async wallet_addEthereumChain({ id, context, params }: PublicMethodParams<[AddEthereumChainParameter]>) {
    invariant(context?.origin, 'This method requires origin');
    invariant(params[0], () => new InvalidParams());
    const chainId = normalizeChainId(params[0].chainId);
    await this.wallet.ensureTestnetModeForChainId(chainId, context.tabId || null);
    const normalized = { ...params[0], chainId };
    const store = getNetworksStore(await this.wallet.getPreferences({ context: INTERNAL_SYMBOL_CONTEXT }));
    const networks = await store.loadNetworksByChainId(chainId);
    if (!networks.hasMatchingConfig(normalized)) {
      await new Promise<void>((resolve, reject) => this.safeOpen(context.origin!, {
        requestId: `${context.origin}:${id}`, route: '/addEthereumChain',
        search: `?${new URLSearchParams({ origin: context.origin!, addEthereumChainParameter: JSON.stringify(normalized) })}`,
        tabId: context.tabId || null, onResolve: () => resolve(), onDismiss: () => reject(new UserRejected()),
      }));
    }
    return this.wallet_switchEthereumChain({ id, context, params: [{ chainId }] });
  }
  async wallet_isKnownDapp({ context }: PublicMethodParams<{ origin: string }>) {
    invariant(context?.origin, 'This method requires origin');
    return isKnownDapp({ origin: context.origin });
  }
}
