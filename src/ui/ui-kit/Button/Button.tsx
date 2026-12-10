import React from 'react';
import type { ComponentPropsWithoutRef, ComponentPropsWithRef, ElementType } from 'react';
export type Kind = 'primary' | 'regular' | 'neutral' | 'ghost' | 'danger' | 'warning' | 'loading-border' | 'text-primary';
export type Size = 60 | 56 | 48 | 44 | 40 | 36 | 32 | 28;
export const borderRadius: Record<Size, number> = { 28: 8, 32: 8, 36: 12, 40: 12, 44: 16, 48: 16, 56: 20, 60: 20 };
export const kinds: Record<Kind, (size: number) => React.CSSProperties> = {
  primary: () => ({ paddingInline: 48 }), regular: () => ({}), neutral: () => ({}), danger: () => ({}), warning: () => ({}),
  ghost: (size) => ({ paddingInline: size <= 44 ? 4 : 8 }), 'text-primary': () => ({ height: 'auto', borderRadius: 0 }), 'loading-border': () => ({ border: '2px solid transparent' }),
};
const Element = <As extends ElementType = 'button'>({ as, kind = 'primary', size = 44, style, ...props }: { as?: As; kind?: Kind; size?: Size } & ComponentPropsWithoutRef<As>, ref: React.Ref<ComponentPropsWithRef<As>['ref']>) => React.createElement(as || 'button', { ref, style: { border: 'none', textDecoration: 'none', borderRadius: borderRadius[size], height: size, ...kinds[kind](size), ...style }, ...props });
export const Button = React.forwardRef(Element) as typeof Element;
