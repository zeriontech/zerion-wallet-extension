import React from 'react';
import styles from './styles.module.css';

export function TokenListSkeleton({ count }: { count: number }) {
  return <>{Array.from({ length: count }, (_, index) => <div key={index} className={styles.skeletonRow} />)}</>;
}
