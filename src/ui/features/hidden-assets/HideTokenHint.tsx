import React from 'react';
export function HideTokenHint({ onDismiss }: { onDismiss?: () => void }) {
  return (
    <button type="button" onClick={onDismiss}>
      Hide spam tokens
    </button>
  );
}
