import { expect, test } from "@playwright/test";
import { SITE, authStatePath, e2eUsersOutput, testUsers } from "./users";

// One link goes offline, then comes back: the steps depend on each other.
test.describe.configure({ mode: "serial" });

const NOTE = "It shows a guest who asked to be removed (test)";

/** The invitation's own address, as guests open it (Chrome resolves *.localhost). */
const guestUrl = (slug: string) => `http://${slug}.localhost:3000/`;

let slug = "";

test.beforeAll(() => {
  // A paid order with a published invitation (no Razorpay in tests).
  const [, created] = e2eUsersOutput(
    `published-invitation ${testUsers().owner.email}`,
  ).split(" ");
  slug = created;
});

test("admin takes a link offline; guests and the owner see it", async ({
  browser,
}) => {
  const adminCtx = await browser.newContext({
    storageState: authStatePath("admin"),
  });
  const page = await adminCtx.newPage();

  const guest = await (await browser.newContext()).newPage();
  const before = await guest.goto(guestUrl(slug));
  expect(before?.status()).toBe(200);

  await page.goto(`/invitations?q=${slug}`);
  const row = page.getByRole("row").filter({ hasText: slug });
  await expect(row.getByText("Live", { exact: true })).toBeVisible();
  await row.getByRole("button", { name: "Take offline" }).click();

  const dialog = page.getByRole("dialog");
  const confirm = dialog.getByRole("button", { name: "Take offline" });
  await expect(confirm).toBeDisabled(); // a note is required
  await dialog.getByLabel("Note for the owner (they see this)").fill(NOTE);
  await confirm.click();
  await expect(dialog).toBeHidden();
  await expect(row.getByText("Offline", { exact: true })).toBeVisible();

  // Guests get the "not available" page with a 410.
  const after = await guest.goto(guestUrl(slug));
  expect(after?.status()).toBe(410);
  await expect(
    guest.getByRole("heading", { name: "This invitation isn't available" }),
  ).toBeVisible();

  // The owner sees why on their dashboard (on the website).
  const ownerCtx = await browser.newContext({
    storageState: authStatePath("owner"),
  });
  const owner = await ownerCtx.newPage();
  await owner.goto(`${SITE}/dashboard`);
  await expect(owner.getByText("Offline", { exact: true })).toBeVisible();
  await owner.getByRole("link", { name: "E2E test invitation" }).click();
  await expect(owner.getByText("Taken offline by the site team")).toBeVisible();
  await expect(owner.getByText(NOTE)).toBeVisible();

  // The admin's link page shows the note and the log entry.
  await page.getByRole("link", { name: slug, exact: true }).click();
  await page.waitForURL(/\/invitations\/[a-z0-9]+$/);
  await expect(
    page.getByText(`Note to the owner: ${NOTE}`).first(),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Admin activity" })
      .getByText(`Took the link ${slug} offline`),
  ).toBeVisible();

  await adminCtx.close();
  await ownerCtx.close();
});

test("putting it back online restores the page", async ({ browser }) => {
  const adminCtx = await browser.newContext({
    storageState: authStatePath("admin"),
  });
  const page = await adminCtx.newPage();
  await page.goto(`/invitations?q=${slug}`);
  const row = page.getByRole("row").filter({ hasText: slug });
  await row.getByRole("button", { name: "Put back online" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Put back online" })
    .click();
  await expect(row.getByText("Live", { exact: true })).toBeVisible();

  const guest = await (await browser.newContext()).newPage();
  const res = await guest.goto(guestUrl(slug));
  expect(res?.status()).toBe(200);
  await adminCtx.close();
});
