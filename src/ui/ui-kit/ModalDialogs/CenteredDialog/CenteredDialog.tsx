import React from 'react';
import { BaseDialog, type BaseDialogProps } from '../BaseDialog';
export const CenteredDialog = React.forwardRef<HTMLDialogElement, BaseDialogProps>(({ style, containerStyle, ...props }, ref) => <BaseDialog ref={ref} style={{ border: 0, padding: 0, borderRadius: 16, ...style }} containerStyle={{ padding: 24, ...containerStyle }} {...props} />);
