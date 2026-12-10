import React from 'react';
import { ViewLoading } from '../ViewLoading';
export function ViewSuspense({
  children,
  fallback,
}: React.PropsWithChildren<{ logDelays?: boolean; fallback?: React.ReactNode }>) {
  return <React.Suspense fallback={fallback ?? <ViewLoading />}>{children}</React.Suspense>;
}
