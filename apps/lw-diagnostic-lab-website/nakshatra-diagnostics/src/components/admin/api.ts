/** Sends one admin request. An expired login goes back to the login page. */
export async function send<T = { ok: true }>(path: string, body?: unknown): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  try {
    const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}), signal: AbortSignal.timeout(15_000) });
    const data = await r.json();
    if (r.ok) return { ok: true, data: data as T };
    if (data.login) window.location.assign("/admin/login");
    return { ok: false, message: data.message ?? "That did not work. Try again." };
  } catch {
    return { ok: false, message: "No answer from the server. Check your internet connection and try again." };
  }
}
