import { expect, test } from "@playwright/test";
import { authStatePath, testUsers } from "./users";

test.describe("signing in", () => {
  test("a signed-out visitor is sent to sign in, then back", async ({
    page,
  }) => {
    const { admin } = testUsers();
    await page.goto("/users?status=suspended");
    await page.waitForURL(
      (url) =>
        url.pathname === "/login" &&
        url.searchParams.get("next") === "/users?status=suspended",
    );
    await expect(
      page.getByRole("heading", { name: "Admin sign-in" }),
    ).toBeVisible();

    // Required fields are checked before anything is sent.
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Enter your email address")).toBeVisible();

    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password", { exact: true }).fill(admin.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(
      (url) =>
        url.pathname === "/users" &&
        url.searchParams.get("status") === "suspended",
    );
    await expect(
      page
        .getByRole("navigation", { name: "Admin" })
        .getByRole("link", { name: "Customers" }),
    ).toHaveAttribute("aria-current", "page");
  });

  test("a wrong password is refused", async ({ page }) => {
    const { admin } = testUsers();
    await page.goto("/login");
    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password", { exact: true }).fill("not-the-password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("a customer account doesn't get in", async ({ browser }) => {
    const { customer } = testUsers();
    const ctx = await browser.newContext({
      storageState: authStatePath("customer"),
    });
    const page = await ctx.newPage();
    for (const path of ["/", "/users", "/activity"]) {
      await page.goto(path);
      await expect(
        page.getByText(`${customer.email} isn't an admin account.`),
      ).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Admin" })).toHaveCount(
        0,
      );
    }
    await ctx.close();
  });

  test("unknown pages and records show not found", async ({ browser }) => {
    const ctx = await browser.newContext({
      storageState: authStatePath("admin"),
    });
    const page = await ctx.newPage();
    await page.goto("/no-such-page");
    await expect(
      page.getByRole("heading", { name: "Not found" }),
    ).toBeVisible();
    await page.goto("/users/doesnotexist0000");
    await expect(page.getByText("This customer doesn't exist")).toBeVisible();
    await ctx.close();
  });

  test("signing out ends the session", async ({ browser }) => {
    const { admin } = testUsers();
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    // A fresh session, so the shared admin session stays signed in.
    await page.goto("/login");
    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password", { exact: true }).fill(admin.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL((url) => url.pathname === "/login");
    await page.goto("/orders");
    await page.waitForURL((url) => url.pathname === "/login");
    await ctx.close();
  });
});
