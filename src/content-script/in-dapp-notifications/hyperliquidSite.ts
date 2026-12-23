import browser from 'webextension-polyfill';
import { isOfficialHyperliquidOrigin } from 'src/modules/hyperliquid/security/hyperliquidTypedData';
import type {
  HyperliquidSiteCard,
  HyperliquidSiteCardMessage,
  HyperliquidSiteCardRequest,
} from 'src/shared/types/HyperliquidSiteCard';
import * as styles from './styles.module.css';
import { createHyperliquidCard } from './hyperliquidCard';
import { removeNotification } from './removeNotification';

/** Lets the site render first, and a wallet window that just resolved close */
const CHECK_DELAY_MS = 1500;

const isHyperliquidPage =
  window.top === window && isOfficialHyperliquidOrigin(window.location.origin);

let current: { address: string; el: HTMLElement } | null = null;
let checkTimer: ReturnType<typeof setTimeout> | null = null;

function request(hyperliquidSiteCard: HyperliquidSiteCardRequest) {
  const message: HyperliquidSiteCardMessage = { hyperliquidSiteCard };
  browser.runtime.sendMessage(message).catch(() => {
    // The extension was updated or reloaded; the page needs a refresh anyway
  });
}

function closeCard() {
  if (current) {
    removeNotification(current.el);
    current = null;
  }
}

export function showHyperliquidCard(address: string, card: HyperliquidSiteCard) {
  if (!isHyperliquidPage) return;
  const isUpdate = current != null;
  const el = createHyperliquidCard(card, {
    onAddCode: () => request({ method: 'addCode', address }),
    onOpenInZerion: (coin) => {
      const source = card.state === 'trade' ? 'trade_card' : 'referral_added';
      request({ method: 'openInZerion', coin, source });
      closeCard();
    },
    onDismiss: () => {
      const prompt = card.state === 'trade' ? 'trade' : 'referral';
      request({ method: 'dismiss', address, prompt });
      closeCard();
    },
    onClose: closeCard,
  });
  if (current && isUpdate) {
    el.classList.add(styles.show);
    current.el.replaceWith(el);
  } else {
    document.body.appendChild(el);
    setTimeout(() => el.classList.add(styles.show), 100);
  }
  current = { address, el };
}

function scheduleCheck() {
  if (checkTimer) clearTimeout(checkTimer);
  checkTimer = setTimeout(() => {
    checkTimer = null;
    if (document.visibilityState === 'visible') {
      request({ method: 'check' });
    } else {
      // A tab in the background must not use up the one prompt of this session
      document.addEventListener('visibilitychange', scheduleCheck, { once: true });
    }
  }, CHECK_DELAY_MS);
}

/** Runs when the page loads and when a wallet connects, disconnects or changes */
export function initializeHyperliquidSite({
  onAccountsChanged,
}: {
  onAccountsChanged: (listener: (accounts: string[]) => void) => void;
}) {
  if (!isHyperliquidPage) return;
  scheduleCheck();
  let lastAccount: string | undefined;
  onAccountsChanged(([account]) => {
    if (current && current.address !== account) closeCard();
    // The event also fires for changes that have nothing to do with this page
    if (account && account !== lastAccount) scheduleCheck();
    lastAccount = account;
  });
}
