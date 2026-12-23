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
  await expect(page.getByRole("region", { name: "Territory information" }).getByText("Instagram")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Territory information" }).getByText("Unavailable").first(),
  ).toBeVisible();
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

test("tactical mode uses the existing night tiles and road data", async ({ page }) => {
  const errors = watchErrors(page);
  const tiles: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/tiles/night/") || request.url().includes("/tiles-low/night/"))
      tiles.push(request.url());
  });
  await page.goto("./?view=3.6/400/480");
  await mapReady(page);
  await page.getByRole("button", { name: "Tactical" }).click();
  await expect(page).toHaveURL(/style=tactical/);
  await expect(page.getByRole("button", { name: "Tactical" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#map")).toHaveAttribute("data-style", "tactical");
  await expect.poll(() => tiles.length).toBeGreaterThan(0);
  await expect
    .poll(async () =>
      page.evaluate(() =>
        performance.getEntriesByType("resource").some((entry) => entry.name.includes("data/roads.json")),
      ),
    )
    .toBe(true);
  expect(errors).toEqual([]);
});

test("clicking a territory opens its card and zooms to it", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./?view=2.2/430/500");
  await mapReady(page);
  await openPanel(page);
  await page.locator("summary", { hasText: /^Districts/ }).click();
  await page.getByRole("button", { name: /Belville/ }).click();
  await expect(page.getByRole("heading", { name: "Belville" })).toBeVisible();
  await expect(page.getByText("Territory history")).toBeVisible();
  await page.getByText("Territory history").click();
  await expect(page.locator(".lcn-info").getByText("Unavailable").last()).toBeVisible();
  expect(errors).toEqual([]);
});

