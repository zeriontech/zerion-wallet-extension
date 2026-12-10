import { useCallback, useEffect, useState } from 'react';
import { useSpring } from '@react-spring/web';

export function useTransformTrigger({
  x = 0,
  y = 0,
  rotation = 0,
  scale = 1,
  scaleX = 1,
  timing = 150,
  springConfig = { tension: 300, friction: 10 },
  delay = 0,
} = {}) {
  const [active, setActive] = useState(false);
  const style = useSpring({
    backfaceVisibility: 'hidden',
    transform: active
      ? `translate(${x}px, ${y}px) rotate(${rotation}deg) scale(${scale}) scaleX(${scaleX})`
      : 'translate(0px, 0px) rotate(0deg) scale(1) scaleX(1)',
    config: springConfig,
    delay,
  } as const);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setActive(false), timing);
    return () => clearTimeout(timer);
  }, [active, timing]);
  return { style, trigger: useCallback(() => setActive(true), []) };
}
