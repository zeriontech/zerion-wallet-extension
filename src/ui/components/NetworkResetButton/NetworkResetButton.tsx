import React from 'react';
export function NetworkResetButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}>
      Reset network
    </button>
  );
}
