import { useSuspenseQuery } from "@tanstack/react-query";
import { createContext, useContext } from "react";
import { apiFetch } from "./api/client";
import { ApiError } from "./api/errors";
import { SESSION_KEY } from "./api/query";

/** Mirrors the backend's PublicUser. */
export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: "USER" | "ADMIN";
  emailVerified: boolean;
  hasPassword: boolean;
  createdAt: string;
}

/**
 * The signed-in account, or null (signed out, session expired, account
 * suspended or deleted). Suspends until known. The API checks the session
 * and the ADMIN role again on every request; this only decides what to show.
 */
export function useSession(): User | null {
  return useSuspenseQuery({
    queryKey: SESSION_KEY,
    queryFn: async ({ signal }) => {
      try {
        return (await apiFetch<{ user: User }>("/auth/me", { signal })).user;
      } catch (err) {
        if (
          err instanceof ApiError &&
          (err.status === 401 || err.status === 403)
        ) {
          return null;
        }
        throw err;
      }
    },
    staleTime: 60_000,
  }).data;
}

const AdminContext = createContext<User | null>(null);
export const AdminProvider = AdminContext.Provider;

/** The signed-in admin. Only inside the shell (pages behind sign-in). */
export function useAdmin(): User {
  const admin = useContext(AdminContext);
  if (!admin)
    throw new Error("useAdmin() is only available inside the admin shell");
  return admin;
}

/**
 * Signs out and reloads the sign-in page. A full page load (not client-side
 * navigation) drops every cached read, so nothing of this session survives.
 */
export async function signOut(): Promise<void> {
  try {
    await apiFetch("/auth/logout", { method: "POST" });
  } finally {
    window.location.assign("/login");
  }
}
