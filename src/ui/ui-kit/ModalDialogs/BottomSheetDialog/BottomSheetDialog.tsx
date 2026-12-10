import React from 'react';
import { BaseDialog, type BaseDialogProps } from '../BaseDialog';
export enum AnimationPreset { slideUp, slideUpNoFadeIn }
export const BottomSheetDialog = React.forwardRef<HTMLDialogElement, BaseDialogProps & { height?: React.CSSProperties['height']; animationPreset?: AnimationPreset; displayGrid?: boolean }>(({ height = '70vh', animationPreset: _animation, displayGrid, style, containerStyle, ...props }, ref) => <BaseDialog ref={ref} style={{ border: 0, bottom: 0, marginBottom: 0, padding: 0, height, width: '100%', ...style }} containerStyle={{ display: displayGrid ? 'grid' : undefined, background: 'var(--z-index-0)', borderRadius: '12px 12px 0 0', padding: 24, ...containerStyle }} {...props} />);
