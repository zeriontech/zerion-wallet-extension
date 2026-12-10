import React from 'react';

export type VirtualListItem<T> =
  | { kind: 'item'; key: string; data: T }
  | { kind: 'header'; key: string; label: string; icon?: React.ComponentType<React.SVGProps<SVGSVGElement>> };

export function VirtualizedTokenList<T>({
  items,
  renderItem,
  renderHeader,
}: {
  items: VirtualListItem<T>[];
  renderItem: (data: T, index: number) => React.ReactNode;
  renderHeader?: (label: string, icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>) => React.ReactNode;
  rowHeight?: number;
}) {
  return <div role="listbox">{items.map((item, index) => <div key={item.key}>{item.kind === 'header' ? renderHeader?.(item.label, item.icon) : renderItem(item.data, index)}</div>)}</div>;
}
