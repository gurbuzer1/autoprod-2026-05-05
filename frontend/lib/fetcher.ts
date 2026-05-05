const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

/**
 * SWR fetcher that prepends the backend URL and attaches the Bearer token.
 * Usage: useSWR('/api/repos', fetcher(accessToken))
 */
export function fetcher(accessToken?: string) {
  return async (path: string) => {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });
    if (!res.ok) {
      const error = new Error(`Request failed: ${res.status} ${res.statusText}`);
      throw error;
    }
    return res.json();
  };
}

/**
 * Direct mutation helper — fetch with bearer token then returns parsed JSON.
 */
export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit,
  accessToken?: string
): Promise<T> {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(options.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(text || `${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}
