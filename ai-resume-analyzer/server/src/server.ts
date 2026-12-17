import { createApp } from './app';
import { env } from './config/env';
import { listenWithFallback } from './utils/listen';

const app = createApp();

listenWithFallback(app, env.PORT, (port) => {
  console.log(`Server listening on port ${port} in ${env.NODE_ENV} mode`);
});
