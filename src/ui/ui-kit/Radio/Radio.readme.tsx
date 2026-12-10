import React, { useState } from 'react';
import type { Readme } from 'src/ui-lab/types';
import { WindowSize } from 'src/ui-lab/components/WindowSize';
import { Radio } from './Radio';

function Demo() {
  const [selected, setSelected] = useState('');
  return (
    <WindowSize style={{ padding: 24, background: 'var(--neutral-100)' }}>
      <h2>Radio group</h2>
      {['Apple', 'Mango', 'Cherry'].map((fruit) => (
        <label key={fruit} style={{ display: 'flex', gap: 8, padding: 8 }}>
          <Radio
            name="fruit"
            value={fruit.toLowerCase()}
            checked={selected === fruit}
            onChange={() => setSelected(fruit)}
          />
          {fruit}
        </label>
      ))}
    </WindowSize>
  );
}

export const readme: Readme = {
  id: 'radio-button',
  name: 'Radio Button',
  description: () => <>Decorated radio button</>,
  component: Demo,
};
