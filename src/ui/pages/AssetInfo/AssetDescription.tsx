import React, { useState } from 'react';
import type { AssetFullInfo } from 'src/modules/zerion-api/requests/asset-get-fungible-full-info';

export function AssetDescription({ assetFullInfo }: { assetFullInfo: AssetFullInfo }) {
  const [expanded, setExpanded] = useState(false);
  const description = assetFullInfo.extra.description;
  if (!description) return null;
  const clipped = description.length > 240 && !expanded;
  return (
    <section>
      <h3>About {assetFullInfo.fungible.name}</h3>
      <p>{clipped ? `${description.slice(0, 240)}…` : description}</p>
      {description.length > 240 ? (
        <button onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show less' : 'Show more'}
        </button>
      ) : null}
    </section>
  );
}
