import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    const { fallback } = this.props;
    if (fallback) return fallback;

    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
        <div className="max-w-md w-full card p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4 text-3xl">
            ⚠️
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Something went wrong</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
            {this.state.error?.message || 'An unexpected error occurred. Please refresh the page.'}
          </p>
          <button
            onClick={() => { this.setState({ hasError: false, error: null }); window.location.href = '/'; }}
            className="btn-airport px-6 py-2.5 rounded-lg text-sm"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }
}

/** Lightweight section-level boundary (doesn't full-screen) */
export function SectionErrorBoundary({ children }) {
  return (
    <ErrorBoundary
      fallback={
        <div className="card p-8 text-center my-4">
          <p className="text-gray-500 dark:text-gray-400 text-sm">Failed to load this section.</p>
          <button onClick={() => window.location.reload()} className="mt-3 text-sm text-primary-600 hover:underline">
            Reload page
          </button>
        </div>
      }
    >
      {children}
    </ErrorBoundary>
  );
}
