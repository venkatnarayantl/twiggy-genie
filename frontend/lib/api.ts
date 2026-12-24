export const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

export async function api<T = any>(path: string, token?: string | null, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BACKEND}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const issue = body.error?.details?.[0];
    const message = issue ? `${issue.path?.join(".")}: ${issue.message}` : body.error?.message;
    throw Object.assign(new Error(message || `Request failed (${res.status})`), { status: res.status });
  }
  return body as T;
}
