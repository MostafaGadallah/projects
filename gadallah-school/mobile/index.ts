import { I18nManager } from 'react-native';
import { registerRootComponent } from 'expo';

import App from './App';

// Arabic-first: the whole app reads right to left, so no screen is built the
// other way round and then mirrored. The switch applies on the next launch,
// which on a fresh install is the first one.
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

registerRootComponent(App);
