import React from 'react';
import type { AppInfo } from 'src/ui/components/Positions/types';

export function AppLink({ app, style }: { app: AppInfo; style?: React.CSSProperties }) {
  if (!app.url) return null;
  let url: URL;
  try {
    url = new URL(app.url.startsWith('http') ? app.url : `https://${app.url}`);
  } catch {
    return null;
  }
  return (
    <a href={url.href} target="_blank" rel="noopener noreferrer" style={style}>
      {app.name}
    </a>
  );
}
