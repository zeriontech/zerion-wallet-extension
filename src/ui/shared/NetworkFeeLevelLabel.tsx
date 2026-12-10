import React from 'react';
import type { NetworkFeeSpeed } from 'src/shared/types/TransactionConfiguration';
export function NetworkFeeLevelLabel({ speed, separatorColor = 'var(--black)', separatorClassName }: { speed: NetworkFeeSpeed; separatorColor?: string; separatorClassName?: string }) { if (speed === 'fast') return null; const title = speed === 'average' ? 'Normal' : 'Custom'; return <span style={{ whiteSpace: 'nowrap' }}>{title}<span style={{ color: separatorColor }} className={separatorClassName}> ·</span></span>; }
