import React, { forwardRef } from 'react';

export const AssetSelectorButton = forwardRef<HTMLButtonElement, any>(({ children, asset, ...props }, ref) => <button ref={ref} type="button" {...props}>{children ?? asset?.symbol ?? 'Select asset'}</button>);
