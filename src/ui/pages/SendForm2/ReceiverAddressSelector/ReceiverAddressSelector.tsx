import React from 'react';
import type { HandleChangeFunction, SendFormState2 } from '../types';
import * as styles from './ReceiverAddressSelector.module.css';

export function ReceiverAddressSelector({
  formState,
  onChange,
}: {
  formState: SendFormState2;
  onChange: HandleChangeFunction;
  senderAddress: string;
}) {
  return <label className={styles.container}>To:
    <input aria-label="Recipient" value={formState.to ?? ''} onChange={(event) => onChange('to', event.currentTarget.value || undefined)} />
  </label>;
}
