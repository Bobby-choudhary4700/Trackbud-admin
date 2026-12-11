import { toApiError } from "./errors";

/**
 * Browser-side API client. Calls go to `/api/v1/*` on this app's own origin
 * (proxied to the NestJS API by the Cloudflare Worker, or by Vite locally), and the httpOnly auth cookies ride along automatically.
 *
 * If the access token has expired mid-session (a page left open longer than
 * 15 minutes), the client refreshes once and retries. Concurrent requests
 * share a single refresh.
 */

type JsonBody = Record<string, unknown> | unknown[];

export interface ApiRequestInit extends Omit<RequestInit, "body"> {
  body?: JsonBody;
}

let refreshInFlight: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  refreshInFlight ??= fetch("/api/v1/auth/refresh", {
    method: "POST",
    credentials: "same-origin",
  })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

async function send(path: string, init: ApiRequestInit): Promise<Response> {
  const { body, headers, ...rest } = init;
  return fetch(`/api/v1${path}`, {
    ...rest,
    credentials: "same-origin",
    headers: {
      accept: "application/json",
      ...(body !== undefined && { "content-type": "application/json" }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** GETs a file (a CSV export, …) with the same refresh-and-retry as apiFetch. */
export async function apiDownload(
  path: string,
): Promise<{ blob: Blob; filename: string | null }> {
  const init: ApiRequestInit = { headers: { accept: "*/*" } };
  let res = await send(path, init);
  if (res.status === 401 && (await refreshSession())) {
    res = await send(path, init);
  }
  if (!res.ok) throw await toApiError(res);
  const disposition = res.headers.get("content-disposition") ?? "";
  const filename = /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? null;
  return { blob: await res.blob(), filename };
}

/** Sends a JSON request. Returns the parsed body (undefined for 204) or throws ApiError. */
export async function apiFetch<T = unknown>(
  path: string,
  init: ApiRequestInit = {},
): Promise<T> {
  let res = await send(path, init);

  // Sign-in routes answer 401 for wrong passwords; don't refresh for those.
  // /auth/me is the session check itself, so an expired access token there
  // is refreshed like any other read (this app has no server to do it first).
  const noRefresh = path.startsWith("/auth/") && path !== "/auth/me";
  if (res.status === 401 && !noRefresh) {
    if (await refreshSession()) res = await send(path, init);
  }

  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
