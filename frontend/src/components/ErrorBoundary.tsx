import { Component, type ReactNode } from "react";
import { Button } from "./Button.tsx";

interface ErrorBoundaryProps {
  readonly children: ReactNode;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(): void {
    // Sengaja tidak mencatat error mentah atau material kunci ke console (FR-08.03).
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-8 max-w-xl rounded-lg border border-red-700 bg-red-50 p-6 text-red-900"
        >
          <h2 className="text-xl font-semibold">
            Terjadi kesalahan tak terduga.
          </h2>
          <p className="mt-2 text-sm leading-relaxed">
            Tampilan mengalami gangguan. Anda dapat memuat ulang tampilan untuk
            melanjutkan penggunaan aplikasi.
          </p>
          <div className="mt-4">
            <Button variant="primary" onClick={this.handleReset}>
              Muat ulang tampilan
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
