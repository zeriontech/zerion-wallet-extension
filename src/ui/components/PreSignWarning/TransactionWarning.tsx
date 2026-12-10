import React, { Fragment } from 'react';
import { splitDappPlaceholder } from './dappReferral';
import type { WarningContent } from './simulationWarningHelpers';
import styles from './TransactionWarning.module.css';

export function TransactionWarning({ warning }: { warning: WarningContent | null }) {
  if (!warning) return null;
  const className = [styles.card, warning.variant === 'error' ? styles.cardError : warning.variant === 'neutral' ? styles.cardNeutral : ''].filter(Boolean).join(' ');
  return <div className={className}>
    <strong>{warning.title}</strong>
    {warning.description ? <div>{warning.dapp ? splitDappPlaceholder(warning.description, warning.dapp).map((part, index) => part.kind === 'text' ? <Fragment key={index}>{part.text}</Fragment> : part.href ? <a key={index} href={part.href} target="_blank" rel="noopener noreferrer">{part.label ?? 'the dApp'}</a> : <Fragment key={index}>{part.label ?? 'the dApp'}</Fragment>) : warning.description}</div> : null}
  </div>;
}
