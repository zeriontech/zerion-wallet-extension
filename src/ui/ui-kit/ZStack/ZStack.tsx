import React from 'react';
export function ZStack({ hideLowerElements = false, alignItems, justifyContent, style, children, ...props }: React.HTMLAttributes<HTMLDivElement> & { hideLowerElements?: boolean; alignItems?: React.CSSProperties['alignItems']; justifyContent?: React.CSSProperties['justifyContent'] }) {
  const nodes = React.Children.toArray(children);
  return <div style={{ display: 'grid', alignItems, justifyContent, ...style }} {...props}>{nodes.map((child, index) => <div key={index} style={{ gridArea: '1 / 1', visibility: hideLowerElements && index < nodes.length - 1 ? 'hidden' : undefined }}>{child}</div>)}</div>;
}
