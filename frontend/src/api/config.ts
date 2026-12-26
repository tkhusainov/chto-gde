import i18n from '../i18n';
import { translateServerError } from '../i18n/serverError';

export const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

type RequestOptions = {
  method?: string;
  token?: string;
  body?: unknown;
};

function send(path: string, { method, token, body }: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token !== undefined) {
    headers.Authorization = `Bearer ${token}`;
  }
  return fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

// The backend sends error codes (see i18n/serverError.ts); errors of the framework itself (expired token, body too large) have none
async function errorMessage(res: Response, options: RequestOptions, fallbackError: string): Promise<string> {
  if (res.status === 401 && options.token) {
    return i18n.t('errors.sessionExpired');
  }
  if (res.status === 413) {
    return i18n.t('errors.payloadTooLarge');
  }
  const data = await res.json().catch(() => ({}));
  return translateServerError(data) ?? fallbackError;
}

export async function request<T>(path: string, options: RequestOptions, fallbackError: string): Promise<T> {
  const res = await send(path, options);
  if (!res.ok) {
    throw new Error(await errorMessage(res, options, fallbackError));
  }
  return res.json();
}

// For endpoints that return an empty body on success
export async function requestNoContent(path: string, options: RequestOptions, fallbackError: string): Promise<void> {
  const res = await send(path, options);
  if (!res.ok) {
    throw new Error(await errorMessage(res, options, fallbackError));
  }
}

export async function checkHealth(
  onAttempt?: (attempt: number) => void,
  maxAttempts = 10,
  intervalMs = 5000,
): Promise<boolean> {
  for (let i = 1; i <= maxAttempts; i++) {
    onAttempt?.(i);
    try {
      const res = await fetch(`${BASE_URL}/health`);
      if (res.ok) {
        return true;
      }
    } catch {
      // server still waking up
    }
    if (i < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }
  }
  return false;
}
