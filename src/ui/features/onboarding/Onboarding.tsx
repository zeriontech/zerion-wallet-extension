import React from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { Success } from './Success';
import { Welcome } from './Welcome';
import { Import } from './Import';
import { CreateUser } from './CreateUser';
import { Hardware } from './Hardware';
import { Backup } from './Backup';
import { ShareData } from './ShareData';
import { PageLayout } from './shared/PageLayout';
import { SessionExpired } from './shared/SessionExpired';
export function Onboarding() {
  const navigate = useNavigate();
  const page = (node: React.ReactNode) => <PageLayout>{node}</PageLayout>;
  return (
    <Routes>
      <Route path="/onboarding" element={page(<ShareData />)} />
      <Route path="/onboarding/welcome" element={page(<Welcome />)} />
      <Route path="/onboarding/create/*" element={page(<CreateUser />)} />
      <Route path="/onboarding/backup/*" element={page(<Backup />)} />
      <Route path="/onboarding/import/*" element={page(<Import />)} />
      <Route path="/onboarding/hardware/*" element={<Hardware />} />
      <Route path="/onboarding/success" element={page(<Success />)} />
      <Route
        path="/onboarding/session-expired"
        element={page(<SessionExpired onRestart={() => navigate('/onboarding')} />)}
      />
    </Routes>
  );
}
