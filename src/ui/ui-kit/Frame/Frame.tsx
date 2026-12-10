import React from 'react';
import type { ComponentPropsWithoutRef, ComponentPropsWithRef, ElementType } from 'react';
const Element = <As extends ElementType = 'div'>({ as, interactiveStyles: _interactive, ...props }: { as?: As; interactiveStyles?: boolean } & ComponentPropsWithoutRef<As>, ref: React.Ref<ComponentPropsWithRef<As>['ref']>) => React.createElement(as || 'div', { ref, ...props });
export const Frame = React.forwardRef(Element) as typeof Element;
