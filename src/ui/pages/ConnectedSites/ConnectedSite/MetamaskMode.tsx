import React from 'react';
export function MetamaskMode({ originName: _originName, onClick }: { originName: string; onClick?(): void }) { return <label>MetaMask Mode <input type="checkbox" onClick={onClick} /></label>; }
