import { INVITE_HOST, SITE_URL } from "@/lib/config";

/** https://<slug>.<invite host>/, the same link the website and the API build. */
export function inviteUrl(slug: string): string {
  return `${SITE_URL.protocol}//${slug}.${INVITE_HOST}/`;
}

/** A page of the public website, e.g. siteUrl("/templates/royal-marigold"). */
export function siteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}
