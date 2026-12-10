import React from 'react';
import type { ToasterTarget } from './useToasterTarget';

export function ToasterActions({ target }: { target: ToasterTarget; reducedMotion: boolean }) {
  return <span>{target.hash ? <button type="button" title="Copy transaction hash" onClick={(event) => { event.stopPropagation(); void navigator.clipboard.writeText(target.hash as string); }}>Copy</button> : null}{target.explorerUrl ? <a href={target.explorerUrl} target="_blank" rel="noopener noreferrer" onClick={(event) => event.stopPropagation()}>View</a> : null}</span>;
}
export function ToasterHistoryAction({ label, onClick }: { label: string; reducedMotion: boolean; onClick: () => void }) {
  return <button type="button" onClick={(event) => { event.stopPropagation(); onClick(); }}>{label}</button>;
}
