import browser from 'webextension-polyfill';
import { nanoid } from 'nanoid';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import { perpReferral } from 'src/modules/hyperliquid/api/requests/perp-referral.client';
import type { PerpPosition } from 'src/modules/hyperliquid/api/requests/perp-clearinghouse-state.types';
import { fetchHyperliquidAccountState } from 'src/modules/hyperliquid/fetchHyperliquidAccountState';
import { getPerpDisplayName } from 'src/modules/hyperliquid/parsePerpId';
import { getPerpIconUrl } from 'src/modules/hyperliquid/getPerpIconUrl';
import { pickPrompt, type HyperliquidPromptKind } from 'src/modules/hyperliquid/prompts/pickPrompt';
import { applyHyperliquidReferralCode } from 'src/modules/hyperliquid/referral/applyReferralCode';
import { fetchHyperliquidPromptConfig } from 'src/modules/hyperliquid/prompts/promptConfig';
import {
  getPromptSuppression,
  recordPromptDismissed,
  recordPromptShown,
} from 'src/modules/hyperliquid/prompts/promptHistory';
import {
  markPromptShownThisSession,
  readPromptHistory,
  updatePromptHistory,
  wasPromptShownThisSession,
} from 'src/modules/hyperliquid/prompts/promptStorage';
import {
  HYPERLIQUID_APP_ORIGIN,
  isOfficialHyperliquidOrigin,
} from 'src/modules/hyperliquid/security/hyperliquidTypedData';
import type { L1ActionClaim } from 'src/modules/hyperliquid/security/verifyL1ActionClaim';
import { getError } from 'src/shared/errors/getError';
import { UserRejectedTxSignature } from 'src/shared/errors/errors';
import { getSidepanelUrl } from 'src/shared/getPopupUrl';
import { shouldHideBalances } from 'src/shared/hideBalancesMirror';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import { isSidepanelSupported } from 'src/shared/sidepanel/sidepanel-support';
import {
  isHyperliquidSiteCardMessage,
  type HyperliquidSiteCard,
  type HyperliquidSiteCardPosition,
} from 'src/shared/types/HyperliquidSiteCard';
import type {
  HyperliquidReferralPromptParams,
  HyperliquidTradePromptParams,
} from 'src/shared/types/hyperliquid-events';
import type { InDappNotification } from 'src/shared/types/InDappNotification';
import type { Wallet } from 'src/shared/types/Wallet';
import { isDeviceAccount, isReadonlyAccount } from 'src/shared/types/validators';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';
import { formatPercent } from 'src/shared/units/formatPercent';
import { INTERNAL_SYMBOL_CONTEXT } from './constants';
import { emitter } from './events';
import { createBrowserWindow } from './NotificationWindow/createBrowserWindow';
import type { NotificationWindow } from './NotificationWindow/NotificationWindow';
import { globalPreferences } from './Wallet/GlobalPreferences';

interface Options {
  getWallet: () => Wallet;
  notificationWindow: NotificationWindow;
}

/** With Hide Balances on, the card keeps the percentage and leaves out the amounts, as the UI does */
function toCardPosition(
  position: PerpPosition,
  { hideBalances }: { hideBalances: boolean },
): HyperliquidSiteCardPosition {
  const pnl = Number(position.unrealizedPnl);
  const isPositivePnl = pnl >= 0;
  const roe = formatPercent(Math.abs(Number(position.returnOnEquity)) * 100, 'en', {
    maximumFractionDigits: 2,
  });
  const signedRoe = `${isPositivePnl ? '+' : '-'}${roe}%`;
  return {
    coin: position.coin,
    name: getPerpDisplayName(position.coin),
    iconUrl: getPerpIconUrl(position.coin),
    side: Number(position.szi) >= 0 ? 'long' : 'short',
    leverage: position.leverage.value,
    // Hyperliquid accounts are in dollars. The display currency lives in the
    // UI's localStorage, which the background can't read.
    margin: hideBalances ? null : formatCurrencyValue(position.marginUsed, 'en', 'usd'),
    pnl: hideBalances
      ? signedRoe
      : `${signedRoe} (${formatCurrencyValue(Math.abs(pnl), 'en', 'usd')})`,
    isPositivePnl,
  };
}

/** The user may leave the site at any point; then there is no page to show a card on */
function ignoreClosedTab() {}

function reportReferral(params: Omit<HyperliquidReferralPromptParams, 'surface'>) {
  emitter.emit('hyperliquidReferralPrompt', { ...params, surface: 'site_card' });
}

/** The steps that both cards share */
function report(
  kind: HyperliquidPromptKind,
  params: Pick<HyperliquidTradePromptParams, 'reason'> & {
    action: 'shown' | 'dismissed' | 'not_shown';
  },
) {
  if (kind === 'referral') {
    reportReferral(params);
  } else {
    emitter.emit('hyperliquidTradePrompt', { ...params, source: 'trade_card' });
  }
}

