import { dehydrate, hydrate, hashQueryKey, defaultShouldDehydrateQuery, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { sessionCacheService } from '../channels';
const storageKey = 'queryClient-cache-v1'; const selected = new Set<string>();
export function persistentQuery<T extends QueryKey>(queryKey: T): T { selected.add(hashQueryKey(queryKey)); return queryKey; }
export async function persistQueryClient(client: QueryClient, maxAge = 604800000) {
  const buster = document.location.pathname.match(/(\w+)\.html$/)?.[1];
  if (!buster) { console.warn('Build hash not fount. QueryClient persistence is disabled.'); return; }
  const saved = await sessionCacheService.request('getItem', { key: storageKey }) as { value?: { timestamp: number; buster: string; clientState: ReturnType<typeof dehydrate> } } | null;
  const record = saved?.value;
  if (record && record.timestamp && Date.now() - record.timestamp <= maxAge && record.buster === buster) { record.clientState.queries.forEach((query) => persistentQuery(query.queryKey)); hydrate(client, record.clientState); }
  else if (record) void sessionCacheService.request('removeItem', { key: storageKey });
  let timer: ReturnType<typeof setTimeout>;
  client.getQueryCache().subscribe((event) => { if (!['added', 'removed', 'updated'].includes(event.type)) return; clearTimeout(timer); timer = setTimeout(() => { const clientState = dehydrate(client, { shouldDehydrateQuery: (query) => selected.has(query.queryHash) && defaultShouldDehydrateQuery(query), dehydrateMutations: false }); void sessionCacheService.request('setItem', { key: storageKey, value: { timestamp: Date.now(), buster, clientState } }); }, 800); });
}
