import React from 'react';
import { useProfileName } from 'src/ui/shared/useProfileName';
export function WalletDisplayName({ wallet, padding, maxCharacters, render }: any) { const result = useProfileName(wallet, { padding, maxCharacters }); return render ? render(result) : <span style={{ wordBreak: 'break-all' }}>{result.value}</span>; }
