import React, { useMemo } from 'react';
import { INTERNAL_ORIGIN } from 'src/background/constants';
import { prepareForHref } from 'src/ui/shared/prepareForHref';
import { TextAnchor } from 'src/ui/ui-kit/TextAnchor';
export function RequestInitiator({ origin }: { origin: string }) {
  const parsed = useMemo(() => prepareForHref(origin), [origin]);
  if (origin === INTERNAL_ORIGIN) return <>Zerion</>;
  if (!parsed) return <>Unknown Initiator</>;
  return <TextAnchor href={parsed.href} target="_blank" rel="noopener noreferrer">{parsed.hostname}</TextAnchor>;
}
