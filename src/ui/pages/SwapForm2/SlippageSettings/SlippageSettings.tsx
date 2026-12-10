import React, { useState } from 'react';
import type { Chain } from 'src/modules/networks/Chain';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';

export function SlippageSettings({ configuration, onConfigurationChange, includeAuto = false }: {
  chain: Chain; configuration: CustomConfiguration; onConfigurationChange: (value: CustomConfiguration) => void; includeAuto?: boolean;
}) {
  const [value, setValue] = useState(configuration.slippage == null ? '' : String(configuration.slippage * 100));
  return <form onSubmit={(event) => { event.preventDefault(); const slippage = value === '' && includeAuto ? null : Number(value) / 100; if (slippage == null || Number.isFinite(slippage)) onConfigurationChange({ ...configuration, slippage }); }}>
    {includeAuto ? <button type="button" aria-pressed={value === ''} onClick={() => setValue('')}>Auto</button> : null}
    {[0.5, 1, 3].map((option) => <button type="button" key={option} aria-pressed={value === String(option)} onClick={() => setValue(String(option))}>{option}%</button>)}
    <label>Custom <input type="number" min="0" step="0.01" value={value} onChange={(event) => setValue(event.currentTarget.value)} />%</label><button type="submit">Save</button>
  </form>;
}
