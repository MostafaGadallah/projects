import http from 'http';

/**
 * Bind an HTTP server, moving to the next port when the chosen one is taken.
 * Two projects can then run side by side on a clean machine, and a leftover
 * process from an earlier run does not stop the next start.
 */
type Listenable = {
  listen: (port: number, callback: () => void) => unknown;
  once: (event: 'error', listener: (error: NodeJS.ErrnoException) => void) => unknown;
  removeListener: (event: 'error', listener: (error: NodeJS.ErrnoException) => void) => unknown;
};

function bind(
  server: Listenable,
  startPort: number,
  onListening: (port: number) => void,
  maxAttempts: number
): void {
  let attempt = 0;

  const attemptListen = (port: number): void => {
    const onError = (error: NodeJS.ErrnoException): void => {
      if (error && error.code === 'EADDRINUSE' && attempt < maxAttempts) {
        attempt += 1;
        attemptListen(port + 1);
        return;
      }
      console.error(`[listen] could not bind port ${port}: ${error && error.message}`);
      process.exit(1);
    };

    server.once('error', onError);
    server.listen(port, () => {
      server.removeListener('error', onError);
      onListening(port);
    });
  };

  attemptListen(startPort);
}

/** For an Express app: creates the HTTP server, binds it, and returns it. */
export function listenWithFallback(
  app: http.RequestListener,
  startPort: number | string,
  onListening: (port: number) => void,
  maxAttempts = 10
): http.Server {
  const server = http.createServer(app);
  bind(server as unknown as Listenable, Number(startPort), onListening, maxAttempts);
  return server;
}

/** For a server that already exists, such as one with Socket.IO attached. */
export function listenServerWithFallback(
  server: http.Server,
  startPort: number | string,
  onListening: (port: number) => void,
  maxAttempts = 10
): http.Server {
  bind(server as unknown as Listenable, Number(startPort), onListening, maxAttempts);
  return server;
}
