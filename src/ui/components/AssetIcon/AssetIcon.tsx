import React from 'react';
import { TokenIcon } from 'src/ui/ui-kit/TokenIcon';

export function AssetIcon({ asset, fungible, ...props }: any) {
  const item = asset ?? fungible ?? {};
  return <TokenIcon src={item.iconUrl} symbol={item.symbol} {...props} />;
}
