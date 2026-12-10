import React from 'react';

export function PerpsPositionCardSkeleton() {
  return <article aria-busy="true">—</article>;
}
export function PerpsPositionsListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <PerpsPositionCardSkeleton key={index} />
      ))}
    </>
  );
}
