import React from 'react';
import { Link } from 'react-router-dom';

export function SearchLinkIcon() {
  return (
    <Link
      to="/search"
      title="Search"
      aria-label="Search"
      style={{ padding: 8, textDecoration: 'none' }}
    >
      ⌕
    </Link>
  );
}
