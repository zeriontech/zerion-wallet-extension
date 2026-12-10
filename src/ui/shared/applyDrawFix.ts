import browser from 'webextension-polyfill';
export function applyDrawFix() {
  if (
    window.screenLeft >= 0 &&
    window.screenTop >= 0 &&
    window.screenLeft <= window.screen.width &&
    window.screenTop <= window.screen.height
  )
    return;
  void browser.runtime.getPlatformInfo().then((info) => {
    if (info.os !== 'mac') return;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(
      '@keyframes extension-redraw{to{opacity:.99}}html{animation:extension-redraw 1s linear infinite}',
    );
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  });
}
