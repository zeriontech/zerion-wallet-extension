import type {
  HyperliquidSiteCard,
  HyperliquidSiteCardPosition,
} from 'src/shared/types/HyperliquidSiteCard';
import * as styles from './styles.module.css';
import { createNode as r } from './createNode';

export interface HyperliquidCardActions {
  onAddCode: () => void;
  onOpenInZerion: (coin: string | null) => void;
  /** "Not now" or the close button on a card that asks for something */
  onDismiss: (prompt: 'referral' | 'trade') => void;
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

function positionRow(position: HyperliquidSiteCardPosition) {
  const sideLabel = position.side === 'long' ? 'Long' : 'Short';
  const sideClass = position.side === 'long' ? styles.positive : styles.negative;
  const pnlClass = position.isPositivePnl ? styles.positive : styles.negative;
  // prettier-ignore
  return r('div', { class: styles.position },
    r('img', { src: position.iconUrl, class: styles.positionIcon, alt: '' }),
    r('div', { class: styles.positionName },
      r('div', { class: styles.positionTitle }, position.name),
      r('div', { class: `${styles.positionSide} ${sideClass}` }, `${sideLabel} · ${position.leverage}x`),
    ),
    r('div', { class: styles.positionValue },
      r('div', { class: styles.positionMargin }, position.margin),
      r('div', { class: `${styles.positionPnl} ${pnlClass}` }, position.pnl),
    ),
  );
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
        buttons: [button('regular', 'Not now', () => actions.onDismiss('referral')), addCode],
        onCloseClick: () => actions.onDismiss('referral'),
      };
    }
    case 'codeAdded':
      return {
        title: 'Code added',
        message: 'Your fees are 4% lower from your next trade. You can trade perps in Zerion too.',
        details: [],
        buttons: [
          button('regular', 'Done', actions.onClose),
          button('primary', 'Open in Zerion', () => actions.onOpenInZerion(null)),
        ],
        onCloseClick: actions.onClose,
      };
    case 'trade': {
      const { position } = card;
      return {
        title: 'Trade in Zerion',
        message: position
          ? 'Manage this position or open a new one from your wallet.'
          : 'Go long or short right from your wallet.',
        details: [position ? positionRow(position) : null],
        buttons: [
          button('regular', 'Not now', () => actions.onDismiss('trade')),
          button('primary', 'Open in Zerion', () => actions.onOpenInZerion(position?.coin ?? null)),
        ],
        onCloseClick: () => actions.onDismiss('trade'),
      };
    }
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
