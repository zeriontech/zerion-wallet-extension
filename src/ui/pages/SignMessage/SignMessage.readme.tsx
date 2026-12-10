import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { SignMessage } from './SignMessage';

export const readme = {
  id: 'signMessage',
  name: 'SignMessage',
  description: null,
  component: () => (
    <MemoryRouter
      initialEntries={[
        '/signMessage?origin=https%3A%2F%2Fapp.zerion.io&windowId=0&message=Hello%2C+world',
      ]}
    >
      <SignMessage />
    </MemoryRouter>
  ),
};
