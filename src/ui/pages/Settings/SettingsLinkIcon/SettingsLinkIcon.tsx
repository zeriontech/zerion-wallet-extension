import React from 'react';
import { useSettingsTodosCount } from '../useSettingsTodosCount';
export function SettingsLinkIcon() {
  const count = useSettingsTodosCount();
  return (
    <a href="/settings" title="Settings">
      Settings{count > 0 && <sup>{count}</sup>}
    </a>
  );
}
