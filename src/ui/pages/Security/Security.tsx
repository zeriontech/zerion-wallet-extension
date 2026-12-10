import React from 'react';
import { getPasskeyTitle } from './passkey';
export function Security() {
  return (
    <main>
      <h1>Security</h1>
      <a href="/security/auto-lock">Auto-Lock Timer</a>
      <p>{getPasskeyTitle()}</p>
    </main>
  );
}
