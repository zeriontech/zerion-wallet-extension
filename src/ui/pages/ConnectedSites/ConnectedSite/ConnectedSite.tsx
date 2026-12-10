import React from 'react';
import { useParams } from 'react-router-dom';
export function ConnectedSite() { const { originName } = useParams(); return <main><h1>{originName ? new URL(originName).hostname : 'Connected Site'}</h1></main>; }
