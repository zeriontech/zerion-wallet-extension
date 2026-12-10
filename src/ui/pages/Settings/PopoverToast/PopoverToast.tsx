import React, { useImperativeHandle, useRef } from 'react';
export interface PopoverToastHandle { removeToast: () => void; hideToast: () => void; showToast: () => void }
export const PopoverToast = React.forwardRef(function PopoverToast({ style, ...props }: React.HTMLAttributes<HTMLDivElement>, ref: React.Ref<PopoverToastHandle>) {
  const element = useRef<HTMLDivElement>(null); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const removeToast = () => { if (timer.current) clearTimeout(timer.current); element.current?.hidePopover(); };
  const hideToast = () => element.current?.hidePopover();
  const showToast = () => { element.current?.showPopover(); timer.current = setTimeout(hideToast, 3000); };
  useImperativeHandle(ref, () => ({ removeToast, hideToast, showToast }));
  if (typeof HTMLElement === 'undefined' || !Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'popover')) return null;
  return <div ref={element} {...props} {...({ popover: 'manual' } as object)} style={{ background: 'var(--black)', color: 'var(--white)', borderRadius: 999, padding: '8px 12px', ...style }} />;
});
