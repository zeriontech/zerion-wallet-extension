import React, { useState } from 'react';

export function CopyButton({ textToCopy, title, onClick, tooltipContent, buttonRef, size = 20, ...props }: any) {
  const [copied, setCopied] = useState(false);
  return <span {...props}><button ref={buttonRef} type="button" title={title} onClick={(event) => { onClick?.(event); void navigator.clipboard.writeText(textToCopy).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }} style={{ width: size + 16, height: size + 16 }}>{copied ? '✓' : '⧉'}</button>{copied ? tooltipContent : null}</span>;
}
