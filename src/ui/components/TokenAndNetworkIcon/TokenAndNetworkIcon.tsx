import React from 'react';
import { TokenIcon } from 'src/ui/ui-kit/TokenIcon';
import { NetworkIcon } from '../NetworkIcon';
export function TokenAndNetworkIcon({ size, symbol, iconUrl, networkIconUrl, networkName, networkIconSize = Math.round(size * 0.44), outlineWidth = 2, networkIconBorderRadius = 4, style }: any) { return <div style={{ position: 'relative', width: size, height: size, ...style }}><TokenIcon src={iconUrl} symbol={symbol} size={size} /><div style={{ position: 'absolute', right: -outlineWidth, bottom: -outlineWidth, border: `${outlineWidth}px solid var(--white)`, borderRadius: networkIconBorderRadius }}><NetworkIcon src={networkIconUrl} name={networkName} size={networkIconSize} /></div></div>; }
