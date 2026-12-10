import { expect, test } from 'vitest';

import { PAGE_ENTRIES } from '../../../../../scripts/manifest.mjs';
import { setUrlContext } from '../../../../shared/setUrlContext';

test('the browser pages use the popup shell entry points', () => {
  expect(PAGE_ENTRIES).toEqual({
    popup: 'ui/popup.html',
    ledger: 'ui/hardware-wallet/ledger.html',
    sidepanel: 'ui/sidepanel.html',
  });
});

test('a popup route can be opened as a tab without losing its existing query', () => {
  const route = new URL(`chrome-extension://wallet/${PAGE_ENTRIES.popup}?request=connect#/overview`);

  setUrlContext(route.searchParams, { windowType: 'tab', windowLayout: 'page' });

  expect(route.toString()).toBe(
    'chrome-extension://wallet/ui/popup.html?request=connect&windowLayout=page&windowType=tab#/overview',
  );
});

test('supplying no shell context leaves the route unchanged', () => {
  const searchParams = new URLSearchParams('request=connect&windowType=dialog');

  setUrlContext(searchParams, {});

  expect(searchParams.toString()).toBe('request=connect&windowType=dialog');
});

test('new shell context replaces previous values and keeps unrelated parameters', () => {
  const searchParams = new URLSearchParams(
    'windowType=popup&windowType=dialog&windowLayout=column&appMode=wallet&request=sign',
  );

  setUrlContext(searchParams, {
    windowType: 'sidepanel',
    windowLayout: 'page',
    appMode: 'onboarding',
  });

  expect(searchParams.toString()).toBe(
    'windowType=sidepanel&windowLayout=page&appMode=onboarding&request=sign',
  );
});
