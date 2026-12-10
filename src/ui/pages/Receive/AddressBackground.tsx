import React from 'react';
import { getQuestBackgroundForAddress, getQuestPatternBackground, QUEST_GRADIENTS } from 'src/ui/shared/questBackground';
import * as styles from './styles.module.css';

export function AddressBackground({ address }: { address: string }) {
  const { pattern, gradient } = getQuestBackgroundForAddress(address);
  return <div className={styles.background} aria-hidden>
    <div className={styles.backgroundGradient} style={{ background: QUEST_GRADIENTS[gradient] }} />
    <div className={styles.backgroundPattern} style={{ background: getQuestPatternBackground(pattern) }} />
  </div>;
}
