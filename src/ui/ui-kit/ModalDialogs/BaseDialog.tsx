import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
export interface BaseDialogProps extends React.DialogHTMLAttributes<HTMLDialogElement> { containerStyle?: React.CSSProperties; closeOnClickOutside?: boolean; render?: (open: boolean) => React.ReactNode; renderWhenOpen?: () => React.ReactNode; onClosed?: () => void }
export const BaseDialog = React.forwardRef<HTMLDialogElement, BaseDialogProps>(({ children, containerStyle, closeOnClickOutside = true, render, renderWhenOpen, onClosed, ...props }, forwarded) => {
  const ref = useRef<HTMLDialogElement>(null); const [open, setOpen] = useState(Boolean(props.open));
  useImperativeHandle(forwarded, () => ref.current!);
  useEffect(() => { const dialog = ref.current; if (!dialog) return; const changed = () => setOpen(dialog.open); const observer = new MutationObserver(changed); observer.observe(dialog, { attributes: true, attributeFilter: ['open'] }); dialog.addEventListener('close', changed); return () => { observer.disconnect(); dialog.removeEventListener('close', changed); }; }, []);
  return <dialog ref={ref} {...props} onClose={(event) => { setOpen(false); onClosed?.(); props.onClose?.(event); }} onClick={(event) => { props.onClick?.(event); if (closeOnClickOutside && event.target === event.currentTarget) event.currentTarget.close(); }}><div style={{ height: '100%', overflow: 'auto', ...containerStyle }}>{renderWhenOpen ? open && renderWhenOpen() : render ? render(open) : children}</div></dialog>;
});
