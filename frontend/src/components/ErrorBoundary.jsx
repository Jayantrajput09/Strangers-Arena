import { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
    this.handleReset = this.handleReset.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    if (import.meta?.env?.DEV) {
      // eslint-disable-next-line no-console
      console.error("[StrangerArena] Render error:", error, info);
    }
  }

  handleReset() {
    this.setState({ hasError: false, error: null });
    if (typeof window !== "undefined") window.location.reload();
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="error-boundary" role="alert">
        <div className="error-card">
          <span className="error-icon" aria-hidden="true">⚠️</span>
          <h1>Something broke in the arena.</h1>
          <p>
            An unexpected error interrupted the match. Reload the page to get
            back in.
          </p>
          <button className="btn btn-primary" onClick={this.handleReset}>
            Reload Arena
          </button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;