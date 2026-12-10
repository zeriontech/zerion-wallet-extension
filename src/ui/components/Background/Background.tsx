import React, { useContext, useEffect, useLayoutEffect, useRef } from 'react';
import { UIContext } from '../UIContext';

export function useBodyStyle(style: React.CSSProperties) {
  const previous = useRef<Record<string, string>>({});
  useLayoutEffect(() => {
    for (const [key, value] of Object.entries(style)) {
      const property = key.startsWith('--') ? key : key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      if (!(property in previous.current)) previous.current[property] = document.body.style.getPropertyValue(property);
      document.body.style.setProperty(property, String(value));
    }
  }, [style]);
  useLayoutEffect(() => () => {
    for (const [key, value] of Object.entries(previous.current)) document.body.style.setProperty(key, value);
  }, []);
}

type BackgroundKind = { kind: 'neutral' | 'white' | 'transparent' };
export const whiteBackgroundKind: BackgroundKind = { kind: 'white' };

export function useBackgroundKind({ kind }: BackgroundKind) {
  const { uiScrollRootElement } = useContext(UIContext);
  useEffect(() => {
    const className = `${kind}-bg`;
    uiScrollRootElement.classList.add(className);
    return () => uiScrollRootElement.classList.remove(className);
  }, [kind, uiScrollRootElement]);
}

export function Background({ children, backgroundColor, backgroundKind }: any) {
  const { uiScrollRootElement } = useContext(UIContext);
  useEffect(() => {
    if (!backgroundKind) return;
    const className = `${backgroundKind}-bg`;
    uiScrollRootElement.classList.add(className);
    return () => uiScrollRootElement.classList.remove(className);
  }, [backgroundKind, uiScrollRootElement]);
  useEffect(() => {
    if (!backgroundColor) return;
    const previous = uiScrollRootElement.style.backgroundColor;
    uiScrollRootElement.style.backgroundColor = backgroundColor;
    return () => { uiScrollRootElement.style.backgroundColor = previous; };
  }, [backgroundColor, uiScrollRootElement]);
  return children;
}
