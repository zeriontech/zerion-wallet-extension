import React, { useEffect, useRef } from 'react';
import { invariant } from 'src/shared/invariant';
import { isObj } from 'src/shared/isObj';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { saveReferrerData } from 'src/modules/referral-program/storage';
const WEB_APP = new URL('https://app.zerion.io');
interface ReferrerData { referralCode: string; [key: string]: unknown }
const referralApi = ZerionAPI as typeof ZerionAPI & { checkReferral(input: { referralCode: string }): Promise<{ data: ReferrerData }> };
type WebAppCallbackMethod = 'set-referral-code' | 'set-turnstile-token' | 'set-user-id';
interface WebAppMessage { method: WebAppCallbackMethod; params?: unknown }

export function WebAppMessageHandler({ pathname, callbackName, callbackFn, hidden, style }: {
  pathname: string; callbackName: WebAppCallbackMethod; callbackFn: (params?: unknown) => void | Promise<void>; hidden?: boolean; style?: React.CSSProperties;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    invariant(frame.current, 'Iframe should be mounted');
    const source = frame.current.contentWindow;
    const receive = (event: MessageEvent<WebAppMessage>) => {
      if (event.origin === WEB_APP.origin && event.source === source && isObj(event.data) && event.data.method === callbackName) void callbackFn(event.data.params);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [callbackFn, callbackName]);
  return <iframe sandbox="allow-same-origin allow-scripts" ref={frame} src={new URL(pathname, WEB_APP).toString()} hidden={hidden} style={style} />;
}
async function setReferralCode(params: unknown) {
  invariant(isObj(params) && typeof params.referralCode === 'string', 'Got invalid payload from set-referral-code web app message');
  const code = params.referralCode.trim().replace(/[^A-Z0-9]/g, '');
  if (code.length <= 3 || code.length >= 24) throw new Error('Invalid referral code format or length');
  await saveReferrerData((await referralApi.checkReferral({ referralCode: code })).data);
}
export function ReferralProgramHandler() { return <WebAppMessageHandler pathname="/referral-code.html" callbackName="set-referral-code" callbackFn={setReferralCode} hidden />; }
