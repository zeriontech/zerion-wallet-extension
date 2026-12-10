import React from 'react';

const minute = 60_000;
const timerOptions: Array<readonly [PropertyKey, string]> = [
  [minute, '1 Minute'],
  ...(process.env.NODE_ENV === 'development' ? [[2 * minute, '2 Minutes'], [3 * minute, '3 Minutes'], [5 * minute, '5 Minutes']] : []),
  [10 * minute, '10 Minutes'], [60 * minute, '1 Hour'], [12 * 60 * minute, '12 Hours'],
  [24 * 60 * minute, '24 Hours'], ['none', 'None'],
];
export const AUTO_LOCK_TIMER_OPTIONS_TITLES = Object.fromEntries(timerOptions);

export function AutoLockTimer() {
  return <main><h1>Auto-Lock Timer</h1>{Object.values(AUTO_LOCK_TIMER_OPTIONS_TITLES).map((title) => <div key={title}>{title}</div>)}</main>;
}
