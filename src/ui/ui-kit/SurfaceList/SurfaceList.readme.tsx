import React from 'react';
import type { Readme } from 'src/ui-lab/types';
import { WindowSize } from 'src/ui-lab/components/WindowSize';
import { Radio } from '../Radio';
import { SurfaceList } from './SurfaceList';

const fruits = ['Apple', 'Mango', 'Cherry'];

function Demo() {
  return (
    <WindowSize style={{ padding: 24, background: 'var(--neutral-100)' }}>
      <h2>Basic List</h2>
      <SurfaceList
        items={fruits.map((fruit) => ({ key: fruit, component: <span>{fruit}</span> }))}
      />
      <h2>Interactive</h2>
      <SurfaceList
        items={fruits.map((fruit) => ({
          key: fruit,
          component: <span>{fruit}</span>,
          onClick: () => undefined,
        }))}
      />
      <h2>Radio group</h2>
      <SurfaceList
        items={fruits.map((fruit) => ({
          key: fruit,
          component: (
            <label>
              <Radio name="fruit" value={fruit.toLowerCase()} /> {fruit}
            </label>
          ),
        }))}
      />
    </WindowSize>
  );
}

export const readme: Readme = {
  id: 'surfaceList',
  name: 'SurfaceList',
  description: null,
  component: Demo,
};
