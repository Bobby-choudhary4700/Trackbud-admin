/**
 * Build-time settings (Vite inlines `import.meta.env.VITE_*`). They're
 * public: never put a secret in a VITE_ variable. The API's address is not
 * here; the browser always calls `/api/*` on this app's own origin, which the
 * Cloudflare Worker (worker/index.ts) or, locally, the Vite dev server
 * proxies to the API.
 */

function siteUrl(): URL {
  const raw = import.meta.env.VITE_SITE_URL || "http://localhost:3000";
  try {
    return new URL(raw);
  } catch {
    throw new Error(`VITE_SITE_URL is not a valid URL: ${raw}`);
  }
}

/** The public website (catalog links, invitation links). */
export const SITE_URL = siteUrl();

/** Shown in the header and the tab title. */
export const SITE_NAME = import.meta.env.VITE_SITE_NAME || "Wedding Card";

/**
 * Invitations live at https://<slug>.<invite host>/. Same rule as the site
 * and the API: VITE_INVITE_HOST, or the site's host without "www.".
 */
export const INVITE_HOST = (
  import.meta.env.VITE_INVITE_HOST || SITE_URL.host.replace(/^www\./, "")
).toLowerCase();

/**
 * The Refund Policy's window in days (the website's `legalConfig.
 * refundWindowDays`). Only used to help an admin decide on a refund; keep it
 * in step with the policy.
 */
export const REFUND_WINDOW_DAYS = 7;
