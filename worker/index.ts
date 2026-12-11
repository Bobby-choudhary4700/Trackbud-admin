/**
 * The Cloudflare Worker in front of the admin app.
 *
 * Static files (the Vite build in dist/) are served by Workers Static Assets
 * without running this code, and unknown paths get index.html (SPA routing,
 * see wrangler.jsonc). This code runs only for /api/*: it forwards the
 * request to the NestJS API (env.API_URL) without the /api prefix.
 *
 * Why a proxy and not CORS: the API's auth cookies are httpOnly, host-only
 * and SameSite=Lax. Served from this app's own origin, they stay first-party,
 * exactly like the website's Next.js /api rewrite.
 */

/** Hop-by-hop and client-controlled headers that must not reach the API. */
const DROP_REQUEST_HEADERS = [
  "host",
  "x-forwarded-for",
  "x-forwarded-host",
  "x-forwarded-proto",
  "x-real-ip",
  "forwarded",
  "cf-connecting-ip",
  "cf-ray",
  "cf-visitor",
  "cf-ipcountry",
];

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/api" && !url.pathname.startsWith("/api/")) {
      // Not reached in production (assets are served first); kept for safety.
      return env.ASSETS.fetch(request);
    }

    if (!env.API_URL) {
      return Response.json(
        {
          error: {
            code: "API_NOT_CONFIGURED",
            message: "The admin app isn't connected to the API (API_URL).",
          },
        },
        { status: 503 },
      );
    }

    const target = new URL(env.API_URL);
    target.pathname =
      target.pathname.replace(/\/+$/, "") + url.pathname.slice("/api".length);
    target.search = url.search;

    const headers = new Headers(request.headers);
    for (const name of DROP_REQUEST_HEADERS) headers.delete(name);
    // The visitor's IP, set by Cloudflare (clients can't forge it), so the
    // API rate-limits and records the real client. The API's TRUST_PROXY
    // must count this Worker as one proxy hop.
    const clientIp = request.headers.get("cf-connecting-ip");
    if (clientIp) headers.set("x-forwarded-for", clientIp);
    headers.set("x-forwarded-proto", url.protocol.replace(":", ""));
    headers.set("x-forwarded-host", url.host);

    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body:
        request.method === "GET" || request.method === "HEAD"
          ? undefined
          : request.body,
      // Pass the API's redirects (Google sign-in) to the browser as they are.
      redirect: "manual",
    });

    // Re-wrap so headers are mutable; never let a proxy cache API answers.
    const response = new Response(upstream.body, upstream);
    if (!response.headers.has("cache-control")) {
      response.headers.set("cache-control", "no-store");
    }
    return response;
  },
} satisfies ExportedHandler<Env>;
