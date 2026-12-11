import {
  expect,
  request,
  test,
  type APIRequestContext,
} from "@playwright/test";
import { SITE, authStatePath } from "./users";

/**
 * The admin app is a separate site, so it can't expire the website's cached
 * catalog itself: the API asks the website to (CatalogCacheService →
 * /internal/catalog-revalidate). Needs CATALOG_REVALIDATE_SECRET set to the
 * same value in the API's .env and the website's .env.local.
 */

const SLUG = "sage-linen";

interface DesignRow {
  id: string;
  slug: string;
  name: string;
}

let api: APIRequestContext;
let design: DesignRow;
let originalDescription = "";

test.beforeAll(async ({ baseURL }) => {
  api = await request.newContext({
    baseURL,
    storageState: authStatePath("admin"),
  });
  const list = (await (await api.get("/api/v1/admin/templates")).json()) as {
    items: DesignRow[];
  };
  const found = list.items.find((t) => t.slug === SLUG);
  if (!found) throw new Error(`The starter design ${SLUG} is missing`);
  design = found;
  const detail = (await (
    await api.get(`/api/v1/admin/templates/${design.id}`)
  ).json()) as { description: string };
  originalDescription = detail.description;
});

test.afterAll(async () => {
  // Put the starter design's text back, whatever happened above.
  if (design && originalDescription) {
    await api.patch(`/api/v1/admin/templates/${design.id}`, {
      data: { description: originalDescription },
    });
  }
  await api?.dispose();
});

test("saving a design updates the public catalog at once", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    storageState: authStatePath("admin"),
  });
  const page = await ctx.newPage();
  const marker = `Catalog refresh check ${Date.now()} (test).`;

  // Warm the website's cache with the current text.
  const site = await ctx.newPage();
  await site.goto(`${SITE}/templates/${SLUG}`);
  await expect(site.getByText(originalDescription).first()).toBeVisible();

  await page.goto("/templates");
  await page.getByRole("link", { name: design.name, exact: true }).click();
  await page.waitForURL(`/templates/${design.id}`);
  await page
    .getByLabel("Description", { exact: true })
    .fill(`${originalDescription} ${marker}`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByText("Saved. The catalog shows the change now."),
  ).toBeVisible();
  // The form keeps the saved text (not the old one).
  await expect(page.getByLabel("Description", { exact: true })).toHaveValue(
    `${originalDescription} ${marker}`,
  );

  await site.reload();
  await expect(site.getByText(marker).first()).toBeVisible();
  await ctx.close();
});
