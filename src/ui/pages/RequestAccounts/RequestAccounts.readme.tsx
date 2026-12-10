import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { RequestAccounts } from './RequestAccounts';

export const readme = {
  id: 'requestAccounts',
  name: 'RequestAccounts',
  description: null,
  component: () => (
    <MemoryRouter initialEntries={['/requestAccounts?origin=https%3A%2F%2Fzerion.io&windowId=1']}>
      <RequestAccounts />
    </MemoryRouter>
  ),
};
