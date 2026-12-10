import React, { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import styles from './styles.module.css';

export function useTapStreak(target: number, onUnlock: () => void) {
  const count = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const callback = useRef(onUnlock);
  callback.current = onUnlock;
  useEffect(() => () => clearTimeout(timer.current), []);
  return useCallback(() => {
    clearTimeout(timer.current);
    count.current += 1;
    if (count.current >= target) {
      count.current = 0;
      callback.current();
    } else
      timer.current = setTimeout(() => {
        count.current = 0;
      }, 600);
  }, [target]);
}

export function Confetti({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 2300);
    return () => clearTimeout(timer);
  }, [onDone]);
  return createPortal(
    <div className={styles.layer} aria-hidden>
      {Array.from({ length: 28 }, (_, i) => (
        <i key={i} className={styles.piece}>
          ◆
        </i>
      ))}
    </div>,
    document.body,
  );
}
