import type { Payload } from './wallet-get-actions';
export function getPageRequestParams(params: Payload, pageParam: string | undefined): Payload {
  const { includePending, ...rest } = params,
    cursor = pageParam ?? params.cursor;
  return includePending && !cursor ? { ...rest, cursor, includePending } : { ...rest, cursor };
}
