export function pushUnique<T>(array: T[], item: T) {
  if (!array.includes(item)) array.push(item);
  return array;
}
export function removeFromArray<T>(array: T[], item: T) {
  const index = array.indexOf(item);
  if (index >= 0) array.splice(index, 1);
  return array;
}
export function bringToFront<T>(array: T[], predicate: (item: T) => boolean) {
  const index = array.findIndex(predicate);
  if (index > 0) array.unshift(...array.splice(index, 1));
  return array;
}
