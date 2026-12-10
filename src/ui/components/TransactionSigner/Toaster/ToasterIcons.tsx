import React from 'react';
import type { ToasterView } from '../types';
export function ToasterIcons({ view }: { view: ToasterView | undefined }) {
  if (!view) return <span>◌</span>;
  if (view.kind === 'approve') return <span>{view.token.symbol}</span>;
  if (view.kind === 'send') return <span>{view.token.symbol} →</span>;
  return <span>{view.sent.symbol} → {view.received.symbol}</span>;
}
