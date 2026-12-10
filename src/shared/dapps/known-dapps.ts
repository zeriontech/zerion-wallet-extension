import { data } from './dapps-list.data';

const origins = new Set(data.map(({ url }) => new URL(url).origin));
export function isKnownDapp({ origin }: { origin: string }) {
  return origins.has(origin);
}
