import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { invariant } from 'src/shared/invariant';
export function ImportSuccess() { const [params] = useSearchParams(); const addresses = params.getAll('address'); const next = params.get('next'); invariant(next, '"Next" param is required'); invariant(addresses.length, 'address parameters are missing'); return <main><h1>Connected Successfully!</h1><p>You've successfully added {addresses.length} {addresses.length === 1 ? 'address' : 'addresses'}</p><a href={next}>Done</a></main>; }
