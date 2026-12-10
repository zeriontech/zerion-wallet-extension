import React from 'react';
import { SurfaceList, type Item } from '../SurfaceList';
type Props = { items: Item[]; estimateSize?: number; style?: React.CSSProperties };
export function WindowVirtualizedSurfaceList(props: Props) { return <SurfaceList {...props} />; }
export function DialogVirtualizedSurfaceList(props: Props) { return <SurfaceList {...props} />; }
export function VirtualizedSurfaceList(props: Props) { return <SurfaceList {...props} />; }
