import React from 'react';
import { formatTokenValue } from 'src/shared/units/formatTokenValue';

function Asset({ item, prefix = '' }: { item: any; prefix?: string }) {
  const asset = item.fungible ?? item.nft ?? item.collection;
  if (!asset) return null;
  const symbol = asset.symbol ?? asset.name ?? asset.metadata?.name ?? 'Asset';
  const quantity = item.unlimited ? 'Unlimited' : item.amount?.quantity ? `${prefix}${formatTokenValue(item.amount.quantity, '')}` : '';
  return <div>{quantity ? <strong>{quantity} </strong> : null}<span>{symbol}</span></div>;
}

export function ActInfo({ act, elementEnd }: { address: string; act: any; initialDelay: number; elementEnd: React.ReactNode }) {
  const content = (act as any)?.content;
  const approvals = content?.approvals ?? [];
  const outgoing = (content?.transfers ?? []).filter((item: any) => item.direction === 'out');
  const incoming = (content?.transfers ?? []).filter((item: any) => item.direction === 'in');
  if (!approvals.length && !outgoing.length && !incoming.length) return null;
  return <div>{approvals.length ? <section><small>Allow to Spend</small>{approvals.map((item: any, i: number) => <Asset key={i} item={item} />)}</section> : null}{outgoing.length ? <section><small>Send</small>{outgoing.map((item: any, i: number) => <Asset key={i} item={item} prefix="−" />)}</section> : null}{incoming.length ? <section><small>Receive</small>{incoming.map((item: any, i: number) => <Asset key={i} item={item} prefix="+" />)}</section> : null}{elementEnd}</div>;
}
