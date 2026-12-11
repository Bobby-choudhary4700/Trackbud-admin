import { expect, test } from "@playwright/test";
import { authStatePath, testUsers } from "./users";

// A second admin, so changing its password doesn't affect the other tests.
// The password test runs last: it signs out, which ends the saved session.
test.use({ storageState: authStatePath("selfAdmin") });
test.describe.configure({ mode: "serial" });

test("an admin asks to change their own email", async ({ page }) => {
  const { selfAdmin } = testUsers();

  await page.goto("/");
  await page.getByRole("link", { name: /My account/ }).click();
  await page.waitForURL((url) => url.pathname === "/account");
  await expect(
    page.getByRole("heading", { level: 1, name: "My account" }),
  ).toBeVisible();
  await expect(page).toHaveTitle(/^My account · Admin · /);

  const section = page.getByRole("region", { name: "Email" });
  await expect(section.getByText(selfAdmin.email)).toBeVisible();

  // Checked before anything is sent.
  await section.getByLabel("New email").fill("not-an-email");
  await section.getByRole("button", { name: "Send confirmation link" }).click();
  await expect(section.getByText("Enter a valid email address")).toBeVisible();
  await expect(section.getByText("Enter your current password")).toBeVisible();

  // The API refuses the current address, on the email field.
  await section.getByLabel("New email").fill(selfAdmin.email);
  await section.getByLabel("Current password").fill(selfAdmin.password);
  await section.getByRole("button", { name: "Send confirmation link" }).click();
  await expect(section.getByText("This is your current email")).toBeVisible();

  const newEmail = selfAdmin.email.replace("@", "-moved@");
  await section.getByLabel("New email").fill(newEmail);
  await section.getByLabel("Current password").fill(selfAdmin.password);
  await section.getByRole("button", { name: "Send confirmation link" }).click();
  await expect(
    section.getByText(`We sent a link to ${newEmail}`),
  ).toBeVisible();
  await expect(section.getByLabel("New email")).toHaveValue("");
  // Nothing changes until the link is opened.
  await expect(page.getByRole("link", { name: /My account/ })).toHaveAttribute(
    "title",
    selfAdmin.email,
  );
});

test("an admin changes their own password and signs in with it", async ({
  page,
}) => {
  const { selfAdmin } = testUsers();
  const newPassword = `${selfAdmin.password}-new`;

  await page.goto("/account");
  const section = page.getByRole("region", { name: "Password" });

  // Checked before anything is sent.
  await section.getByLabel("Current password").fill(selfAdmin.password);
  await section.getByLabel("New password", { exact: true }).fill("short");
  await section.getByLabel("Confirm new password").fill("different");
  await section.getByRole("button", { name: "Change password" }).click();
  await expect(
    section.getByText("Password must be at least 8 characters"),
  ).toBeVisible();
  await expect(section.getByText("Passwords don't match")).toBeVisible();

  // A wrong current password is refused by the API, on its field.
  await section.getByLabel("Current password").fill("not-my-password");
  await section.getByLabel("New password", { exact: true }).fill(newPassword);
  await section.getByLabel("Confirm new password").fill(newPassword);
  await section.getByRole("button", { name: "Change password" }).click();
  await expect(section.getByText("Incorrect password")).toBeVisible();

  await section.getByLabel("Current password").fill(selfAdmin.password);
  await section.getByLabel("New password", { exact: true }).fill(newPassword);
  await section.getByLabel("Confirm new password").fill(newPassword);
  await section.getByRole("button", { name: "Change password" }).click();
  await expect(section.getByText(/^Password changed\./)).toBeVisible();
  await expect(section.getByLabel("Current password")).toHaveValue("");

  // The new password works; the old one doesn't.
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL((url) => url.pathname === "/login");
  await page.getByLabel("Email").fill(selfAdmin.email);
  await page.getByLabel("Password", { exact: true }).fill(selfAdmin.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Incorrect email or password")).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
});
