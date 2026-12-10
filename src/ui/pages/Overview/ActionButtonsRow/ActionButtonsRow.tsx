import React from 'react';
import { Link } from 'react-router-dom';

export function ActionButtonsRow() {
  return (
    <nav>
      <Link to="/send-form">Send</Link>
      <Link to="/swap">Swap</Link>
      <Link to="/receive">Receive</Link>
    </nav>
  );
}
