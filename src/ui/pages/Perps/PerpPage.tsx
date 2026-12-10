import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { RiskDisclosureBlock } from './Blocks/RiskDisclosureBlock';

export function PerpPage() {
  const { perp_id: id = '' } = useParams();
  const coin = decodeURIComponent(id);
  return (
    <main>
      <header>
        <Link to="/perps">Perpetuals</Link>
        <h1>{coin}</h1>
      </header>
      <nav>
        <Link to={`/perps/${encodeURIComponent(coin)}/trade?mode=open&side=long`}>Long</Link>{' '}
        <Link to={`/perps/${encodeURIComponent(coin)}/trade?mode=open&side=short`}>Short</Link>
      </nav>
      <RiskDisclosureBlock />
    </main>
  );
}
