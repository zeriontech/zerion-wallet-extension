import React from 'react';

export function Toolbar({
  coin,
  displayName,
  className,
  style,
}: {
  coin: string;
  displayName: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className={className} style={style} data-coin={coin}>
      <strong>{displayName}</strong>
    </div>
  );
}

export function ToolbarSkeleton() {
  return <div aria-busy="true">—</div>;
}
