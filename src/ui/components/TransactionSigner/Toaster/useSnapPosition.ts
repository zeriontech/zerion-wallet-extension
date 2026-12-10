import type { CSSProperties, RefObject } from 'react';
import { useCallback, useEffect, useState } from 'react';

export type SnapPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export const isTop = (position: SnapPosition) => position.startsWith('top-');
export const isLeft = (position: SnapPosition) => position.endsWith('-left');
export const isRight = (position: SnapPosition) => position.endsWith('-right');
export const isCenter = (position: SnapPosition) => position.endsWith('-center');
export const SNAP_MARGIN = 16;

export function getAnchorStyle(position: SnapPosition): CSSProperties {
  const centered = isCenter(position);
  return {
    top: isTop(position) ? SNAP_MARGIN : 'auto',
    bottom: isTop(position) ? 'auto' : SNAP_MARGIN,
    left: isLeft(position) ? SNAP_MARGIN : centered ? '50%' : 'auto',
    right: isRight(position) ? SNAP_MARGIN : 'auto',
    translate: centered ? '-50% 0' : 'none',
  };
}

export function useSnapPosition({
  pillRef,
  initial = 'top-center',
}: {
  pillRef: RefObject<HTMLElement | null>;
  initial?: SnapPosition;
}) {
  const [position, setPosition] = useState<SnapPosition>(initial);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === 'undefined' ? 0 : window.innerWidth,
    height: typeof window === 'undefined' ? 0 : window.innerHeight,
  }));
  useEffect(() => {
    const resize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  const computeNextPosition = useCallback((): SnapPosition | null => {
    const rect = pillRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const column = x < viewport.width / 3 ? 'left' : x < (viewport.width * 2) / 3 ? 'center' : 'right';
    return `${y < viewport.height / 2 ? 'top' : 'bottom'}-${column}` as SnapPosition;
  }, [pillRef, viewport]);
  return { position, setPosition, viewport, computeNextPosition };
}
