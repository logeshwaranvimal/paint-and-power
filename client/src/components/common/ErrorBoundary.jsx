import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-danger">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h2 className="mb-2 text-2xl font-bold text-navy">Something went wrong</h2>
          <p className="mb-6 max-w-md text-sm text-muted">
            We encountered an unexpected display issue. Please reload the page or try again.
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.href = '/';
            }}
            className="btn-primary"
          >
            <RefreshCw className="h-4 w-4" /> Return Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
