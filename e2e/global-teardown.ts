import { e2eUsers } from "./users";

/** Deletes every `@e2e.test` account (and its orders and invitations). */
export default function globalTeardown() {
  e2eUsers("cleanup");
}
