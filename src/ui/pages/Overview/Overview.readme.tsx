import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { Overview } from './Overview';

export const readme = {
  id: 'overview',
  name: 'Overview',
  description: null,
  component: () => (
    <MemoryRouter initialEntries={['/overview']}>
      <Overview />
    </MemoryRouter>
  ),
};
