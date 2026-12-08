import { Component, type ReactNode } from "react";
import { viewerStore } from "../store.js";

interface State {
  error?: Error | undefined;
}

/** Catches render failures so the page never goes blank. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = {};

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="state">
        <div className="state-box state-error" role="alert" data-error-kind="render">
          <h1>Something went wrong while drawing this plan</h1>
          <p className="state-message">{this.state.error.message}</p>
          <p>
            Go back to the start page and try again. If it happens again with this file, please open
            an issue.
          </p>
          <div className="landing-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                viewerStore.getState().reset();
                this.setState({ error: undefined });
              }}
            >
              Back to the start page
            </button>
          </div>
        </div>
      </main>
    );
  }
}
