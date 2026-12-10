import React from 'react';
export function ValueCell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <small>{label}</small>
      <div>{value}</div>
    </div>
  );
}
