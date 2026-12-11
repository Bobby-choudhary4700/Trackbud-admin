import { expect, test, type Page } from "@playwright/test";
import { SITE, authStatePath, testUsers } from "./users";

// One customer is suspended, then reactivated: the steps depend on each other.
test.describe.configure({ mode: "serial" });

const REASON = "Payments disputed with the bank (test)";

async function openCustomer(page: Page, email: string, name: string) {
  await page.goto(`/users?q=${encodeURIComponent(email)}`);
  await page.getByRole("link", { name }).click();
  await page.waitForURL(/\/users\/[a-z0-9]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
}

/** Signs in on the website (customers never use the admin app). */
async function trySignIn(page: Page, email: string, password: string) {
  await page.goto(`${SITE}/login?next=/dashboard`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test.describe("admin: managing a customer", () => {
  test("suspending signs them out, blocks sign-in and is logged", async ({
    browser,
  }) => {
    const { admin, suspendee } = testUsers();
    const adminCtx = await browser.newContext({
      storageState: authStatePath("admin"),
    });
    const customerCtx = await browser.newContext({
      storageState: authStatePath("suspendee"),
    });
    const page = await adminCtx.newPage();
    const customer = await customerCtx.newPage();

    // Signed in on the website before the suspension.
    await customer.goto(`${SITE}/dashboard`);
    await expect(customer.getByRole("heading", { level: 1 })).toHaveText(
      suspendee.name,
    );

    await openCustomer(page, suspendee.email, suspendee.name);
    await page.getByRole("button", { name: "Suspend account" }).click();
    const dialog = page.getByRole("dialog");
    const confirm = dialog.getByRole("button", { name: "Suspend account" });
    await expect(confirm).toBeDisabled(); // a reason is required
    await dialog.getByLabel("Reason (they see this)").fill(REASON);
    await confirm.click();

    await expect(
      page.getByText("Account suspended. We've emailed them the reason."),
    ).toBeVisible();
    await expect(page.getByText(`Reason given: ${REASON}`)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Reactivate account" }),
    ).toBeVisible();
    // The customer's own page lists the action.
    await expect(
      page
        .getByRole("region", { name: "Admin activity" })
        .getByText(`Suspended ${suspendee.name}`),
    ).toBeVisible();

    // Their existing session stops working: the dashboard sends them to sign in.
    await customer.goto(`${SITE}/dashboard`);
    await customer.waitForURL((url) => url.pathname === "/login");

    // Signing in again is refused, with an explanation.
    await trySignIn(customer, suspendee.email, suspendee.password);
    await expect(
      customer.getByText(/This account has been suspended/),
    ).toBeVisible();
    await expect(customer).toHaveURL(/\/login/);

    // The Suspended filter finds them, with a count.
    await page.goto(
      `/users?status=suspended&q=${encodeURIComponent(suspendee.email)}`,
    );
    const filters = page.getByRole("navigation", { name: "Filter customers" });
    await expect(
      filters.getByRole("link", { name: "Suspended 1" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("link", { name: suspendee.name }),
    ).toBeVisible();

    // The activity log shows who did it and the reason.
    await page
      .getByRole("navigation", { name: "Admin" })
      .getByRole("link", { name: "Activity" })
      .click();
    await page.waitForURL((url) => url.pathname === "/activity");
    const entry = page.getByRole("row").filter({
      hasText: `Suspended ${suspendee.name}`,
    });
    await expect(entry.first()).toContainText(admin.name);
    await expect(entry.first()).toContainText(`Reason: ${REASON}`);

    await adminCtx.close();
    await customerCtx.close();
  });

  test("reactivating lets them sign in again", async ({ browser }) => {
    const { suspendee } = testUsers();
    const adminCtx = await browser.newContext({
      storageState: authStatePath("admin"),
    });
    const page = await adminCtx.newPage();

    await openCustomer(page, suspendee.email, suspendee.name);
    await page.getByRole("button", { name: "Reactivate account" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Reactivate" })
      .click();
    await expect(
      page.getByText("Account reactivated. We've emailed them."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Suspend account" }),
    ).toBeVisible();

    const customerCtx = await browser.newContext();
    const customer = await customerCtx.newPage();
    await trySignIn(customer, suspendee.email, suspendee.password);
    await customer.waitForURL((url) => url.pathname === "/dashboard");
    await expect(customer.getByRole("heading", { level: 1 })).toHaveText(
      suspendee.name,
    );

    await adminCtx.close();
    await customerCtx.close();
  });
});
