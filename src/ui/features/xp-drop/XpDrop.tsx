import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { XpDropClaimFlow } from './XpDropClaimFlow';
import { XpDropOnboarding } from './XpDropOnboarding';

export function XpDrop() {
  return (
    <Routes>
      <Route path="/onboarding/*" element={<XpDropOnboarding />} />
      <Route path="/claim/*" element={<XpDropClaimFlow />} />
    </Routes>
  );
}
