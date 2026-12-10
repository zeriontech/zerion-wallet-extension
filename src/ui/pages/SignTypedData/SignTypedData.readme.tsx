import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { SignTypedData } from './SignTypedData';

const data = JSON.stringify({
  domain: { name: 'Example', chainId: 1 },
  types: { EIP712Domain: [{ name: 'name', type: 'string' }] },
  primaryType: 'Message',
  message: { contents: 'Hello' },
});

export const readme = {
  id: 'signTypedData',
  name: 'SignTypedData',
  description: null,
  component: () => (
    <MemoryRouter
      initialEntries={[
        `/signTypedData?${new URLSearchParams({ origin: 'https://app.zerion.io', windowId: '0', typedDataRaw: data })}`,
      ]}
    >
      <SignTypedData />
    </MemoryRouter>
  ),
};