test("website crests stay on the families that already hold turf", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./?view=2.4/420/470");
  await mapReady(page);
  await openPanel(page);
  const expected: [string, string][] = [
    ["Vinci Crime Family", "Downtown"],
    ["Vercetti Crime Family", "Belville"],
    ["Merlino Crime Family", "Peacock Bay"],
    ["Lucianno Crime Family", "Waning Sands"],
    ["O’Rilley Crime Family", "Lummox County"],
    ["Corleone Crime Family", "Ambrosia"],
    ["Vencini Crime Family", "Tequesta"],
    ["Müller Crime Family", "Port Gellhorn"],
    ["Neopolo Crime Family", "Capri"],
  ];
  for (const [family, turf] of expected) {
    const row = page.getByRole("button", { name: new RegExp(family + ".*" + turf) });
    await expect(row.locator("img.lcn-family-crest")).toBeVisible();
    await expect(page.locator(`canvas[aria-label="${turf} emblem"]`)).toHaveCount(1);
  }
  await expect(page.locator('canvas[aria-label="West Kelly County emblem"]')).toHaveCount(1);
  await expect(page.locator('canvas[aria-label="East Kelly County emblem"]')).toHaveCount(1);
  await expect(page.locator('canvas[aria-label="Ocean Beach emblem"]')).toHaveCount(0);
  await page.getByRole("button", { name: /Neopolo Crime Family Capri/ }).click();
  const card = page.getByRole("region", { name: "Territory information" });
  await expect(card.getByRole("heading", { name: "Capri" })).toBeVisible();
  await expect(card.getByText("Claimed territory")).toBeVisible();
  await expect(card.locator(".lcn-info-family")).toHaveText("Neopolo Crime Family");
  await expect(card.locator("img.lcn-info-crest")).toBeVisible();
  await expect(card.getByText("Headquarters")).toBeVisible();
  await expect(card.getByText("Unavailable").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("community overview and family profiles stay honest", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./");
  await mapReady(page);
  await openPanel(page);
  await page.locator("summary", { hasText: "Community overview" }).click();
  const overview = page.locator(".lcn-overview");
  await expect(overview.getByText("Crime families")).toBeVisible();
  await expect(overview.getByText("Districts claimed")).toBeVisible();
  await expect(overview.getByText("Unclaimed")).toBeVisible();
  await expect(overview.getByText("Restricted")).toBeVisible();
  await expect(overview.getByText("Disputed")).toBeVisible();
  await expect(overview.getByText("Shared")).toBeVisible();
  await expect(overview.getByText("Rackets")).toBeVisible();
  await expect(page.locator(".lcn-ownership")).toContainText("Capone Crime Family · Ocean Beach");
  await expect(page.locator(".lcn-ownership")).toContainText("Rozay Crime Family · No territory assigned");
  await page.locator("summary", { hasText: "Crime families" }).click();
  await page.getByRole("button", { name: "Müller Crime Family profile" }).click();
  const profile = page.getByRole("region", { name: "Territory information" });
  await expect(profile.getByRole("heading", { name: "Müller Crime Family" })).toBeVisible();
  await expect(profile.getByText("Port Gellhorn, West Kelly County")).toBeVisible();
  await expect(profile.getByText("Main territory")).toBeVisible();
  await expect(profile.getByText("Instagram")).toBeVisible();
  await expect(profile.getByText("Official website")).toBeVisible();
  await expect(profile.getByText("Unavailable").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("every map layer switch is present and can be toggled", async ({ page }) => {
  await page.goto("./");
  await mapReady(page);
  const layers = page.locator(".lcn-layers");
  if (!(await layers.evaluate((el) => (el as HTMLDetailsElement).open))) await layers.locator("summary").click();
  for (const name of [
    "County boundaries",
    "District boundaries",
    "Family territories",
    "Family crests",
    "District names",
    "Rackets and businesses",
    "Family headquarters",
    "Disputed territories",
    "LCN Council territory",
  ]) {
    const box = page.getByLabel(name);
    await expect(box).toBeVisible();
    const before = await box.isChecked();
    await box.click();
    await expect(box).toBeChecked({ checked: !before });
    await box.click();
    await expect(box).toBeChecked({ checked: before });
  }
  await expect(page.getByText("None recorded").first()).toBeVisible();
});

test("public visitors do not get the turf editor", async ({ page }) => {
  await page.goto("./");
  await mapReady(page);
  await expect(page.locator('[aria-label="LCN turf editor"]')).toHaveCount(0);
});

test("day mode requests the day tiles", async ({ page }) => {
  const dayTiles: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/day/")) dayTiles.push(request.url());
  });
  await page.goto("./?view=3.6/400/480");
  await mapReady(page);
  await page.getByRole("button", { name: "Day" }).click();
  await expect(page).toHaveURL(/style=day/);
  await expect.poll(() => dayTiles.length).toBeGreaterThan(0);
});

test("airport, mile zero, and port stay restricted and unclaimed", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./");
  await mapReady(page);
  await openPanel(page);
  await page.locator("summary", { hasText: "Districts" }).click();
  for (const name of ["VCIA", "Mile Zero Air Station", "Port Vice City"]) {
    const row = page.getByRole("button", { name: new RegExp("^" + name + " Restricted") });
    await expect(row).toBeVisible();
    await row.click();
    const card = page.getByRole("region", { name: "Territory information" });
    await expect(card.getByRole("heading", { name })).toBeVisible();
    await expect(card.getByText("Restricted territory")).toBeVisible();
    await expect(card.locator(".lcn-info-family")).toHaveText("Restricted");
    await page.getByRole("button", { name: "Close territory information" }).click();
    await openPanel(page);
    const districts = page.locator("details").filter({ has: page.locator("summary", { hasText: /^Districts/ }) });
    if (!(await districts.evaluate((el) => (el as HTMLDetailsElement).open)))
      await districts.locator("summary").click();
  }
  await expect(page.getByText("VCIA · Restricted")).toBeVisible();
  await expect(page.getByText("Mile Zero Air Station · Restricted")).toBeVisible();
  await expect(page.getByText("Port Vice City · Restricted")).toBeVisible();
  await page.locator("summary", { hasText: "Community overview" }).click();
  const overview = page.locator(".lcn-overview");
  await expect(overview.locator("div", { hasText: "Restricted" }).locator("b")).toHaveText("3");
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
