import React from 'react';
import type { TerminalKind } from './useToasterSession';
export function ToasterStatusBadge({ kind }: { kind: TerminalKind; reducedMotion: boolean }) {
  return <span aria-label={kind}>{kind === 'success' ? '✓' : kind === 'failed' ? '×' : '◷'}</span>;
}
