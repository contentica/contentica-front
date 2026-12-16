import { useEffect, useState } from 'react';
import { api, errorMessage } from './api';

type Result<T> = { data: T } | { error: string };

export function useApiData<T>(path: string, token?: string) {
  const [attempt, setAttempt] = useState(0);
  const key = `${path}\n${attempt}`;
  const [response, setResponse] = useState<{ key: string; token?: string; result: Result<T> }>();

  useEffect(() => {
    const request = new AbortController();
    api<T>(path, { token, signal: request.signal }).then(
      (data) => { if (!request.signal.aborted) setResponse({ key, token, result: { data } }); },
      (error: unknown) => {
        if (!request.signal.aborted) setResponse({ key, token, result: { error: errorMessage(error) } });
      },
    );
    return () => request.abort();
  }, [key, path, token]);

  const result = response?.key === key && response.token === token ? response.result : undefined;
  return {
    data: result && 'data' in result ? result.data : undefined,
    error: result && 'error' in result ? result.error : undefined,
    loading: result === undefined,
    reload: () => setAttempt((previous) => previous + 1),
  };
}
