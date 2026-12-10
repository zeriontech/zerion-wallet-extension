import React from 'react';
import { getError } from 'src/shared/errors/getError';

export class ErrorBoundary extends React.Component<React.PropsWithChildren<{ forceIsErrorForTesting?: boolean; renderError: (error?: (Error & { code?: number }) | null) => React.ReactNode }>, { hasError: boolean; error: (Error & { code?: number }) | null }> {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error: unknown) { return { hasError: true, error: getError(error) }; }
  render() { return this.state.hasError || this.props.forceIsErrorForTesting ? this.props.renderError(this.state.error) : this.props.children; }
}
