import React, { useLayoutEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Store } from 'src/shared/store/store';
import { useStore } from 'src/shared/store/useStore';
import { getDocumentTitle } from 'src/ui/shared/getDocumentTitle';
import { BackButton } from '../BackButton';

const hidden = new Set(['/', '/intro', '/overview', '/overview/nfts', '/overview/history', '/overview/perps', '/overview/pnl', '/login', '/addEthereumChain', '/switchEthereumChain', '/sendTransaction', '/signMessage', '/signTypedData', '/invite', '/requestAccounts', '/testnetModeGuard', '/phishing-warning', '/restore-data']);
const visibility = new Store(true);
export function hideURLBarFor(path: string) { hidden.add(path); }
export function toggleUrlBar(on: boolean) { visibility.setState(on); }
export const NAVIGATION_BAR_HEIGHT = 46;
export function DocumentTitle({ title }: { title: string }) { useLayoutEffect(() => { document.title = getDocumentTitle(title); }, [title]); return null; }
export function URLBar() { const navigate = useNavigate(); const { pathname } = useLocation(); const show = useStore(visibility); if (!show || hidden.has(pathname)) return null; const title = pathname.split('/').pop()?.replace(/-|%20/g, ' ') || ''; return <nav style={{ height: NAVIGATION_BAR_HEIGHT, display: 'grid', gridTemplateColumns: '40px 1fr 40px', alignItems: 'center' }}><BackButton onClick={() => navigate(-1)} /><strong style={{ textAlign: 'center', textTransform: 'capitalize' }}>{title}</strong><DocumentTitle title={title} /></nav>; }
