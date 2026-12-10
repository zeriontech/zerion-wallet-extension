import React from 'react';
import { CircleSpinner } from 'src/ui/ui-kit/CircleSpinner';
import { FillView } from '../FillView';
export function ViewLoading({ size = '24px', kind = 'default' }: { size?: string; kind?: 'default' | 'network' }) { return <FillView>{kind === 'network' && !navigator.onLine ? 'You are offline' : <CircleSpinner size={size} />}</FillView>; }
export function ViewLoadingSuspense({ children, ...props }: React.PropsWithChildren<{ size?: string; kind?: 'default' | 'network' }>) { return <React.Suspense fallback={<ViewLoading {...props} />}>{children}</React.Suspense>; }
