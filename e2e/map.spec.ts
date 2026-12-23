import { expect, test } from "@playwright/test";
import { mapReady, openPanel, watchErrors } from "./helpers";

test("loads the V2 turf map, tiles, directory and view controls without errors", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./");
  await mapReady(page);
  await page.locator("#map[data-tiles]").waitFor();
  await openPanel(page);
  await expect(page.getByRole("heading", { name: /LCN/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "2D" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Night|Day/ })).toBeVisible();
  await expect(page.locator(".lcn-row").first()).toBeVisible();
  expect(await page.locator(".lcn-row").count()).toBeGreaterThan(10);
  expect(errors).toEqual([]);
});

test("lists Capri under the Neopolo Crime Family and can focus it", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./?view=3.4/345/535");
  await mapReady(page);
  await openPanel(page);
  const capri = page.getByRole("button", { name: /Neopolo Crime Family Capri/ });
  await expect(capri).toBeVisible();
  await capri.click();
  await expect(page).toHaveURL(/view=/);
  expect(errors).toEqual([]);
});

test("district label switch hides and shows map names", async ({ page }) => {
  await page.goto("./");
  await mapReady(page);
  await openPanel(page);
  const toggle = page.getByRole("switch", { name: "District labels" });
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await expect(page.locator("#map")).toHaveClass(/lcn-hide-district-names/);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
});

test("weather stays on clear or rain and never offers fog", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./");
  await mapReady(page);
  const weather = page.getByRole("button", { name: /^(Clear|Rain)$/ });
  await expect(weather).toBeVisible();
  await expect(page.getByRole("button", { name: "Fog" })).toHaveCount(0);
  const first = await weather.textContent();
  await weather.click();
  await expect(weather).not.toHaveText(first ?? "");
  await expect(page.getByRole("button", { name: "Fog" })).toHaveCount(0);
  await weather.click();
  await expect(page.getByRole("button", { name: "Fog" })).toHaveCount(0);
  expect(["Clear", "Rain"]).toContain(await weather.textContent());
  expect(errors).toEqual([]);
});

test("3D view and night lighting stay usable", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./?view=5.2/430/520");
  await mapReady(page);
  await page.getByRole("button", { name: "2D" }).click();
  await expect(page.getByRole("button", { name: "3D view" })).toBeVisible();
  await page.getByRole("button", { name: /Night|Day/ }).click();
  await expect(page.getByRole("button", { name: /Night|Day/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test("edit mode opens the turf editor", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./?editor=1");
  await mapReady(page);
  const editor = page.locator('[aria-label="LCN turf editor"]');
  await expect(editor).toBeVisible();
  await expect(editor).toContainText("LCN Turf Editor");
  await expect(editor).toContainText("Unlock editor");
  expect(errors).toEqual([]);
});
