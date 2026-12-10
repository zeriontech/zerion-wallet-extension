import React from 'react';
import { NetworkFeeTypeSelector } from './NetworkFeeTypeSelector';
export function NetworkFeeDialog2({ open, onClose, onSubmit, configuration }: any) { if (!open) return null; return <dialog open><h2>Network speed</h2><NetworkFeeTypeSelector selectedSpeed={configuration?.networkFee?.speed ?? 'fast'} onSelectPreset={onSubmit} onSelectCustom={() => undefined} /><button type="button" onClick={onClose}>Close</button></dialog>; }
