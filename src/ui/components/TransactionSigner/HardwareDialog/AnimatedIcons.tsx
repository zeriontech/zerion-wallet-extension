import React from 'react';
import styles from './AnimatedIcons.module.css';
export type AnimatedIconsSize = 'big' | 'small';
export function AnimatedIcons({ startItem, endItem, phase, size = 'big' }: { startItem: React.ReactNode; endItem: React.ReactNode | null; phase: 'start' | 'transitioning' | 'complete' | 'failed'; size?: AnimatedIconsSize }) {
  return <div className={styles.root} data-size={size} data-phase={phase}><span>{startItem}</span>{endItem ? <><span>→</span><span>{endItem}</span></> : null}{phase === 'complete' ? <b>✓</b> : phase === 'failed' ? <b>×</b> : null}</div>;
}
