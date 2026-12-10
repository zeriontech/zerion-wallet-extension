import React from 'react';
export interface Props extends React.SVGAttributes<SVGElement> { size?: string; color?: string; trackWidth?: string; trackColor?: string }
export function CircleSpinner({ size = '1em', color = 'currentColor', trackWidth = '10%', trackColor = 'color-mix(in srgb, currentColor 20%, transparent)', style, ...props }: Props) {
  return <svg style={{ color, animation: 'spin 1s linear infinite', ...style }} width={size} height={size} viewBox="0 0 100 100" {...props}><circle fill="none" stroke={trackColor} strokeWidth={trackWidth} cx="50%" cy="50%" r="45%" /><circle fill="none" stroke="currentColor" strokeWidth={trackWidth} strokeDasharray="180 100" cx="50%" cy="50%" r="45%" /></svg>;
}
