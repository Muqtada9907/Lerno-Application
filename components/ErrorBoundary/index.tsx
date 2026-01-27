import { getThemeColors } from "@/theme";
import React, { Component, ErrorInfo, ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  children: ReactNode;
  /** Optional fallback when an error is caught. Never touches auth or navigation. */
  fallback?: ReactNode;
  /** Optional. When provided, shows "Go back" to leave the broken screen (e.g. router.back). */
  onGoBack?: () => void;
};

type State = {
  hasError: boolean;
  error: Error | null;
};

/**
 * Global Error Boundary. Catches JS errors in the tree (e.g. video player,
 * WebView) and shows a fallback UI. It does NOT:
 * - Clear auth state (setUser, signOut, etc.)
 * - Navigate or reset the router
 * - Touch Supabase or Zustand
 * This prevents crash-like errors from causing spurious logout.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ErrorBoundary] Caught error:", error?.message, errorInfo?.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) return this.props.fallback;

      const colors = getThemeColors();
      return (
        <View style={[styles.container, { backgroundColor: colors.background.primary }]}>
          <Text style={[styles.title, { color: colors.text.primary }]}>
            Something went wrong
          </Text>
          <Text style={[styles.message, { color: colors.text.secondary }]}>
            You can try again or go back. Your account is still logged in.
          </Text>
          <View style={styles.actions}>
            <Pressable
              onPress={this.handleRetry}
              style={({ pressed }) => [
                styles.retry,
                { backgroundColor: colors.primary[500], opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
            {this.props.onGoBack && (
              <Pressable
                onPress={this.props.onGoBack}
                style={({ pressed }) => [
                  styles.back,
                  { borderColor: colors.border.primary, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Text style={[styles.backText, { color: colors.text.primary }]}>
                  Go back
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  retry: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  back: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  backText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
