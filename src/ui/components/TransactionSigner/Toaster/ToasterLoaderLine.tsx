import React from 'react';
import type { TerminalKind } from './useToasterSession';
import styles from './styles.module.css';
export function ToasterLoaderLine({ terminal }: { terminal: TerminalKind | null }) {
  return <div className={styles.loaderLine} data-terminal={terminal ?? 'pending'} />;
}
