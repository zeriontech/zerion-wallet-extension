import React from 'react';
import type { InputKind } from './inputKind';

export function InputKindToggle({
  inputKind,
  currencyCode,
  tokenSymbol,
  onToggle,
}: {
  inputKind: InputKind;
  currencyCode: string;
  tokenSymbol: string;
  onToggle: () => void;
}) {
  const label = inputKind === 'token' ? currencyCode : tokenSymbol;
  return <button type="button" onClick={onToggle}>{label.toUpperCase()} ↔</button>;
}
