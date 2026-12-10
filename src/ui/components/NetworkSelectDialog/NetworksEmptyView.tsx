import React from 'react';
export function ShowTestnetsHint() { return <p>Enable testnets to show test networks.</p>; }
export function NetworksEmptyView({ testnetMode }: { testnetMode: boolean }) { return <div>No networks found{testnetMode ? null : <ShowTestnetsHint />}</div>; }
