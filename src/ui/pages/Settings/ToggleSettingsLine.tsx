import React from 'react';
export function ToggleSettingLine({ checked, onChange, text, detailText, disabled }: { checked: boolean; onChange: (event: React.ChangeEvent<HTMLInputElement>) => void; text: NonNullable<React.ReactNode>; detailText: React.ReactNode | null; disabled?: boolean }) {
  return <label><span>{text}{detailText && <small>{detailText}</small>}</span><input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} /></label>;
}
