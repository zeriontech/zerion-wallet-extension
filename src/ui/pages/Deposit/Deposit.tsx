import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { DepositForm } from './DepositForm';
import { DepositTokenSelect } from './DepositTokenSelect';

export function Deposit() {
  return (
    <Routes>
      <Route path="/" element={<DepositTokenSelect />} />
      <Route path="/form" element={<DepositForm />} />
    </Routes>
  );
}
