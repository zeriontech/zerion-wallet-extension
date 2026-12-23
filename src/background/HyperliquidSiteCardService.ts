import browser from 'webextension-polyfill';
import { nanoid } from 'nanoid';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import { perpReferral } from 'src/modules/hyperliquid/api/requests/perp-referral.client';
import { fetchHyperliquidBalance } from 'src/modules/hyperliquid/fetchHyperliquidBalance';
import { applyHyperliquidReferralCode } from 'src/modules/hyperliquid/referral/applyReferralCode';
import { getReferralOffer } from 'src/modules/hyperliquid/referral/referralOffer';
import { fetchReferralPromptConfig } from 'src/modules/hyperliquid/referral/referralPromptConfig';
import {
  getPromptSuppression,
  recordPromptDismissed,
  recordPromptShown,
} from 'src/modules/hyperliquid/referral/referralPromptHistory';
import {
  markPromptShownThisSession,
  readPromptHistory,
  updatePromptHistory,
  wasPromptShownThisSession,
} from 'src/modules/hyperliquid/referral/referralPromptStorage';
import {
  HYPERLIQUID_APP_ORIGIN,
  isOfficialHyperliquidOrigin,
} from 'src/modules/hyperliquid/security/hyperliquidTypedData';
import type { L1ActionClaim } from 'src/modules/hyperliquid/security/verifyL1ActionClaim';
import { getError } from 'src/shared/errors/getError';
import { UserRejectedTxSignature } from 'src/shared/errors/errors';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import {
  isHyperliquidSiteCardMessage,
  type HyperliquidSiteCard,
} from 'src/shared/types/HyperliquidSiteCard';
import type { HyperliquidReferralPromptParams } from 'src/shared/types/hyperliquid-events';
import type { InDappNotification } from 'src/shared/types/InDappNotification';
import type { Wallet } from 'src/shared/types/Wallet';
import { isDeviceAccount, isReadonlyAccount } from 'src/shared/types/validators';
import { INTERNAL_SYMBOL_CONTEXT } from './constants';
import { emitter } from './events';
import type { NotificationWindow } from './NotificationWindow/NotificationWindow';
import { globalPreferences } from './Wallet/GlobalPreferences';

interface Options {
  getWallet: () => Wallet;
  notificationWindow: NotificationWindow;
}

/** The user may leave the site at any point; then there is no page to show a card on */
function ignoreClosedTab() {}

function report(params: Omit<HyperliquidReferralPromptParams, 'surface'>) {
  emitter.emit('hyperliquidReferralPrompt', { ...params, surface: 'site_card' });
}

/**
 * Decides whether a connected wallet sees the referral card on
 * app.hyperliquid.xyz, and carries out what the user picks on it. The content
 * script only draws it.
 */
class HyperliquidSiteCardService {
  private resolveOptions!: (options: Options) => void;
  private options = new Promise<Options>((resolve) => {
    this.resolveOptions = resolve;
  });
  /** Checks run one at a time, so that two tabs can't both show a card */
  private lastCheck: Promise<unknown> = Promise.resolve();

  /** Must run synchronously at startup, or a message that wakes the worker gets lost */
  listen() {
    browser.runtime.onMessage.addListener((message, sender) => {
      const tab = sender.tab;
      if (
        !isHyperliquidSiteCardMessage(message) ||
        !tab?.id ||
        sender.frameId !== 0 ||
        !isOfficialHyperliquidOrigin(sender.url)
      ) {
        return;
      }
      const request = message.hyperliquidSiteCard;
      if (request.method === 'check') {
        this.lastCheck = this.lastCheck
          .then(() => this.check(tab.id as number))
          .catch(ignoreClosedTab);
      } else if (request.method === 'addCode') {
        this.addCode(tab.id, request.address).catch(ignoreClosedTab);
      } else if (request.method === 'dismiss') {
        this.dismiss(request.address);
      }
    });
  }

  initialize(options: Options) {
    this.resolveOptions(options);
  }

  private async getConnectedAddress(): Promise<string | null> {
    const { getWallet } = await this.options;
    const wallet = getWallet();
    const address = wallet.readCurrentAddress();
    if (!address || !isEthereumAddress(address)) return null;
    return wallet.allowedOrigin({ origin: HYPERLIQUID_APP_ORIGIN }, address) ? address : null;
  }

  private async canSign(): Promise<boolean> {
    const { getWallet } = await this.options;
    const account = getWallet().getCurrentWalletSync({ context: INTERNAL_SYMBOL_CONTEXT });
    return account != null && !isReadonlyAccount(account) && !isDeviceAccount(account);
  }

