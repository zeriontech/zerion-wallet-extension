import React, { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { uiTextParams, type Kind } from 'src/ui/ui-kit/UIText';

type Size = { width: number; height: number };
export function useMeasure<T extends HTMLElement>(): [(node: T | null) => void, Size] {
  const [node, ref] = useState<T | null>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  useLayoutEffect(() => {
    if (!node) return;
    const measure = () => {
      const { width, height } = node.getBoundingClientRect();
      setSize((old) => old.width === width && old.height === height ? old : { width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [ref, size];
}
export function useValueScaling({ text, containerWidth }: { text: string; containerWidth: number }) {
  const defaultMirrorRef = useRef<HTMLSpanElement | null>(null);
  const shrunkMirrorRef = useRef<HTMLSpanElement | null>(null);
  const [widths, setWidths] = useState([0, 0]);
  useLayoutEffect(() => {
    const next = [defaultMirrorRef.current?.getBoundingClientRect().width ?? 0, shrunkMirrorRef.current?.getBoundingClientRect().width ?? 0];
    setWidths((old) => old[0] === next[0] && old[1] === next[1] ? old : next);
  }, [text]);
  const shrink = containerWidth > 0 && widths[0] > containerWidth;
  return { defaultMirrorRef, shrunkMirrorRef, textWidth: widths[shrink ? 1 : 0], activeKind: (shrink ? 'caption/accent' : 'headline/h3') as Kind };
}
export function CurrencySymbolOverlay({ currencySymbol, textWidth, color, style }: { currencySymbol: string | null; textWidth: number; color?: string; style?: CSSProperties }) {
  return <AnimatePresence initial={false} mode="popLayout">{currencySymbol ? <motion.div key="symbol" aria-hidden initial={{ y: 6, filter: 'blur(2px)', opacity: 0 }} animate={{ y: 0, filter: 'blur(0px)', opacity: 1 }} exit={{ y: -6, filter: 'blur(2px)', opacity: 0 }} style={{ position: 'absolute', top: 0, bottom: 0, right: textWidth + 2, display: 'flex', alignItems: 'center', pointerEvents: 'none', color: color ?? 'currentColor', ...style }}>{currencySymbol}</motion.div> : null}</AnimatePresence>;
}
export function HiddenMirror({ children, mirrorRef, kind }: { children: ReactNode; mirrorRef: React.MutableRefObject<HTMLSpanElement | null>; kind?: Kind }) {
  const style: CSSProperties = { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', pointerEvents: 'none', left: 0, top: 0 };
  if (kind) {
    const [fontSize, lineHeight, fontWeight, letterSpacing] = uiTextParams[kind];
    Object.assign(style, { fontSize, lineHeight: `${lineHeight}px`, fontWeight, letterSpacing });
  }
  return <span ref={mirrorRef} aria-hidden style={style}>{children}</span>;
}
