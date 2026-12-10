import React from 'react';

export function DetailRow({ label, value, onClick }: { label: React.ReactNode; value: React.ReactNode; onClick?: () => void }) {
  const content = <><span>{label}</span><strong>{value}</strong></>;
  const style = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
  return onClick ? <button type="button" onClick={onClick} style={style}>{content}</button> : <div style={style}>{content}</div>;
}
