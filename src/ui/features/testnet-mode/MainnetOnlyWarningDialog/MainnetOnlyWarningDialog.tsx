import React, { useState } from 'react';
import { usePreferences } from '../../preferences';
type ClickHandler<T extends 'button' | 'a'> = T extends 'a' ? React.AnchorHTMLAttributes<HTMLAnchorElement>['onClick'] : React.ButtonHTMLAttributes<HTMLButtonElement>['onClick'];
export function WithMainnetOnlyWarningDialog<T extends 'button' | 'a'>({ onClick, message, render }: {
  onClick?: ClickHandler<T>; message: React.ReactNode; render: (props: { handleClick: NonNullable<ClickHandler<T>> }) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const testnet = usePreferences().preferences?.testnetMode?.on;
  const handleClick = ((event: React.MouseEvent) => {
    if (testnet) { event.preventDefault(); setOpen(true); }
    else (onClick as ((value: React.MouseEvent) => void) | undefined)?.(event);
  }) as NonNullable<ClickHandler<T>>;
  return <>{render({ handleClick })}{open ? <dialog open><p>{message}</p><p>Disable Testnet Mode to continue</p><button type="button" onClick={() => setOpen(false)}>Ok</button></dialog> : null}</>;
}
