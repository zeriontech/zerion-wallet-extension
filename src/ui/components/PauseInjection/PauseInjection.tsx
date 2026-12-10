import React from 'react';

export function usePausedData() {
  return {
    tabUrl: undefined,
    isPaused: false,
    pattern: null,
    isPausedForAll: false,
    globalPreferences: undefined,
    setGlobalPreferences: async () => undefined,
    tabData: undefined,
  };
}
export function DisableWalletProviderSettingsItem() {
  return <button type="button">Disable Zerion</button>;
}
export function PausedHeader() {
  return null;
}
export function PausedBanner() {
  return null;
}
