import React from 'react';
import type { AssetFullInfo } from 'src/modules/zerion-api/requests/asset-get-fungible-full-info';

export function AssetResources({ assetFullInfo }: { assetFullInfo: AssetFullInfo }) {
  const resources = assetFullInfo.extra.relevantResources;
  if (!resources.length) return null;
  return (
    <section>
      <h3>Resources</h3>
      {resources.map((resource) => (
        <a key={resource.url} href={resource.url} target="_blank" rel="noopener noreferrer">
          {resource.displayableName || resource.name}
        </a>
      ))}
    </section>
  );
}
