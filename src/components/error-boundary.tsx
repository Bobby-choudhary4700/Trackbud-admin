import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { ApiError, userMessage } from "@/lib/api/errors";

interface Props {
  children: ReactNode;
  /** Called by "Try again", before the boundary re-renders its children. */
  onReset?: () => void;
}

interface State {
  error: unknown;
}

class Boundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (error === null) return this.props.children;
    return (
      <div className="flex flex-col items-start gap-4">
        <FormAlert tone="error">{errorText(error)}</FormAlert>
        <Button
          variant="outline"
          onClick={() => {
            this.props.onReset?.();
            this.setState({ error: null });
          }}
        >
          Try again
        </Button>
      </div>
    );
  }
}

function errorText(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "This account can't open the admin pages any more. Its admin rights may have been removed.";
    }
    return userMessage(error);
  }
  if (error instanceof TypeError) return userMessage(error);
  return "Something went wrong while showing this page.";
}

/**
 * Shows a failed page's error with "Try again" (which re-fetches the reads
 * that failed) instead of a blank screen. Give it a `key` that changes with
 * the page, so moving to another page clears the error.
 */
export function PageErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => <Boundary onReset={reset}>{children}</Boundary>}
    </QueryErrorResetBoundary>
  );
}
