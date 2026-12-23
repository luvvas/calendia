import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportError } from "@/lib/monitoring";

interface ErrorBoundaryProps {
    fallback: () => ReactNode;
    children: ReactNode;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        reportError(error, { contexts: { react: { componentStack: info.componentStack } } });
    }

    render() {
        return this.state.failed ? this.props.fallback() : this.props.children;
    }
}
