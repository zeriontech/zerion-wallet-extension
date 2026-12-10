import React, { useState } from 'react';
export function Image2({ renderError, onError, src, ...props }: { renderError: () => React.ReactNode } & React.ImgHTMLAttributes<HTMLImageElement>) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return renderError() as React.ReactElement;
  return <img {...props} src={src} onError={(event) => { setFailed(src); onError?.(event); }} />;
}
