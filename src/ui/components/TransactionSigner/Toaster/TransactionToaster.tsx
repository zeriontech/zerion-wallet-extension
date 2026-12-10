import React from 'react';
import { getSubtitle, getTitle, getTerminalAction } from './toasterCopy';
import { useToasterSession } from './useToasterSession';
import { ToasterIcons } from './ToasterIcons';
import { ToasterLoaderLine } from './ToasterLoaderLine';

export function TransactionToaster() {
  const session = useToasterSession();
  if (!session.visible) return null;
  const view = session.current?.toaster;
  const subtitle = getSubtitle(view, session.terminal);
  const action = getTerminalAction(session.terminal);
  return <aside role="status" onMouseEnter={() => session.setHovered(true)} onMouseLeave={() => session.setHovered(false)}>
    <ToasterIcons view={view} /><strong>{getTitle(view, session.terminal)}</strong>
    {subtitle ? <span>{subtitle.type === 'text' ? subtitle.text : `${subtitle.from} → ${subtitle.to}`}</span> : null}
    {action ? <a href={action.to}>{action.label}</a> : null}<button type="button" aria-label="Dismiss" onClick={session.dismiss}>×</button>
    <ToasterLoaderLine terminal={session.terminal} />
  </aside>;
}
