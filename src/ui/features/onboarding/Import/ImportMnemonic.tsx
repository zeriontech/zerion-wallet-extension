import React, { useState } from 'react';
export function ImportMnemonic({ onSubmit }: { onSubmit(mnemonic: string): void }) {
  const [value, setValue] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(value);
      }}
    >
      <textarea value={value} onChange={(event) => setValue(event.target.value)} />
      <button type="submit">Continue</button>
    </form>
  );
}
