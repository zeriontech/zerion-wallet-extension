import React from 'react';
import { FillView } from '../FillView';

export function EmptyView({ emoji = '🥺', children }: { emoji?: React.ReactNode; children: React.ReactNode }) {
  return <FillView><div style={{ textAlign: 'center' }}><div>{emoji}</div>{children}</div></FillView>;
}
export function EmptyView2(props: { children: React.ReactNode } | { title: React.ReactNode; message: React.ReactNode }) {
  return <FillView><div style={{ textAlign: 'center' }}>{'children' in props ? props.children : <><h3>{props.title}</h3><div>{props.message}</div></>}</div></FillView>;
}
