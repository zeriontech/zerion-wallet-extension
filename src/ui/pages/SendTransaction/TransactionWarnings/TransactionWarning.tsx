import React from 'react';

export type TransactionWarningKind = 'danger' | 'warning' | 'info';

export function TransactionWarning({ title, message, footer, kind = 'warning', style }: {
  title?: string;
  message: React.ReactNode;
  footer?: React.ReactNode;
  kind?: TransactionWarningKind;
  style?: React.CSSProperties;
}) {
  return <div data-kind={kind} style={style}>{title ? <strong>{title}</strong> : null}<div>{message}</div>{footer}</div>;
}
