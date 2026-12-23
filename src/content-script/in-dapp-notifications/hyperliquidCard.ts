import type { HyperliquidSiteCard } from 'src/shared/types/HyperliquidSiteCard';
import * as styles from './styles.module.css';
import { createNode as r } from './createNode';

export interface HyperliquidCardActions {
  onAddCode: () => void;
  /** "Not now" or the close button on the offer */
  onDismiss: () => void;
  /** Takes the card off the page */
  onClose: () => void;
}

function button(kind: 'regular' | 'primary', label: string, onClick: () => void) {
  const el = r(
    'button',
    { type: 'button', class: `${styles.cardButton} ${styles[kind]}` },
    label,
  ) as HTMLButtonElement;
  el.addEventListener('click', (event) => {
    // The card lives in the page's DOM: only a real click may act for the user
    if (event.isTrusted) onClick();
  });
  return el;
}

function getContent(card: HyperliquidSiteCard, actions: HyperliquidCardActions) {
  switch (card.state) {
    case 'referral': {
      const addCode = button('primary', 'Add code', () => {
        addCode.disabled = true;
        addCode.textContent = 'Adding…';
        actions.onAddCode();
      });
      return {
        title: 'Pay 4% less on Hyperliquid fees',
        message: "Add Zerion's referral code. One signature, no gas.",
        details: [
          r(
            'div',
            { class: styles.cardFinePrint },
            '4% off your first $25M of volume. Hyperliquid keeps the first code a wallet adds. Zerion receives a share of its fee.',
          ),
          card.error ? r('div', { class: styles.cardError, role: 'alert' }, card.error) : null,
        ],
        buttons: [button('regular', 'Not now', actions.onDismiss), addCode],
        onCloseClick: actions.onDismiss,
      };
    }
    case 'codeAdded':
      return {
        title: 'Code added',
        message: 'Your fees are 4% lower from your next trade.',
        details: [],
        buttons: [button('regular', 'Done', actions.onClose)],
        onCloseClick: actions.onClose,
      };
  }
}

export function createHyperliquidCard(card: HyperliquidSiteCard, actions: HyperliquidCardActions) {
  const { title, message, details, buttons, onCloseClick } = getContent(card, actions);
  const closeButton = r('button', {
    type: 'button',
    'aria-label': 'Close',
    class: styles.closeButton,
  });
  closeButton.addEventListener('click', (event) => {
    if (event.isTrusted) onCloseClick();
  });

  // prettier-ignore
  return r('div', { class: `${styles.notification} ${styles.card}`, role: 'region', 'aria-label': 'Zerion' },
    r('div', { class: styles.cardHeader },
      r('div', { class: styles.zerionLogo }),
      r('div', { class: styles.cardText },
        r('div', { class: styles.title }, title),
        r('div', { class: styles.message }, message),
      ),
    ),
    ...details,
    r('div', { class: styles.cardButtons }, ...buttons),
    closeButton,
  );
}
