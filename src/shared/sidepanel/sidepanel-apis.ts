export async function getActiveTab() {
  return (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
}
export async function openSidePanel({ windowId }: { windowId?: number }) {
  const tab = await getActiveTab();
  return chrome.sidePanel.open(windowId != null ? { windowId } : { tabId: tab.id! });
}
