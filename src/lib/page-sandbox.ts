/**
 * The iframe sandbox for design pages. Scripts run, links may open new tabs,
 * but there's no `allow-same-origin`: the page gets an opaque origin, so it
 * can't read this site's cookies or storage or call its API. The API's own
 * policy (CSP `sandbox`) matches this when pages are loaded by URL.
 */
export const PAGE_SANDBOX =
  "allow-scripts allow-popups allow-popups-to-escape-sandbox";
