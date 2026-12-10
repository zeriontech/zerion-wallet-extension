import React from 'react';
import { BaseDialog, type BaseDialogProps } from '../BaseDialog';
export function Dialog2({ title, children, ...props }: BaseDialogProps & { title?: React.ReactNode }) { return <BaseDialog {...props}>{title ? <header>{title}</header> : null}{children}</BaseDialog>; }
