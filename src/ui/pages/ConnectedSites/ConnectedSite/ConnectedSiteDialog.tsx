import React from 'react';
export function ConnectedSiteDialog({ originName, onDismiss }: { originName: string | null; onDismiss(): void }) {
  return <dialog open={Boolean(originName)}><h1>{originName ? new URL(originName).hostname : 'Connected Site'}</h1><button onClick={onDismiss}>Close</button></dialog>;
}
