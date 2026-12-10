import React from 'react';
export type TooltipProps = React.HTMLAttributes<HTMLSpanElement> & { content?: React.ReactNode; portal?: boolean; portalElement?: HTMLElement | null };
export function Tooltip({ content, portal: _portal = true, portalElement: _element, children, ...props }: TooltipProps) { return <span title={typeof content === 'string' ? content : undefined} {...props}>{children}{typeof content === 'string' ? null : content}</span>; }
