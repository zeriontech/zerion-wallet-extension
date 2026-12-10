import React from 'react';
import type { LedgerError } from '@zeriontech/hardware-wallet-connection';
export function TroubleshootingDialog({ error }: { error: LedgerError | null }) { return <details><summary>Troubleshooting</summary><p>{error?.toString() ?? 'Reconnect your Ledger and ensure the correct app is open.'}</p></details>; }