  /** The user turned Zerion off for this site, or perps are unavailable in testnet mode */
  private async isUnavailable(): Promise<boolean> {
    const { getWallet } = await this.options;
    const { providerInjection } = await globalPreferences.getPreferences();
    if (providerInjection['<all_urls>'] || providerInjection[HYPERLIQUID_APP_ORIGIN]) {
      return true;
    }
    const preferences = await getWallet().getPreferences({ context: INTERNAL_SYMBOL_CONTEXT });
    return Boolean(preferences.testnetMode?.on);
  }

  private async showCard(tabId: number, address: string, card: HyperliquidSiteCard) {
    const notification: InDappNotification = {
      notificationEvent: 'hyperliquidCard',
      address,
      card,
    };
    await browser.tabs.sendMessage(tabId, notification, { frameId: 0 });
  }

  private async check(tabId: number) {
    const { notificationWindow } = await this.options;
    const address = await this.getConnectedAddress();
    if (!address) return;
    if (await this.isUnavailable()) return;
    if (await wasPromptShownThisSession()) return;
    // Skipped without counting: the next visit gets another chance
    if (notificationWindow.hasPendingRequests()) return;

    const config = await fetchReferralPromptConfig();
    if (!config.enabled) return;

    const canSign = await this.canSign();
    const [referral, accountValue] = canSign
      ? await Promise.all([
          perpReferral({ address }).catch(() => null),
          fetchHyperliquidBalance(address).catch(() => null),
        ])
      : [null, null];
    const offer = getReferralOffer({ canSign, referralCode: config.code, referral, accountValue });
    const reason =
      offer.reason ?? getPromptSuppression(await readPromptHistory(), address, Date.now());
    if (reason) {
      report({ action: 'not_shown', reason });
      return;
    }
    // The requests above take a while, so look again
    if (notificationWindow.hasPendingRequests()) return;
    if ((await this.getConnectedAddress()) !== address) return;

    await this.showCard(tabId, address, { state: 'referral', error: null });
    await markPromptShownThisSession();
    await updatePromptHistory((history) => recordPromptShown(history, address, Date.now()));
    report({ action: 'shown' });
  }

  private async dismiss(address: string) {
    if ((await this.getConnectedAddress()) !== address) return;
    await updatePromptHistory((history) => recordPromptDismissed(history, address, Date.now()));
    report({ action: 'dismissed' });
  }

  private async addCode(tabId: number, address: string) {
    // The signature comes from the current wallet, so it must still be this one
    if ((await this.getConnectedAddress()) !== address || !(await this.canSign())) return;
    report({ action: 'clicked' });
    const error = await this.signAndSubmitCode(tabId);
    if (error) {
      const isCancelled = error instanceof UserRejectedTxSignature;
      if (!isCancelled) {
        report({ action: 'failed', error_message: error.message });
      }
      await this.showCard(tabId, address, {
        state: 'referral',
        error: isCancelled ? null : "Couldn't add the code. Try again.",
      });
      return;
    }
    report({ action: 'applied' });
    await this.showCard(tabId, address, { state: 'codeAdded' });
  }

  /** Returns the error instead of throwing it, so that only signing and submitting can fail here */
  private async signAndSubmitCode(tabId: number): Promise<Error | null> {
    try {
      const { code } = await fetchReferralPromptConfig();
      const nonce = Date.now();
      await applyHyperliquidReferralCode({
        code: code ?? '',
        now: () => nonce,
        signTypedData: (typedData, action) =>
          this.openSigningWindow({ tabId, typedData, claim: { action, nonce } }),
      });
      return null;
    } catch (error) {
      return getError(error);
    }
  }

  private async openSigningWindow({
    tabId,
    typedData,
    claim,
  }: {
    tabId: number;
    typedData: TypedData;
    claim: L1ActionClaim;
  }): Promise<string> {
    const { notificationWindow } = await this.options;
    const search = new URLSearchParams({
      origin: HYPERLIQUID_APP_ORIGIN,
      typedDataRaw: JSON.stringify(typedData),
      method: 'eth_signTypedData_v4',
      clientScope: 'Hyperliquid Referral',
      hyperliquidAction: JSON.stringify(claim),
    });
    return new Promise((resolve, reject) => {
      notificationWindow
        .open<string>({
          requestId: `${HYPERLIQUID_APP_ORIGIN}:referral:${nanoid()}`,
          route: '/signTypedData',
          search: `?${search}`,
          tabId,
          onResolve: resolve,
          onDismiss: () => reject(new UserRejectedTxSignature()),
        })
        .catch(reject);
    });
  }
}

export const hyperliquidSiteCardService = new HyperliquidSiteCardService();
