import { useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router";

/**
 * Navigation for components after an action: `push(href)` goes to another
 * page, `refresh()` re-fetches every loaded API read, so the page shows the
 * result of a change (the role `router.refresh()` had in the Next.js admin).
 * The old data stays on screen until the new data arrives.
 */
export function useRouter() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useMemo(
    () => ({
      push: (href: string) => void navigate(href),
      refresh: () => void queryClient.invalidateQueries({ queryKey: ["api"] }),
    }),
    [navigate, queryClient],
  );
}

/**
 * Returns `input` when it's a same-site relative path such as `/users/x`, and
 * "/" otherwise, so `/login?next=https://evil.example` can't redirect away.
 * Same rule as the website's and the API's `safeNextPath`.
 */
export function safeNextPath(input: unknown): string {
  if (typeof input !== "string" || input.length === 0 || input.length > 512) {
    return "/";
  }
  if (!input.startsWith("/") || input.startsWith("//")) return "/";
  // Backslashes and control characters can be normalised by browsers into "//".
  // eslint-disable-next-line no-control-regex -- matching them is the point
  if (/[\\\u0000-\u001f\u007f]/.test(input)) return "/";
  return input;
}

/** `/login?next=…` for a page the admin tried to open. */
export function loginUrl(next: string): string {
  return next === "/"
    ? "/login"
    : `/login?${new URLSearchParams({ next: safeNextPath(next) })}`;
}

/** The URL's query parameters as a plain object (the first value of each). */
export function useQueryParams(): Record<string, string | undefined> {
  const [params] = useSearchParams();
  return Object.fromEntries(params);
}
