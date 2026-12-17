import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, errorMessage } from './api';

/**
 * Small data-loading hook: one request, a loading flag, an error the screen can
 * show with a retry, and a reload() for after a mutation.
 *
 * `deps` decides when to load again; the loader itself is not a dependency, so
 * callers can pass an inline function without causing a loop.
 */
export interface Resource<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  reload: () => void;
  /** Lets a screen replace the data after a mutation without a round trip. */
  setData: (value: T) => void;
}

export function useResource<T>(
  loader: () => Promise<T>,
  deps: readonly unknown[],
  options: { enabled?: boolean } = {}
): Resource<T> {
  const enabled = options.enabled ?? true;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [nonce, setNonce] = useState(0);

  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    loaderRef
      .current()
      .then((result) => {
        if (active) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((cause: unknown) => {
        if (!active) return;
        // A 401 is already being handled by the session logic.
        if (cause instanceof ApiError && cause.status === 401) {
          setLoading(false);
          return;
        }
        setError(errorMessage(cause));
        setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, nonce, ...deps]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  return { data, error, loading, reload, setData };
}
