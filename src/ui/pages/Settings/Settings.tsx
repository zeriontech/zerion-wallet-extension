import React from 'react';
import { BackupFlowSettingsSection } from './BackupFlowSettingsSection';
export function Settings() {
  return (
    <main>
      <h1>Settings</h1>
      <BackupFlowSettingsSection />
      <nav>
        <a href="/manage-wallets">Manage Wallets</a>
        <a href="/connected-sites">Connected Sites</a>
        <a href="/address-book">Address Book</a>
        <a href="/networks">Networks</a>
        <a href="/security">Security</a>
        <a href="/settings/preferences">Preferences</a>
      </nav>
    </main>
  );
}
