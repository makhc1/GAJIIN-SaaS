/**
 * Helper fetch untuk komponen client (same-origin API routes).
 */
export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...init,
    headers,
    cache: "no-store",
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const body = payload as { error?: string; details?: unknown } | null;
    let message = body?.error ?? `Permintaan gagal (HTTP ${response.status}).`;
    if (Array.isArray(body?.details) && body.details.length > 0) {
      message += ` ${body.details.filter((d) => typeof d === "string").join(" ")}`;
    }
    throw new Error(message);
  }

  return payload as T;
}
