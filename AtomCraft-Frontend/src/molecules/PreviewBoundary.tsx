import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { Alert } from "@atomscraft/react";

interface PreviewBoundaryProps {
  children: ReactNode;
  /** When this value changes, the boundary tries to render again. */
  resetKey?: unknown;
  onError?: (error: Error) => void;
}

interface PreviewBoundaryState {
  error: Error | null;
  resetKey: unknown;
}

/**
 * A preview must never take the page down. A component that throws (for example
 * one that needs a parent the user has not added yet) shows a message instead.
 */
export class PreviewBoundary extends Component<PreviewBoundaryProps, PreviewBoundaryState> {
  override state: PreviewBoundaryState = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<PreviewBoundaryState> {
    return { error };
  }

  static getDerivedStateFromProps(
    props: PreviewBoundaryProps,
    state: PreviewBoundaryState,
  ): Partial<PreviewBoundaryState> | null {
    return props.resetKey !== state.resetKey ? { error: null, resetKey: props.resetKey } : null;
  }

  override componentDidCatch(error: Error, _info: ErrorInfo): void {
    this.props.onError?.(error);
  }

  override render(): ReactNode {
    if (this.state.error) {
      return (
        <Alert tone="warning" title="This preview could not be rendered" role="alert">
          {this.state.error.message || "The component threw while rendering."}
        </Alert>
      );
    }
    return this.props.children;
  }
}
