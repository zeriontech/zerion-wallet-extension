import React, { createContext, useContext } from 'react';
import { NavLink, type NavLinkProps } from 'react-router-dom';
export const kinds = ['primary', 'secondary'] as const;
type Kind = typeof kinds[number];
const Context = createContext<Kind>('primary');
export function SegmentedControlRadio(props: React.HTMLProps<HTMLInputElement>) { const kind = useContext(Context); return <label data-kind={kind}>{props.children}<input {...props} type="radio" /></label>; }
export function SegmentedControlLink({ children, textKind: _textKind, ...props }: NavLinkProps & { textKind?: string }) { const kind = useContext(Context); return <NavLink data-kind={kind} {...props}>{children}</NavLink>; }
export function SegmentedControlGroup({ kind = 'primary', childrenLayout = 'spread-children-evenly', children, ...props }: React.HTMLProps<HTMLDivElement> & { kind?: Kind; childrenLayout?: 'spread-children-evenly' | 'start' }) { return <div data-kind={kind} style={{ display: 'flex', justifyContent: childrenLayout === 'spread-children-evenly' ? 'space-evenly' : 'flex-start', ...props.style }} {...props}><Context.Provider value={kind}>{children}</Context.Provider></div>; }
