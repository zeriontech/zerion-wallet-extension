import React from 'react';
import styles from './UnverifiedWarning.module.css';

export function UnverifiedWarning() {
  return <div className={styles.card}><strong>Transaction Unverified</strong><div>Our security provider Blockaid does not support this network for security checks. Please proceed with caution.</div></div>;
}
