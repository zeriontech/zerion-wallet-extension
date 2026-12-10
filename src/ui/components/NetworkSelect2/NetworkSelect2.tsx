import React from 'react';
export function NetworkSelect2({ open, onClose, onSelect, value, children }: any) { if (!open) return null; return <dialog open><div>{children}</div><button type="button" onClick={() => onSelect(value)}>Select</button><button type="button" onClick={onClose}>Close</button></dialog>; }
