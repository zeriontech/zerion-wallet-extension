import React from 'react';
import type { TerminalKind } from './useToasterSession';
export function ToasterArrow({ terminal }: { terminal: TerminalKind | null; reducedMotion: boolean }) {
  return <span aria-hidden>{terminal ? '→' : '⇢'}</span>;
}
