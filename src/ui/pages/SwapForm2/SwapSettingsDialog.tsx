import React from 'react';
export function SwapSettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) { return open ? <div role="dialog" aria-label="Swap settings"><button onClick={onClose}>Close</button></div> : null; }
