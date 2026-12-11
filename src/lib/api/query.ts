import {
  QueryCache,
  QueryClient,
  queryOptions,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { apiFetch } from "./client";
import { ApiError } from "./errors";

export const SESSION_KEY = ["session"] as const;

export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError(error) {
        // The session ended (expired, signed out elsewhere, or the account
        // was suspended): re-check it, and the shell sends the admin to sign in.
        if (error instanceof ApiError && error.status === 401) {
          void client.invalidateQueries({ queryKey: SESSION_KEY });
        }
      },
    }),
    defaultOptions: {
      queries: {
        // Admin data changes under you (other admins, customers): refetch
        // when coming back to the tab, and treat data as fresh for 10 s.
        staleTime: 10_000,
        refetchOnWindowFocus: true,
        // A 4xx won't fix itself; retry only network and server errors.
        retry: (count, error) =>
          count < 2 && !(error instanceof ApiError && error.status < 500),
      },
    },
  });
  return client;
}

/*
 * Every API read is keyed ["api", path, …], so useRouter().refresh() can
 * re-fetch them all after a change.
 */

/** A read of `/v1<path>`. Errors go to the nearest error boundary. */
export function apiQuery<T>(path: string) {
  return queryOptions({
    queryKey: ["api", path],
    queryFn: ({ signal }) => apiFetch<T>(path, { signal }),
  });
}

/** Like apiQuery, but a 404 gives null (the page shows "not found"). */
export function apiQueryOrNull<T>(path: string) {
  return queryOptions({
    queryKey: ["api", path, "or-null"],
    queryFn: async ({ signal }): Promise<T | null> => {
      try {
        return await apiFetch<T>(path, { signal });
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
  });
}

/** Reads `/v1<path>`, suspending until it arrives (render inside <Suspense>). */
export function useApi<T>(path: string): T {
  return useSuspenseQuery(apiQuery<T>(path)).data;
}

/** Like useApi, but a 404 gives null. */
export function useApiOrNull<T>(path: string): T | null {
  return useSuspenseQuery(apiQueryOrNull<T>(path)).data;
}
