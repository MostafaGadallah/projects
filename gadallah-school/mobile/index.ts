import { I18nManager, Platform } from 'react-native';
import { registerRootComponent } from 'expo';

import App from './App';

// Arabic-first: the whole app reads right to left, so no screen is built the
// other way round and then mirrored. On a phone the switch applies on the next
// launch, which on a fresh install is the first one. The browser build has no
// I18nManager to flip, so it gets the same direction on the document instead.
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.dir = 'rtl';
  document.documentElement.lang = 'ar';
}

registerRootComponent(App);
