import React, { useRef, useState } from 'react';
import { Button, type Kind, type Size } from './Button';
export const HoldableButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: Kind; size?: Size; holdColor?: string; successColor?: string; errorColor?: string; text: React.ReactNode; submittingText?: React.ReactNode; successText?: React.ReactNode; errorText?: React.ReactNode; holdDuration?: number; submitting?: boolean; success?: boolean; error?: boolean; holdHint?: React.ReactNode }>(({ text, submittingText = 'Submitting...', successText = 'Success', errorText = 'Something was wrong', holdDuration = 1000, submitting, success, error, holdHint = 'Please press and hold the button', onClick, ...props }, ref) => {
  const timer = useRef<ReturnType<typeof setTimeout>>(); const real = useRef<HTMLButtonElement>(null); const [holding, setHolding] = useState(false); const [hint, setHint] = useState(false);
  const stop = () => { clearTimeout(timer.current); if (holding) setHint(true); setHolding(false); };
  const start = () => { setHolding(true); timer.current = setTimeout(() => { setHolding(false); real.current?.click(); }, holdDuration); };
  return <><Button {...props} ref={ref} onPointerDown={start} onPointerUp={stop} onPointerLeave={stop}>{submitting ? submittingText : success ? successText : error ? errorText : text}</Button><button ref={real} hidden tabIndex={-1} onClick={onClick} />{hint && holdHint ? <span>{holdHint}</span> : null}</>;
});
