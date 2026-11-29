export function cleanBaseUrl(value: string) {
  return value.trim().replace(/\/+$/, '');
}

const REQUEST_TIMEOUT_MS = 20_000;

export async function apiRequest<T>(
  baseUrl: string,
  path: string,
  token?: string,
  init: RequestInit = {},
): Promise<T> {
  const controller = new AbortController();
  const callerSignal = init.signal;
  const abortFromCaller = () => controller.abort();

  if (callerSignal?.aborted) controller.abort();
  else callerSignal?.addEventListener('abort', abortFromCaller, { once: true });

  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body != null && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  try {
    const requestInit = { ...init, headers, signal: controller.signal };
    const response = await fetch(`${cleanBaseUrl(baseUrl)}${path}`, requestInit);
    const body = await response.text();
    let data: unknown = null;
    try { data = body ? JSON.parse(body) : null; } catch { data = body; }

    if (!response.ok) {
      const message = data && typeof data === 'object' && 'message' in data
        ? String((data as { message?: unknown }).message ?? '')
        : '';
      throw new Error(message || `HTTP ${response.status}`);
    }
    return data as T;
  } catch (error) {
    if (controller.signal.aborted) {
      if (callerSignal?.aborted) throw new Error('The request was cancelled.');
      throw new Error('The server took too long to respond. Check your connection and try again.');
    }
    if (error instanceof TypeError) {
      throw new Error('Unable to connect to Wessali. Check your internet connection and try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    callerSignal?.removeEventListener('abort', abortFromCaller);
  }
}
