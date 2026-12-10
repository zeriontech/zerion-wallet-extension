import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import type { Readme } from 'src/ui-lab/types';
import { ViewSuspense } from 'src/ui/components/ViewSuspense';
import { WindowSize } from 'src/ui-lab/components/WindowSize';
import { SendTransaction } from './SendTransaction';
import { sample } from './transactions.sample';

const origins = ['https://app.zerion.io/', 'https://app.uniswap.org/', 'https://app.sushi.com/'];

export const readme: Readme = {
  id: 'send-transaction',
  name: 'SendTransaction',
  description: null,
  component() {
    return (
      <main style={{ display: 'flex', gap: 12, overflowX: 'auto' }}>
        {Object.entries(sample).map(([name, transaction], index) => {
          const query = new URLSearchParams({
            origin: origins[index % origins.length],
            transaction: JSON.stringify(transaction),
            windowId: String(index),
          });
          return (
            <section key={name} style={{ minWidth: 360 }}>
              <header>{name}</header>
              <MemoryRouter initialEntries={[`/sendTransaction?${query}`]}>
                <WindowSize>
                  <ViewSuspense>
                    <SendTransaction />
                  </ViewSuspense>
                </WindowSize>
              </MemoryRouter>
            </section>
          );
        })}
      </main>
    );
  },
};
