import React, { useEffect } from 'react';
import { BlockieImg } from '../../BlockieImg';
export function AvatarIcon({ active, address, size, borderRadius, onReady, highlight }: any) { useEffect(() => { onReady?.(); }, [onReady]); return <span style={{ display: 'inline-block', padding: highlight ? 2 : 0, outline: active ? '2px solid var(--primary)' : undefined, borderRadius }}><BlockieImg address={address} size={size - (highlight ? 4 : 0)} borderRadius={borderRadius} /></span>; }
