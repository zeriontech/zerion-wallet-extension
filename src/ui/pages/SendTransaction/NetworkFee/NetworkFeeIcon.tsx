import React from 'react';
import type { NetworkFeeSpeed } from 'src/shared/types/TransactionConfiguration';

export function NetworkFeeIcon({ speed, ...props }: React.SVGProps<SVGSVGElement> & { speed: NetworkFeeSpeed }) {
  if (!['fast', 'average', 'custom'].includes(speed)) throw new Error('Unexpected network fee speed');
  return <svg {...props} aria-hidden="true"><text>{speed === 'fast' ? '⚡' : speed === 'average' ? '⌛' : '≡'}</text></svg>;
}

export function NetworkFeeIconBadge({ speed }: { speed: NetworkFeeSpeed }) {
  return <span><NetworkFeeIcon speed={speed} width={20} height={20} /></span>;
}
