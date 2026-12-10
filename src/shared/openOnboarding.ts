import browser from 'webextension-polyfill';
export function openOnboarding() { return browser.tabs.create({ url: browser.runtime.getURL('ui/index.html?appMode=onboarding&windowType=tab') }); }