/**
 * Decides which card, if any, a connected wallet sees on app.hyperliquid.xyz,
 * and carries out what the user picks on it. The content script only draws it.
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
      } else if (request.method === 'openInZerion') {
        this.openInZerion(request.coin, request.source, tab.windowId);
      } else if (request.method === 'dismiss') {
        this.dismiss(request.address, request.prompt);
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

    const config = await fetchHyperliquidPromptConfig();
    if (!config.enabled.referral && !config.enabled.trade) return;

    const canSign = await this.canSign();
    const [referral, account] = canSign
      ? await Promise.all([
          perpReferral({ address }).catch(() => null),
          fetchHyperliquidAccountState(address).catch(() => null),
        ])
      : [null, null];
    const prompt = pickPrompt({ canSign, referralCode: config.referralCode, referral, account });
    if (!prompt.kind) {
      report('referral', { action: 'not_shown', reason: prompt.reason });
      return;
    }
    const { kind } = prompt;
    if (!config.enabled[kind]) return;
    const history = await readPromptHistory(kind);
    const reason = getPromptSuppression(kind, history, address, Date.now());
    if (reason) {
      report(kind, { action: 'not_shown', reason });
      return;
    }
    // The requests above take a while, so look again
    if (notificationWindow.hasPendingRequests()) return;
    if ((await this.getConnectedAddress()) !== address) return;

    const hideBalances = await shouldHideBalances();
    await this.showCard(
      tabId,
      address,
      prompt.kind === 'referral'
        ? { state: 'referral', error: null }
        : {
            state: 'trade',
            position: prompt.position ? toCardPosition(prompt.position, { hideBalances }) : null,
          },
    );
    await markPromptShownThisSession();
    await updatePromptHistory(kind, (history) => recordPromptShown(history, address, Date.now()));
    report(kind, { action: 'shown' });
  }

  private async dismiss(address: string, kind: HyperliquidPromptKind) {
    if ((await this.getConnectedAddress()) !== address) return;
    await updatePromptHistory(kind, (history) =>
      recordPromptDismissed(history, address, Date.now()),
    );
    report(kind, { action: 'dismissed' });
  }

  private async addCode(tabId: number, address: string) {
    // The signature comes from the current wallet, so it must still be this one
    if ((await this.getConnectedAddress()) !== address || !(await this.canSign())) return;
    reportReferral({ action: 'clicked' });
    const error = await this.signAndSubmitCode(tabId);
    if (error) {
      const isCancelled = error instanceof UserRejectedTxSignature;
      if (!isCancelled) {
        reportReferral({ action: 'failed', error_message: error.message });
      }
      await this.showCard(tabId, address, {
        state: 'referral',
        error: isCancelled ? null : "Couldn't add the code. Try again.",
      });
      return;
    }
    reportReferral({ action: 'applied' });
    await this.showCard(tabId, address, { state: 'codeAdded' });
    // This card also offers trading, so it uses up the trading card's turn
    await updatePromptHistory('trade', (history) =>
      recordPromptShown(history, address, Date.now()),
    );
    emitter.emit('hyperliquidTradePrompt', { action: 'shown', source: 'referral_added' });
  }

  /** Returns the error instead of throwing it, so that only signing and submitting can fail here */
  private async signAndSubmitCode(tabId: number): Promise<Error | null> {
    try {
      const { referralCode } = await fetchHyperliquidPromptConfig();
      const nonce = Date.now();
      await applyHyperliquidReferralCode({
        code: referralCode ?? '',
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

  /**
   * Chrome opens the side panel only while it still sees the click as a user
   * gesture, so nothing here may be awaited before `sidePanel.open`. It also
   * has to be the callback API, see `sidepanel-commands.background.ts`.
   */
  private openInZerion(
    coin: string | null,
    source: HyperliquidTradePromptParams['source'],
    windowId: number | undefined,
  ) {
    const route = coin ? `/perps/${encodeURIComponent(coin)}` : '/overview/perps';
    const openWindow = () => createBrowserWindow({ route, type: 'dialog' });
    if (isSidepanelSupported() && windowId != null) {
      chrome.sidePanel.open({ windowId }, () => {
        if (chrome.runtime.lastError) {
          openWindow();
          return;
        }
        const url = getSidepanelUrl();
        url.hash = route;
        chrome.sidePanel.setOptions({ path: url.toString(), enabled: true });
      });
    } else {
      openWindow();
    }
    emitter.emit('hyperliquidTradePrompt', { action: 'clicked', source });
  }
}

export const hyperliquidSiteCardService = new HyperliquidSiteCardService();
