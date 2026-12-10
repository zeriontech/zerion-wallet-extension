export function getBackOrHome(home = '/'): number | string {
  const navigation = 'navigation' in window ? window.navigation : null;
  if (!navigation) return -1;
  const entries = navigation.entries();
  return entries.length === 1 || entries[0] === navigation.currentEntry ? home : -1;
}
