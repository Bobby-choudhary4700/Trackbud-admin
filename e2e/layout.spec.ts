import { expect, test, type Page } from "@playwright/test";
import { authStatePath } from "./users";

async function expectNoSideways(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.use({ storageState: authStatePath("admin") });

test("the tabs highlight the current section and fit the screen", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "Admin" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName(
    /^(Home|Overview)$/,
  );
  await expect(page).toHaveTitle(/^Overview · Admin · /);
  // The header's account link: an icon on phones, the admin's name on desktop.
  await expect(page.getByRole("link", { name: /^My account/ })).toBeVisible();
  await expectNoSideways(page);

  for (const [tab, path, heading] of [
    [/^(Users|Customers)$/, "/users", "Customers"],
    [/^Links$/, "/invitations", "Invitation links"],
    [/^(Log|Activity)$/, "/activity", "Activity"],
  ] as const) {
    await nav.getByRole("link", { name: tab }).click();
    await page.waitForURL((url) => url.pathname === path);
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName(
      tab,
    );
    await expectNoSideways(page);
  }
});
