import React from 'react';
import { AvatarIcon } from './AvatarIcon';
export function WalletAvatar({ active = false, address, size, borderRadius = 6, borderWidth, icon, onReady }: any) { return <span style={{ position: 'relative' }}><AvatarIcon active={active} address={address} size={size} borderRadius={borderRadius} borderWidth={borderWidth} onReady={onReady} />{icon}</span>; }
