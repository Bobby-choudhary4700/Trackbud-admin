import { randomBytes } from "node:crypto";
import { request, type FullConfig } from "@playwright/test";
import {
  authStatePath,
  e2eUsers,
  type TestUser,
  type TestUserKey,
} from "./users";

function makeUser(name: string, tag: string): TestUser {
  const id = randomBytes(4).toString("hex");
  return {
    name,
    email: `pwa-${tag}-${id}@e2e.test`,
    password: randomBytes(18).toString("base64url"),
  };
}

/**
 * Creates the run's accounts through the admin app's /api proxy and hands
 * them to the tests. Signing up also signs in, so each account's cookies are
 * saved as a storage state: tests start from it instead of signing in again
 * (the API allows 10 sign-ins a minute per IP).
 */
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL ?? "http://localhost:5173";
  const users: Record<TestUserKey, TestUser> = {
    admin: makeUser("Test Admin", "admin"),
    customer: makeUser("Asha Rao", "cust"),
    owner: makeUser("Kabir Sen", "owner"),
    suspendee: makeUser("Rohan Mehta", "susp"),
    selfAdmin: makeUser("Meera Iyer", "self"),
  };

  for (const [key, user] of Object.entries(users) as [
    TestUserKey,
    TestUser,
  ][]) {
    const ctx = await request.newContext({ baseURL });
    const res = await ctx.post("/api/v1/auth/register", { data: user });
    if (!res.ok()) {
      throw new Error(`Could not create ${user.email}: HTTP ${res.status()}`);
    }
    // The API reads the role from the database on every request, so the
    // session from signing up works as an admin one straight away.
    if (key === "admin" || key === "selfAdmin") {
      e2eUsers(`promote ${user.email}`);
    }
    await ctx.storageState({ path: authStatePath(key) });
    await ctx.dispose();
  }

  // Workers inherit the env set here.
  process.env.E2E_USERS = JSON.stringify(users);
}
