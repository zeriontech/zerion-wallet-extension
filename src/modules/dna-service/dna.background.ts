import ky from 'ky';
import { createNanoEvents } from 'nanoevents';
import { v4 as uuid, v5 as stableUuid } from 'uuid';
import type { Account } from 'src/background/account/Account';
import { INTERNAL_SYMBOL_CONTEXT } from 'src/background/Wallet/Wallet';
import { BrowserStorage } from 'src/background/webapis/storage';
import { emitter } from 'src/background/events';
import { ensureSolanaResult } from 'src/modules/shared/transactions/helpers';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { omit } from 'src/shared/omit';
import { version } from 'src/shared/packageVersion';
import type { Wallet } from 'src/shared/types/Wallet';
import { isReadonlyContainer } from 'src/shared/types/validators';
import { WalletOrigin } from 'src/shared/WalletOrigin';
import type { DnaAction } from './types';

type QueuedAction = DnaAction & { timestamp: number };

const queueKey = 'actionDnaQueue-22-12-2021';
const allWalletsKey = 'registerAllWalletsInvoked-14-10-2024';
const endpoint = 'https://dna.zerion.io/api/v1/actions';
const maximumAge = 86_400_000;

export const dnaServiceEmitter = createNanoEvents<{
  registerSuccess(action: DnaAction): void;
  registerError(error: Error, action: DnaAction): void;
}>();

export class DnaService {
  private sending = false;

  constructor(private readonly options: { getWallet: () => Wallet }) {}

  async pushAction(action: DnaAction) {
    const queue = await BrowserStorage.get<QueuedAction[]>(queueKey);
    await BrowserStorage.set(queueKey, [
      ...(queue ?? []),
      { ...action, timestamp: Date.now() },
    ]);
    return new Promise<void>((resolve, reject) => {
      void this.tryRegisterAction();
      const unsubscribe = [
        dnaServiceEmitter.on('registerSuccess', (registered) => {
          if (registered.id !== action.id) return;
          unsubscribe.forEach((remove) => remove());
          resolve();
        }),
        dnaServiceEmitter.on('registerError', (error) => {
          unsubscribe.forEach((remove) => remove());
          reject(error);
        }),
      ];
    });
  }

  private async nextAction() {
    const queue = await BrowserStorage.get<QueuedAction[]>(queueKey);
    if (!queue?.length) return null;
    const now = Date.now();
    while (queue[0] && (!queue[0].timestamp || now - queue[0].timestamp > maximumAge)) {
      queue.shift();
    }
    await BrowserStorage.set(queueKey, queue);
    return queue[0] ? omit(queue[0], ['timestamp']) : null;
  }

  private async removeFirstAction() {
    const queue = await BrowserStorage.get<QueuedAction[]>(queueKey);
    queue?.shift();
    await BrowserStorage.set(queueKey, queue);
    void this.tryRegisterAction();
  }

  private async send(action: DnaAction) {
    this.sending = true;
    try {
      await ky.post(endpoint, {
        retry: { limit: 3, methods: ['post'] },
        headers: { 'Z-Proof': uuid() },
        body: JSON.stringify(action),
      }).json();
      void this.removeFirstAction();
      this.sending = false;
      dnaServiceEmitter.emit('registerSuccess', action);
      return { success: true };
    } catch (value) {
      this.sending = false;
      const error = value instanceof Error ? value : new Error(String(value));
      dnaServiceEmitter.emit('registerError', error, action);
      return { success: false };
    }
  }

  async tryRegisterAction() {
    if (this.sending) return { success: false };
    const action = await this.nextAction();
    return action ? this.send(action) : { success: false };
  }

  async registerWallet({
    params: { address, origin = WalletOrigin.imported },
  }: {
    params: { address: string; origin?: WalletOrigin };
  }) {
    return this.pushAction({
      address: normalizeAddress(address),
      id: uuid(),
      payload: {
        registerWallet: {
          imported: origin === WalletOrigin.imported,
          platform: 'extension',
          version,
        },
      },
    });
  }

  async registerTransaction(input: { address: string; hash: string; chain: string }) {
    return this.pushAction({
      address: normalizeAddress(input.address),
      id: stableUuid(
        `sign(${input.chain}, ${input.hash})`,
        'ddf8b936-fec5-48b3-a258-a73dcd897f0a',
      ),
      payload: {
        signTx: {
          network: input.chain,
          platform: 'extension',
          txHash: input.hash,
          version,
        },
      },
    });
  }

  async gm({ params: { address } }: { params: { address: string } }) {
    return this.pushAction({
      address: normalizeAddress(address),
      id: uuid(),
      payload: { gm: {} },
    });
  }

  async claimPerk({ params }: {
    params: {
      actionId: string;
      address: string;
      tokenId: string;
      backgroundId: number;
      signature: string;
    };
  }) {
    return this.pushAction({
      address: normalizeAddress(params.address),
      id: params.actionId,
      payload: {
        claimPerk: {
          extensionBackground: {
            tokenId: params.tokenId,
            backgroundId: params.backgroundId,
            signature: params.signature,
          },
        },
      },
    });
  }

  async developerOnly_resetActionQueue() {
    return await BrowserStorage.set(queueKey, []);
  }

  async registerAllWallets() {
    if (await BrowserStorage.get<boolean>(allWalletsKey)) return;
    const groups = await this.options.getWallet().uiGetWalletGroups({
      context: INTERNAL_SYMBOL_CONTEXT,
    });
    const registrations = (groups ?? [])
      .filter(({ walletContainer }) => !isReadonlyContainer(walletContainer))
      .flatMap(({ walletContainer, origin }) =>
        walletContainer.wallets.map(({ address }) =>
          this.registerWallet({ params: { address, origin: origin ?? undefined } }),
        ),
      );
    const results = await Promise.allSettled(registrations);
    if (results.length && results.every(({ status }) => status === 'fulfilled')) {
      await BrowserStorage.set(allWalletsKey, true);
    }
  }

  initialize({ account }: { account: Account }) {
    void this.registerAllWallets();
    account.on('authenticated', () => void this.registerAllWallets());
    emitter.on('walletCreated', async ({ walletContainer, origin }) => {
      if (isReadonlyContainer(walletContainer)) return;
      for (const { address } of walletContainer.wallets) {
        await this.registerWallet({ params: { address, origin } });
      }
    });
    emitter.on('transactionSent', (result, context) => {
      if (result.evm) {
        const transaction = result.evm as typeof result.evm & { hash: string };
        void this.registerTransaction({
          address: transaction.from,
          hash: transaction.hash,
          chain: context.chain,
        });
      } else if (result.solana) {
        const transaction = ensureSolanaResult(result) as unknown as {
          publicKey: string;
          signature: string;
        };
        void this.registerTransaction({
          address: transaction.publicKey,
          hash: transaction.signature,
          chain: context.chain,
        });
      } else {
        throw new Error('Unexpected transaction type');
      }
    });
  }
}
