import React from 'react';
import type { ComponentPropsWithoutRef, ComponentPropsWithRef, ElementType } from 'react';
export const SurfaceComponent = <As extends ElementType = 'div'>({ as, padding, style, ...props }: { as?: As; padding?: React.CSSProperties['padding'] } & ComponentPropsWithoutRef<As>, ref: React.Ref<ComponentPropsWithRef<As>['ref']>) => React.createElement(as || 'div', { ref, style: { borderRadius: 'var(--surface-border-radius, 12px)', backgroundColor: 'var(--surface-background-color, var(--z-index-1))', padding, ...style }, ...props });
export const Surface = React.forwardRef(SurfaceComponent) as typeof SurfaceComponent;
