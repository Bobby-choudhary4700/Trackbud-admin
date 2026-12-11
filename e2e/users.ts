import { execSync } from "node:child_process";
import path from "node:path";

/** The website, for what customers and guests see after an admin action. */
export const SITE = "http://localhost:3000";

/** A throwaway account for one test run. */
export interface TestUser {
  name: string;
  email: string;
  password: string;
}

/**
 * `admin` has the ADMIN role; `customer` is a plain account (it must not get
 * in); `owner` owns the invitation the links tests take offline;
 * `suspendee` is the customer the account tests suspend and reactivate;
 * `selfAdmin` is a second admin whose own password and email the My account
 * tests change (so the other tests' sign-ins keep working).
 */
export type TestUserKey =
  "admin" | "customer" | "owner" | "suspendee" | "selfAdmin";

export const BACKEND_DIR = path.resolve(
  import.meta.dirname,
  "../../Wedding-card-backend",
);

/** Runs the backend's `pnpm e2e-users …` (only touches `@e2e.test` accounts). */
export function e2eUsers(args: string): void {
  execSync(`pnpm e2e-users ${args}`, { cwd: BACKEND_DIR, stdio: "inherit" });
}

/** Like e2eUsers, but returns the last line the command printed. */
export function e2eUsersOutput(args: string): string {
  const out = execSync(`pnpm e2e-users ${args}`, {
    cwd: BACKEND_DIR,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  return out.trim().split(/\r?\n/).at(-1) ?? "";
}

/** Where global-setup saves an account's signed-in cookies (git-ignored). */
export function authStatePath(key: TestUserKey): string {
  return path.join(import.meta.dirname, ".auth", `${key}.json`);
}

/** The accounts global-setup created, passed to the tests through the env. */
export function testUsers(): Record<TestUserKey, TestUser> {
  const raw = process.env.E2E_USERS;
  if (!raw) throw new Error("E2E_USERS is missing: run through pnpm test:e2e");
  return JSON.parse(raw) as Record<TestUserKey, TestUser>;
}
