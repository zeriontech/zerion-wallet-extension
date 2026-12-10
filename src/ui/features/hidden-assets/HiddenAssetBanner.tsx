import React from 'react';
export function HiddenAssetBanner({ onUnhide }: { onUnhide: () => void }) {
  return (
    <button type="button" onClick={onUnhide}>
      Unhide
    </button>
  );
}
