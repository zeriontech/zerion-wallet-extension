import React from 'react';
import { useFetchDappIcon } from './useFetchDappIcon';

export function DappIconFetcher({ url, render }: { url: string; render: (src: string | null) => JSX.Element }) {
  const result = useFetchDappIcon(url);
  return render(result.data ?? null);
}
