import { Alert, Platform } from 'react-native';

// One confirm helper that also works in the web preview, where Alert is a
// no-op. Native keeps the platform dialog.
export function confirmAction(title: string, message: string, confirmLabel = 'Delete'): Promise<boolean> {
  if (Platform.OS === 'web') {
    const answer = globalThis.confirm ? globalThis.confirm(`${title}\n\n${message}`) : true;
    return Promise.resolve(Boolean(answer));
  }

  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) }
    ]);
  });
}

export function notify(title: string, message: string) {
  if (Platform.OS === 'web') {
    globalThis.alert?.(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}
