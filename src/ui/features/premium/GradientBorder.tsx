import React, { useId } from 'react';

export function GradientBorder({
  width,
  height,
  borderRadius,
  strokeWidth = 2,
}: {
  width: number;
  height: number;
  borderRadius: number;
  strokeWidth?: number;
}) {
  const id = useId();
  const inset = strokeWidth / 2;
  return (
    <div style={{ position: 'absolute', inset: '0 auto auto 0', pointerEvents: 'none' }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3232DC" />
            <stop offset="50%" stopColor="#804CBA" />
            <stop offset="100%" stopColor="#FF7583" />
          </linearGradient>
        </defs>
        <rect
          x={inset}
          y={inset}
          rx={borderRadius - inset}
          width={width - strokeWidth}
          height={height - strokeWidth}
          strokeWidth={strokeWidth}
          fill="transparent"
          stroke={`url(#${id})`}
        />
      </svg>
    </div>
  );
}
