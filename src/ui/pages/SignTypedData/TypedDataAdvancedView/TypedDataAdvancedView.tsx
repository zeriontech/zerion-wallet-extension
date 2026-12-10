import React from 'react';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';

export function TypedDataAdvancedView({ typedData }: { typedData: TypedData }) {
  return (
    <pre style={{ margin: 0, padding: 16, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
      {JSON.stringify(typedData, null, 2)}
    </pre>
  );
}
