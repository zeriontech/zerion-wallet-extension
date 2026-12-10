import React from 'react';

export const FillView = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { adjustForNavigationBar?: boolean }>(({ style, adjustForNavigationBar: _adjust, ...props }, ref) => <div ref={ref} style={{ height: '100%', flexGrow: 1, display: 'grid', alignContent: 'center', justifyItems: 'center', ...style }} {...props} />);

export function CenteredFillViewportView({ maxHeight, wrapperStyle, children, ...props }: any) {
  return <div style={{ maxHeight, display: 'grid', ...wrapperStyle }}><div {...props}>{children}</div></div>;
}
