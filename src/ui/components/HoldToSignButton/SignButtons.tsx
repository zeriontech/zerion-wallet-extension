import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type ButtonState = 'idle' | 'simulating';
export function SimulatingIcon() { return <span aria-label="Simulating">…</span>; }
export function HoldHint() { return <span>Please press and hold the button</span>; }
export function useHoldToFire({ onFire, holdEnabled, disabled, shortPressThreshold }: { onFire: () => void; holdEnabled: boolean; disabled: boolean; shortPressThreshold: number }) {
  const [isHolding, setHolding] = useState(false);
  const [holdCompleted, setCompleted] = useState(false);
  const [showHoldHint, setHint] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const started = useRef(0), shortPresses = useRef(0), lastHint = useRef(0);
  const cancelHold = useCallback(() => {
    const active = holdTimer.current != null;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
    if (!active) return;
    shortPresses.current = Date.now() - started.current < 200 ? shortPresses.current + 1 : 0;
    if (shortPresses.current >= shortPressThreshold && Date.now() - lastHint.current > 2000) {
      lastHint.current = Date.now(); shortPresses.current = 0; setHint(true);
      if (hintTimer.current) clearTimeout(hintTimer.current);
      hintTimer.current = setTimeout(() => setHint(false), 1500);
    }
  }, [shortPressThreshold]);
  const startHold = useCallback(() => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    started.current = Date.now(); setHolding(true);
    holdTimer.current = setTimeout(() => { holdTimer.current = null; setCompleted(true); onFire(); }, 1100);
  }, [onFire]);
  useEffect(() => { if (disabled && isHolding) cancelHold(); }, [disabled, isHolding, cancelHold]);
  useEffect(() => () => { if (holdTimer.current) clearTimeout(holdTimer.current); if (hintTimer.current) clearTimeout(hintTimer.current); }, []);
  const buttonHandlers = useMemo(() => ({
    onClick: (event: React.MouseEvent) => { if (holdEnabled) event.preventDefault(); else onFire(); },
    onPointerDown: (event: React.PointerEvent) => { if (holdEnabled && event.isPrimary && event.button === 0) { event.preventDefault(); startHold(); } },
    onPointerUp: cancelHold, onPointerCancel: cancelHold, onPointerLeave: cancelHold,
    onKeyDown: (event: React.KeyboardEvent) => { if (holdEnabled && event.key === 'Enter' && !isHolding) { event.preventDefault(); startHold(); } },
    onKeyUp: (event: React.KeyboardEvent) => { if (holdEnabled && event.key === 'Enter') cancelHold(); },
    onBlur: cancelHold,
  }), [holdEnabled, onFire, startHold, cancelHold, isHolding]);
  return { isHolding, holdCompleted, showHoldHint, buttonHandlers };
}
export function RegularSignButton({ state, fire, label, disabled }: any) { const { buttonHandlers } = useHoldToFire({ onFire: fire, holdEnabled: false, disabled, shortPressThreshold: 2 }); return <button type="button" disabled={disabled} {...buttonHandlers}>{state === 'simulating' ? <SimulatingIcon /> : null}{label}</button>; }
export function DangerSignButton({ state, fire, dangerTitle, onCancel }: any) { const { buttonHandlers } = useHoldToFire({ onFire: fire, holdEnabled: true, disabled: false, shortPressThreshold: 1 }); return <div><button type="button" {...buttonHandlers}>{state === 'simulating' ? 'Verifying Transaction' : dangerTitle}</button>{state === 'simulating' ? null : <button type="button" onClick={onCancel}>Cancel</button>}</div>; }
