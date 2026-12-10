import React from 'react';

export const LedgerIframe = React.forwardRef(function LedgerIframeComponent({
  appSearchParams = '', initialRoute = '/', style, ...props
}: React.IframeHTMLAttributes<HTMLIFrameElement> & { initialRoute?: string; appSearchParams?: string }, ref: React.ForwardedRef<HTMLIFrameElement>) {
  if (typeof navigator !== 'undefined' && !('usb' in navigator)) {
    return <div><strong>Ledger is not supported in Firefox</strong><p>Please try a different browser</p></div>;
  }
  return <iframe ref={ref} {...props} sandbox="allow-scripts" allow="hid; bluetooth" src={`/ui/hardware-wallet/ledger.html#${initialRoute}?${appSearchParams}`} style={{ border: 0, background: 'transparent', ...style }} />;
});
