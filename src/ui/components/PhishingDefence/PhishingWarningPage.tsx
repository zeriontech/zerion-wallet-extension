import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import browser from 'webextension-polyfill';
import { prepareForHref } from 'src/ui/shared/prepareForHref';
import { walletPort } from 'src/ui/shared/channels';

export function PhishingWarningPage() {
  const [params] = useSearchParams();
  const raw = params.get('url');
  const url = useMemo(() => raw ? prepareForHref(raw) : null, [raw]);
  return <main style={{ background: 'var(--always-black)', color: 'var(--always-white)', padding: 24 }}>
    <h1>Malicious DApp</h1><h2>{url?.hostname ?? ''}</h2><strong>Connection blocked by Zerion</strong>
    <p>Potential risks:</p><ul><li>Theft of recovery phrase or password</li><li>Phishing attacks</li><li>Fake tokens or scams</li></ul>
    <p>If you understand the risks and want to proceed, you can {url ? <a href={url.toString()} onClick={() => { if (url.origin) void walletPort.request('ignoreDappSecurityWarning', { url: url.origin }); }}>continue to the site</a> : 'continue to the site'}.</p>
    <button type="button" onClick={() => { void browser.tabs.create({}); window.close(); }}>Back to Safety</button><footer>Powered by Blockaid</footer>
  </main>;
}
