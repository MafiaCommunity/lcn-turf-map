import { expect, test } from "@playwright/test";
import { mapReady, openPanel, watchErrors } from "./helpers";

test("loads the V2 turf map, tiles, directory and view controls without errors", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./");
  await mapReady(page);
  await page.locator("#map[data-tiles]").waitFor();
  await openPanel(page);
  await expect(page.getByRole("heading", { name: /LCN/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "2D" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^(Clear|Rain|Fog)$/ })).toHaveCount(0);
  await expect(page.locator('[aria-label="Map view controls"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Day" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Night" })).toBeVisible();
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
  await expect(page.locator("#map")).toHaveAttribute("data-weather", /^(clear|rain)$/);
  await expect(page.getByRole("button", { name: "Fog" })).toHaveCount(0);
  await expect(page.getByText("Fog", { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the map can still be rotated without the view panel", async ({ page }, testInfo) => {
  const errors = watchErrors(page);
  await page.goto("./?view=4.2/360/530");
  await mapReady(page);
  await page.locator("#map[data-tiles]").waitFor();
  const before = await page.locator("#map").getAttribute("data-bearing");
  const canvas = page.locator("#map canvas").first();
  const box = await canvas.boundingBox();
  if (!box) throw new Error("map canvas missing");
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  if (testInfo.project.name === "phone") {
    const client = await page.context().newCDPSession(page);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { x: cx - 40, y: cy, id: 1 },
        { x: cx + 40, y: cy, id: 2 },
      ],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { x: cx - 20, y: cy - 40, id: 1 },
        { x: cx + 20, y: cy + 40, id: 2 },
      ],
    });
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } else {
    await page.mouse.move(cx, cy);
    await page.keyboard.down("Control");
    await page.mouse.down();
    await page.mouse.move(cx + 120, cy + 20, { steps: 8 });
    await page.mouse.up();
    await page.keyboard.up("Control");
  }
  await expect.poll(async () => page.locator("#map").getAttribute("data-bearing")).not.toBe(before);
  expect(errors).toEqual([]);
});

test("search, territory details, and layer toggles work", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./?view=4.2/360/530");
  await mapReady(page);
  await openPanel(page);
  await page.locator("summary", { hasText: "Rackets" }).click();
  await expect(page.getByText("No rackets recorded.")).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Search families, districts, rackets" });
  await search.fill("Capri");
  await expect(page.getByRole("button", { name: /Capri/ }).first()).toBeVisible();
  await page.getByRole("button", { name: "Neopolo Crime Family profile" }).click();
  await expect(page.getByRole("heading", { name: "Neopolo Crime Family" })).toBeVisible();
  await expect(page.getByText("Other family details are unavailable.")).toBeVisible();
  await page.getByRole("button", { name: "Close territory information" }).click();
  const layers = page.locator(".lcn-layers");
  if (!(await layers.evaluate((el) => (el as HTMLDetailsElement).open))) await layers.locator("summary").click();
  await page.getByLabel("County boundaries").uncheck();
  await expect(page.getByLabel("County boundaries")).not.toBeChecked();
  await page.getByLabel("County boundaries").check();
  expect(errors).toEqual([]);
});

test("lists Rozay and Assassin without assigning them a territory", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./");
  await mapReady(page);
  await openPanel(page);
  const rozay = page.getByRole("button", { name: /Rozay Crime Family No territory assigned 0/ });
  const assassin = page.getByRole("button", { name: /Assassin Hit Squad No territory assigned 0/ });
  await expect(rozay).toBeVisible();
  await expect(assassin).toBeVisible();
  await expect(rozay.locator("img.lcn-family-crest")).toBeVisible();
  await expect(assassin.locator("img.lcn-family-crest")).toBeVisible();
  await page.getByRole("button", { name: "Rozay Crime Family profile" }).click();
  await expect(page.getByRole("heading", { name: "Rozay Crime Family" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Territory information" }).getByText("No territory assigned"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close territory information" }).click();
  const capone = page.getByRole("button", { name: /Capone Crime Family/ });
  await expect(capone.locator("img.lcn-family-crest")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("day, night, and tilt change the map", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./?view=3.6/400/480");
  await mapReady(page);
  await page.locator("#map[data-tiles]").waitFor();
  await page.getByRole("button", { name: "Day" }).click();
  await expect(page).toHaveURL(/style=day/);
  await expect(page.getByRole("button", { name: "Day" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Tilt" }).click();
  await expect.poll(async () => Number(await page.locator("#map").getAttribute("data-pitch"))).toBeGreaterThan(20);
  await page.getByRole("button", { name: "Night" }).click();
  await expect(page.getByRole("button", { name: "Night" })).toHaveAttribute("aria-pressed", "true");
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
