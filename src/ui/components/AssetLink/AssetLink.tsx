import React from 'react';

export function AssetAnchor({ children, href, ...props }: any) {
  return <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>;
}

export function AssetLink({ fungible, title }: any) {
  return <AssetAnchor href={fungible?.url}>{title ?? fungible?.name ?? fungible?.symbol}</AssetAnchor>;
}
