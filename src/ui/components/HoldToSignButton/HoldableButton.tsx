import React from 'react';
import { useHoldToFire } from './SignButtons';
export function HoldableButton({ label, disabled, onFire, leadingIcon, className }: any) { const { buttonHandlers } = useHoldToFire({ onFire, holdEnabled: true, disabled, shortPressThreshold: 2 }); return <button type="button" className={className} disabled={disabled} {...buttonHandlers}>{leadingIcon}{label}</button>; }
