import React from 'react';
import { DEPOSIT_SUBTITLE } from './constants';

export function DepositSubtitle({ end }: { end?: React.ReactNode }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', minHeight: 32 }}><span>{DEPOSIT_SUBTITLE}</span>{end}</div>;
}
