import { UrlContextParam, type UrlContext } from './types/UrlContext';
export function setUrlContext(searchParams: URLSearchParams, params: Partial<UrlContext>) {
  for (const key of Object.values(UrlContextParam)) if (params[key]) searchParams.set(key, params[key]!);
}
