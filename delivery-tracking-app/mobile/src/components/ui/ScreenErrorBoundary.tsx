import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface Props {
  children: React.ReactNode;
  title?: string;
}

interface State {
  failed: boolean;
}

/**
 * A screen that throws must say so and offer a way out, instead of rendering a
 * blank page with a console trace.
 */
export class ScreenErrorBoundary extends React.Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Screen crashed:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <View style={styles.container}>
        <Text style={styles.title}>{this.props.title || 'Could not load this screen'}</Text>
        <Text style={styles.message}>Something went wrong while loading this screen.</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => this.setState({ failed: false })}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

export function withScreenErrorBoundary<P extends object>(Screen: React.ComponentType<P>, title?: string) {
  const Wrapped = (props: P) => (
    <ScreenErrorBoundary title={title}>
      <Screen {...props} />
    </ScreenErrorBoundary>
  );
  Wrapped.displayName = `withScreenErrorBoundary(${Screen.displayName || Screen.name || 'Screen'})`;
  return Wrapped;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
