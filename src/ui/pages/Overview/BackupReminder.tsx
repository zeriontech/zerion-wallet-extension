import React, { useState } from 'react';

export function BackupReminder() {
  const [visible, setVisible] = useState(true);
  return visible ? (
    <aside>
      <strong>Back up your wallet</strong>
      <button onClick={() => setVisible(false)}>Dismiss</button>
    </aside>
  ) : null;
}
