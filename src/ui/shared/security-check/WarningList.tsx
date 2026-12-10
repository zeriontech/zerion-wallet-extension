import React from 'react';
import type { Warning } from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
import { getWarningKey, getWarningKind } from './warningPresentation';
export function WarningList({ warnings }: { warnings: Warning[] }) {
  return <div style={{ display: 'grid', gap: 8 }}>{warnings.map((warning, index) => <section key={getWarningKey(warning, index)} data-kind={getWarningKind(warning.severity)}><strong>{warning.title}</strong><div title={warning.description} style={{ display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{warning.description}</div></section>)}</div>;
}
