import { Marker, Popup, type Map as GLMap, type GeoJSONSource, type LngLat } from "maplibre-gl";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { lngLatToUnits, toMapZoom, unitsToLngLat } from "./coords";

type XY = [number, number];
// Shared county edges use map units. County claims can use the same outlines; water names are never claims.
const reversed = (p: XY[]) => p.slice().reverse();
const northWest: XY[] = [
  [231, 339],
  [261, 327],
  [283, 323],
  [301, 324],
  [313, 330],
  [321, 330],
  [335, 320],
  [349, 314],
  [365, 312],
  [381, 315],
  [396, 312],
  [409, 315],
  [424, 312],
  [436, 305],
];
const northEast: XY[] = [
  [436, 305],
  [443.93, 304.15],
  [445.94, 306.77],
  [446.72, 309.58],
  [446.29, 317.31],
  [449.93, 315.8],
  [462.77, 315.75],
  [468.93, 316.2],
  [475.84, 318.9],
  [483.56, 321.3],
  [490.57, 324.36],
  [492.35, 323.41],
  [496.32, 323.58],
  [498.54, 321.73],
  [502.66, 313.45],
  [519, 309],
  [532, 299],
];
const inland: XY[] = [
  [436, 305],
  [436, 314],
  [441, 321],
  [442, 335],
  [438, 350],
  [437.1, 361.3],
  [437.2, 368],
  [438.3, 378.6],
  [438.6, 385.6],
  [436.6, 388],
  [435.7, 393.1],
  [432, 399],
  [430.9, 404.2],
  [427.6, 412.3],
  [425.4, 420.8],
  [425.3, 427.8],
  [425.8, 443.3],
  [425.5, 455.9],
  [426.1, 470.7],
];
const cityNorth: XY[] = [
  [426.1, 470.7],
  [438, 465],
  [451, 464],
  [466, 454],
  [482, 443],
  [494, 438],
  [500, 432],
  [507, 429],
  [514, 423],
  [517, 417],
  [528, 413],
  [544, 405],
];
const cityWest: XY[] = [
  [426.1, 470.7],
  [423, 477],
  [421, 490],
  [421, 503],
  [417, 503],
  [402, 499],
  [393, 501],
  [389, 511],
  [389, 529],
  [385, 536],
  [390, 544],
  [404, 554],
  [417, 564],
  [429, 566],
  [441, 576],
  [445, 597],
  [440, 605],
  [448, 612],
  [460, 616],
  [467, 610],
  [479, 608],
  [487, 607],
  [494, 598],
];
const southWest: XY[] = [
  [426.1, 470.7],
  [418.6, 471.1],
  [417, 474.2],
  [415.5, 482],
  [413, 482.1],
  [411.6, 496.8],
  [405.6, 495.3],
  [397.4, 494.3],
  [395.3, 493.6],
  [372.8, 493.6],
  [371, 495.1],
  [355, 504],
  [348.8, 508.6],
  [342.7, 505.4],
  [335, 504.6],
  [325.8, 504.9],
  [321.6, 497.1],
  [319.4, 492.5],
  [308.7, 489.2],
  [297, 484.7],
  [288.7, 479.1],
  [286.3, 474.5],
  [287.4, 471.8],
  [274.4, 464.8],
  [251, 466],
  [236, 457],
  [224, 461],
];
function joinEdges(...parts: XY[][]): XY[] {
  return parts.flatMap((part, i) => (i ? part.slice(1) : part));
}
const lummoxCoast: XY[] = [
  [532, 299],
  [526, 282],
  [506, 275],
  [493, 260],
  [489, 236],
  [474, 221],
  [450, 203],
  [421, 204],
  [404, 218],
  [400, 229],
  [387, 229],
  [381, 212],
  [355, 206],
  [330, 223],
  [307, 255],
  [294, 279],
  [280, 302],
  [248, 310],
  [229, 324],
  [231, 339],
];
const kellyCoast: XY[] = [
  [224, 461],
  [210, 443],
  [208, 414],
  [217, 391],
  [212, 370],
  [224, 350],
  [231, 339],
];
const leonardCoast: XY[] = [
  [532, 299],
  [544, 315],
  [539, 340],
  [537, 366],
  [541, 393],
  [544, 405],
];
const viceCoast: XY[] = [
  [544, 405],
  [555, 409],
  [569, 429],
  [585, 439],
  [587, 486],
  [585, 509],
  [596, 532],
  [592, 569],
  [561, 574],
  [545, 591],
  [516, 594],
  [504, 605],
  [494, 598],
];
const marianaCoast: XY[] = [
  [494, 598],
  [505, 606],
  [511, 605],
  [508, 610],
  [512, 616],
  [504, 634],
  [495, 635],
  [480, 668],
  [466, 687],
  [458, 708],
  [446, 721],
  [440, 734],
  [418, 751],
  [405, 760],
  [384, 758],
  [377, 750],
  [353, 751],
  [332, 745],
  [305, 750],
  [268, 749],
  [246, 735],
  [238, 716],
  [244, 689],
  [273, 657],
  [291, 632],
  [283, 602],
  [264, 571],
  [251, 553],
  [222, 541],
  [213, 508],
  [215, 475],
  [224, 461],
];
const counties: { name: string; label: XY; ring: XY[] }[] = [
  {
    name: "Lummox County",
    label: [401, 274],
    ring: joinEdges(northWest, northEast, lummoxCoast),
  },
  {
    name: "Kelly County",
    label: [357, 404],
    ring: joinEdges(northWest, inland, southWest, kellyCoast),
  },
  {
    name: "Leonard County",
    label: [479, 350],
    ring: joinEdges(northEast, leonardCoast, reversed(cityNorth), reversed(inland)),
  },
  {
    name: "Vice-Dale County",
    label: [503, 506],
    ring: joinEdges(cityNorth, viceCoast, reversed(cityWest)),
  },
  {
    name: "Mariana County",
    label: [376, 612],
    ring: joinEdges(reversed(southWest), cityWest, marianaCoast),
  },
];

type Emblem = { displayName?: string; image: string; position: XY; size: number; opacity: number; cutout: boolean };
type Racket = { id: string; name: string; business: string; family: string; position: XY };
type Turf = {
  extraBorders?: XY[][];
  rackets?: Racket[];
  emblem?: Emblem;
  disputed?: boolean;
  id: string;
  name: string;
  family: string;
  label: XY;
  border: XY[];
  colour: string;
  opacity: number;
};
const owner = "MafiaCommunity";
const api = "https://api.github.com/repos/" + owner + "/lcn-turf-map/contents/public/data/lcn-turfs.json";
const source = "lcn-turf";
const editorRequested = new URL(location.href).searchParams.get("editor") === "1";
const ll = (p: XY): XY => {
  const a = unitsToLngLat(p[0], p[1]);
  return [a.lng, a.lat];
};
const xy = (p: LngLat): XY => {
  const a = lngLatToUnits(p);
  return [a.x, a.y];
};
const point = (p: unknown): p is XY =>
  Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === "number" && Number.isFinite(n));
function readEmblem(raw: unknown): Emblem {
  const e = raw as Partial<Emblem>;
  if (
    !e ||
    typeof e.image !== "string" ||
    e.image.length > 200000 ||
    !/^data:image\/(png|webp);base64,[A-Za-z0-9+/]+=*$/.test(e.image) ||
    !point(e.position) ||
    typeof e.size !== "number" ||
    !(e.size >= 1 && e.size <= 32) ||
    typeof e.opacity !== "number" ||
    !(e.opacity >= 0.05 && e.opacity <= 1)
  )
    throw new Error("Invalid district emblem");
  return {
    ...(typeof e.displayName === "string" && e.displayName.trim() ? { displayName: e.displayName.trim() } : {}),
    image: e.image,
    position: e.position,
    size: e.size,
    opacity: e.opacity,
    cutout: !!e.cutout,
  };
}

// Clear only white pixels connected to the edge, keeping highlights inside the crest.
function cutout(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const pixels = ctx.getImageData(0, 0, w, h);
  const d = pixels.data;
  const queue = new Uint32Array(w * h);
  let end = 0;
  function visit(i: number) {
    const p = 4 * i;
    if (d[p + 3] && Math.min(d[p], d[p + 1], d[p + 2]) > 205) {
      d[p + 3] = 0;
      queue[end++] = i;
    }
  }
  for (let x = 0; x < w; x++) {
    visit(x);
    visit((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  for (let n = 0; n < end; n++) {
    const i = queue[n];
    if (i % w) visit(i - 1);
    if (i % w < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < w * (h - 1)) visit(i + w);
  }
  ctx.putImageData(pixels, 0, 0);
}

async function prepareEmblem(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 10485760)
    throw new Error("Choose a PNG, JPEG or WebP up to 10 MB.");
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
    const canvas = document.createElement("canvas");
    for (const side of [384, 288, 224, 160, 112, 80]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(k * img.naturalWidth));
      canvas.height = Math.max(1, Math.round(k * img.naturalHeight));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Cannot resize image");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/webp", 0.88);
      if (data.startsWith("data:image/") && data.length <= 40000) return data;
    }
    throw new Error("Try a smaller emblem.");
  } finally {
    URL.revokeObjectURL(img.src);
  }
}

function readRackets(raw: unknown): Racket[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error("Invalid racket list");
  const ids = new Set<string>();
  return raw.map((v: unknown) => {
    const r = v as Partial<Racket>;
    if (
      !r ||
      typeof r.id !== "string" ||
      ids.has(r.id) ||
      typeof r.name !== "string" ||
      !r.name.trim() ||
      typeof r.business !== "string" ||
      !r.business.trim() ||
      typeof r.family !== "string" ||
      !point(r.position)
    )
      throw new Error("Invalid racket");
    ids.add(r.id);
    return {
      id: r.id,
      name: r.name.trim(),
      business: r.business.trim(),
      family: r.family.trim(),
      position: r.position,
    };
  });
}
const ringsOf = (t: Turf) => [t.border, ...(t.extraBorders ?? [])];
function inside(t: Turf, p: XY) {
  return ringsOf(t).some((ring) => {
    let yes = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = [ring[i], ring[j]];
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) yes = !yes;
    }
    return yes;
  });
}
const isCounty = (t: Turf) => counties.some((c) => c.name === t.name);
// A district held by the same family as its enclosing county inherits the county claim.
// Include points on shared borders, so the district fill does not stack over the county fill.
function enclosingClaim(data: Turf[], t: Turf) {
  if (isCounty(t) || !t.family.trim()) return undefined;
  return data.find((c) => {
    if (!isCounty(c) || c.family.trim().toLowerCase() !== t.family.trim().toLowerCase()) return false;
    return ringsOf(t).flat().every((p) =>
      inside(c, p) || ringsOf(c).some((ring) => ring.some((a, i) => {
        const b = ring[(i + 1) % ring.length];
        const cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
        return Math.abs(cross) < 1e-7 &&
          p[0] >= Math.min(a[0], b[0]) - 1e-7 && p[0] <= Math.max(a[0], b[0]) + 1e-7 &&
          p[1] >= Math.min(a[1], b[1]) - 1e-7 && p[1] <= Math.max(a[1], b[1]) + 1e-7;
      }))
    );
  });
}
function parse(value: unknown): Turf[] {
  if (!Array.isArray(value)) throw new Error("Invalid turf data");
  const ids = new Set<string>();
  return (value as unknown[]).map((raw) => {
    if (!raw || typeof raw !== "object") throw new Error("Invalid turf entry");
    const t = raw as Record<string, unknown>;
    if (
      !t ||
      typeof t.id !== "string" ||
      ids.has(t.id) ||
      typeof t.name !== "string" ||
      !t.name.trim() ||
      typeof t.family !== "string" ||
      !point(t.label) ||
      !Array.isArray(t.border) ||
      !t.border.every(point) ||
      (t.extraBorders !== undefined &&
        (!Array.isArray(t.extraBorders) ||
          !t.extraBorders.every((r) => Array.isArray(r) && r.length >= 3 && r.every(point)))) ||
      typeof t.colour !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(t.colour) ||
      typeof t.opacity !== "number" ||
      !(t.opacity >= 0 && t.opacity <= 1)
    )
      throw new Error("Invalid turf entry");
    ids.add(t.id);
    return {
      ...(t.emblem === undefined ? {} : { emblem: readEmblem(t.emblem) }),
      ...(t.extraBorders === undefined ? {} : { extraBorders: t.extraBorders as XY[][] }),
      rackets: readRackets(t.rackets),
      disputed: t.disputed === true,
      id: t.id,
      name: t.name,
      family: t.family,
      label: t.label,
      border: t.border,
      colour: t.colour,
      opacity: t.opacity,
    };
  });
}
// Use the same district records for the sidebar, markers and authenticated editor.
function createDirectory(side: HTMLElement, focus: (t: Turf) => void) {
  side.classList.add("lcn-directory");
  const node = <K extends keyof HTMLElementTagNameMap>(tag: K, parent: HTMLElement, text = "", cls = "") => {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    parent.append(el);
    return el;
  };
  const header = side.querySelector("header");
  const state = node("span", header ?? side, "Loading", "lcn-state");
  const toggle = node("button", side, "District labels", "lcn-label-toggle");
  toggle.type = "button";
  toggle.setAttribute("role", "switch");
  toggle.setAttribute("aria-checked", "true");
  node("span", toggle);
  toggle.onclick = () => {
    const hidden = document.getElementById("map")?.classList.toggle("lcn-hide-district-names");
    toggle.setAttribute("aria-checked", String(!hidden));
  };
  const scroll = node("div", side, "", "lcn-scroll");
  function section(title: string, caption: string, open: boolean) {
    const group = node("details", scroll);
    group.open = open;
    const summary = node("summary", group, title);
    const count = node("span", summary, "–");
    node("small", group, caption);
    const list = node("div", group);
    return { group, list, count };
  }
  const families = section("Crime families", "Territories held", false);
  const districts = section("Districts", "Rackets in District", false);
  const rackets = section("Rackets", "Rackets in District", false);
  families.group.open = true;
  for (const a of [families, districts, rackets]) {
    a.group.ontoggle = () => {
      if (a.group.open) {
        for (const b of [families, districts, rackets]) if (b !== a) b.group.open = false;
        scroll.scrollTop = 0;
      }
    };
  }
  let active = "";
  let signature = "";
  let previous: Turf[] | undefined;
  function row(list: HTMLElement, name: string, colour: string, count: number, hint: string, action: () => void) {
    const button = node("button", list, "", "lcn-row");
    button.type = "button";
    node("i", button).style.background = colour;
    const copy = node("span", button, name);
    if (hint) node("small", copy, hint);
    node("span", button, String(count));
    button.onclick = action;
    return button;
  }
  function update(data: Turf[]) {
    const key = JSON.stringify(
      data.map((t) => [
        t.id,
        t.name,
        t.colour,
        t.family,
        t.disputed,
        t.emblem?.displayName,
        t.emblem?.image,
        t.rackets,
      ]),
    );
    if (previous === data && key === signature) return;
    previous = data;
    signature = key;
    state.textContent = "Map online";
    state.classList.add("ready");
    const sorted = [...data].sort((a, b) => a.name.localeCompare(b.name, "en"));
    const roster = new Map<string, { name: string; held: Turf[]; featured: Turf[] }>();
    function family(name: string) {
      const id = name.trim().toLowerCase();
      if (!roster.has(id)) roster.set(id, { name: name.trim(), held: [], featured: [] });
      return roster.get(id)!;
    }
    districts.list.replaceChildren();
    families.list.replaceChildren();
    rackets.list.replaceChildren();
    rackets.count.textContent = String(sorted.reduce((n, t) => n + (t.rackets?.length ?? 0), 0));
    districts.count.textContent = String(sorted.filter((t) => !isCounty(t)).length);
    function choose(t: Turf) {
      active = t.id;
      for (const el of scroll.querySelectorAll<HTMLElement>("[data-turf]"))
        el.setAttribute("aria-current", String(el.dataset.turf === active));
      focus(t);
    }
    for (const t of sorted) {
      const ownerName = t.family.trim();
      const featured = t.emblem?.displayName;
      if (ownerName && !enclosingClaim(data, t)) family(ownerName).held.push(t);
      if (featured && featured.toLowerCase() !== ownerName.toLowerCase()) family(featured).featured.push(t);
      const hue = Array.from(t.name).reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 0);
      const colour = t.disputed ? "#ff5261" : ownerName || t.emblem ? t.colour : "hsl(" + hue + " 58% 59%)";
      const hint = [
        ownerName || (featured ? featured + " · Emblem only" : t.emblem ? "Emblem only" : ""),
        t.disputed ? "Disputed" : "",
      ]
        .filter(Boolean)
        .join(" · ");
      if (!isCounty(t)) {
        const entry = row(districts.list, t.name, colour, t.rackets?.length ?? 0, hint, () => choose(t));
        entry.dataset.turf = t.id;
        entry.setAttribute("aria-current", String(t.id === active));
      }
      const rentry = row(
        rackets.list,
        t.name,
        colour,
        t.rackets?.length ?? 0,
        (t.rackets ?? []).map((r) => r.name + " · " + r.business + (r.family ? " · " + r.family : "")).join(", "),
        () => choose(t),
      );
      rentry.dataset.turf = t.id;
      rentry.setAttribute("aria-current", String(t.id === active));
    }
    families.count.textContent = String(roster.size);
    if (!roster.size) node("p", families.list, "No families listed yet.");
    for (const f of [...roster.values()].sort((a, b) => a.name.localeCompare(b.name, "en"))) {
      const places = [...f.held, ...f.featured];
      const hint = places.map((t) => t.name + (f.featured.includes(t) ? " · Emblem only" : "")).join(", ");
      const entry = row(families.list, f.name, places[0].colour, f.held.length, hint, () => {
        const index = places.findIndex((t) => t.id === active);
        choose(places[(index + 1) % places.length]);
      });
      const crest = places.find((t) => t.emblem)?.emblem;
      const icon = document.createElement(crest ? "img" : "span");
      icon.className = "lcn-family-crest";
      if (icon instanceof HTMLImageElement && crest) {
        icon.src = crest.image;
        icon.alt = "";
      } else {
        icon.textContent = f.name.charAt(0).toUpperCase();
        icon.title = "Official crest pending";
      }
      entry.firstElementChild?.replaceWith(icon);
      if (places.length > 1) entry.title = "Select again to visit the next district";
    }
  }
  return {
    update,
    failed() {
      state.textContent = "Unavailable";
    },
  };
}

export function createTurfEditor(map: GLMap, embed: boolean) {
  let turfs: Turf[] = [],
    selected = "",
    selectedRacket = "",
    highlight = "",
    ringIndex = 0,
    racketDraft: Omit<Racket, "position"> | undefined,
    token = "",
    sha: string | undefined;
  let mode: "label" | "border" | "racket" | "" = "",
    visible = true,
    showDistricts = true,
    showCounties = true,
    dirty = false,
    busy = false;
  let marks: Marker[] = [];
  const collection = (): FeatureCollection => ({
    type: "FeatureCollection",
    features: turfs.flatMap((t) => {
      const p = t.border.map(ll);
      const parts = ringsOf(t)
        .filter((r) => r.length >= 3)
        .map((r) => {
          const pts = r.map(ll);
          return [[...pts, pts[0]]];
        });
      const properties = {
        colour: t.colour,
        opacity: t.family.trim() && !enclosingClaim(turfs, t) ? Math.min(0.85, t.opacity) : 0,
        county: isCounty(t),
        id: t.id,
        disputed: !!t.disputed,
      };
      const f: Feature<Geometry>[] = [];
      if (parts.length) f.push({ type: "Feature", properties, geometry: { type: "MultiPolygon", coordinates: parts } });
      else if (p.length === 2)
        f.push({ type: "Feature", properties, geometry: { type: "LineString", coordinates: p } });
      return f;
    }),
  });
  map.addSource(source, { type: "geojson", data: collection() });
  const before = map.getStyle().layers?.find((l) => l.id === "district-fill")?.id;
  map.addLayer(
    {
      id: source + "-fill",
      type: "fill",
      source,
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: { "fill-color": ["get", "colour"], "fill-opacity": ["get", "opacity"] },
    },
    before,
  );
  map.addLayer(
    {
      id: source + "-line",
      type: "line",
      source,
      filter: ["all", ["==", ["get", "disputed"], false], ["==", ["get", "county"], false]],
      paint: { "line-color": "#ffffff", "line-width": 1.6 },
    },
    before,
  );
  map.addLayer(
    {
      id: source + "-highlight",
      type: "line",
      source,
      filter: ["==", ["get", "id"], ""],
      paint: { "line-color": "#39ef9d", "line-width": 3.5 },
    },
    before,
  );
  map.addSource("lcn-counties", {
    type: "geojson",
    data: {
      type: "FeatureCollection",
      features: counties.map((c) => ({
        type: "Feature" as const,
        properties: { name: c.name },
        geometry: { type: "LineString" as const, coordinates: c.ring.map(ll) },
      })),
    },
  });
  map.addLayer(
    {
      id: "lcn-counties",
      type: "line",
      source: "lcn-counties",
      layout: { "line-join": "round" },
      paint: {
        "line-color": "#f5c453",
        "line-width": 3.6,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], toMapZoom(2), 1, toMapZoom(3), 0],
      },
    },
    before,
  );
  map.addLayer(
    {
      id: source + "-disputed",
      type: "line",
      source,
      filter: ["==", ["get", "disputed"], true],
      paint: { "line-color": "#ff3547", "line-width": 3, "line-dasharray": [3, 2] },
    },
    before,
  );
  const container = map.getContainer();
  const style = document.createElement("style");
  style.textContent = `
    .lcn-family-crest {width:36px;height:36px;flex:none;object-fit:contain;border-radius:7px;background:#25362e;color:#a2e9bc;display:grid;place-items:center;font-weight:800}
    .lcn-racket-pin { border:2px solid #89ffc3; border-radius:50%; background:#143628; color:#fff; width:30px;height:30px;font-weight:900; cursor:pointer;box-shadow:0 2px 5px #0009 }
    #map.lcn-hide-district-names .place-label { display:none!important }
    #side.lcn-directory {
      --card:rgba(10,14,16,.91); --edge:1px solid #a9bfd02b;
      width:min(334px,calc(100vw - 64px)); bottom:auto; max-height:calc(100% - 28px);
      gap:9px; border:0; background:none; box-shadow:none; backdrop-filter:none;
      -webkit-backdrop-filter:none; color:#f6f7fb; pointer-events:none;
    }
    #side.lcn-directory > * { pointer-events:auto }
    #side.lcn-directory header,.lcn-label-toggle,.lcn-directory details {
      border:var(--edge); background:var(--card); border-radius:12px; box-shadow:0 5px 18px #0003;
    }
    #side.lcn-directory header { position:relative; padding:16px; background:linear-gradient(110deg,#102537f7,#171b23f7) }
    .lcn-directory .brand-title > span:first-child { font-size:36px!important; letter-spacing:-.04em }
    .lcn-directory .brand-title > span:last-child { font-size:10px!important; color:#bbcad7; letter-spacing:.15em }
    .lcn-directory .brand .icon-btn { width:32px;height:32px; min-width:32px; min-height:32px; padding:0 }
    .lcn-state { position:absolute; inset-inline-end:56px; top:20px; border-radius:24px; color:#c2cbd5;
      font-size:10px; letter-spacing:.08em; font-weight:800; text-transform:uppercase; padding:5px 8px }
    .lcn-state.ready { background:#34c7781a; border:1px solid #72ffa64d; color:#9cf8bf }
    .lcn-state.ready:before { content:""; display:inline-block; width:7px; height:7px; background:currentColor;
      margin-inline-end:6px; border-radius:50%; box-shadow:0 0 8px #3bd77e8a }
    .lcn-label-toggle,.lcn-directory summary,.lcn-row {
      width:100%; display:flex; align-items:center; gap:12px; cursor:pointer; text-align:start;
      padding:0 16px; min-height:54px; font-weight:650; font-size:15px;
    }
    .lcn-label-toggle { justify-content:space-between; flex:none }
    .lcn-label-toggle span { background:#435060; padding:3px; width:42px; border-radius:18px }
    .lcn-label-toggle span:before {content:"";display:block;width:18px;height:18px;border-radius:50%;background:white}
    .lcn-label-toggle[aria-checked=true] span { background:#168c51 }
    .lcn-label-toggle[aria-checked=true] span:before { margin-inline-start:auto }
    .lcn-scroll { display:flex; flex-direction:column; overflow:auto; min-height:0; overscroll-behavior:contain; scrollbar-width:thin; border-radius:12px }
    .lcn-directory details {flex:none;}
    .lcn-directory details[open] {flex:0 1 auto;display:flex;flex-direction:column;min-height:120px;overflow:hidden;}
    .lcn-directory details[open]>summary,.lcn-directory details[open]>small {flex:none;}
    .lcn-directory details[open]>div {overflow:auto;min-height:0;}
    .lcn-directory details+details { margin-top:9px }
    .lcn-directory summary { list-style:none; text-transform:uppercase; font-size:13px; font-weight:900; letter-spacing:.13em }
    .lcn-directory summary::-webkit-details-marker { display:none }
    .lcn-directory summary span,.lcn-row > span:last-child { margin-inline-start:auto; color:#a5b2c5;
      font-size:14px; font-weight:600; letter-spacing:0; font-variant-numeric:tabular-nums }
    .lcn-directory summary:after { content:"›"; font:20px/1 system-ui; width:22px; text-align:center }
    .lcn-directory details[open] summary:after { content:"−"; border:var(--edge); border-radius:6px }
    .lcn-directory details > small { display:block; text-align:end; font-size:12px; color:#acb7c8;
      border-bottom:var(--edge); padding:0 17px 11px; margin-top:-4px }
    .lcn-directory details > div { padding:6px 0 }
    .lcn-directory details p { color:#a5b2c5; padding:0 16px }
    .lcn-row { min-height:44px; background:none; border:0; color:#dfe5ed; padding-block:8px; overflow-wrap:anywhere }
    .lcn-row small { display:block; font-size:12px; font-weight:500; color:#afbed1 }
    .lcn-row i { width:9px; height:9px; flex:none; border-radius:50% }
    .lcn-row:hover,.lcn-row[aria-current=true],.lcn-directory summary:hover { background:#ffffff0e; color:white }
    .lcn-row[aria-current=true] { box-shadow:inset 3px 0 #39d882 }
    .lcn-directory :focus-visible { outline-offset:-3px }
    body:not(.closed) .lcn-directory + .side-toggle { inset-inline-start:min(346px,calc(100vw - 52px)) }
    @media(max-width:520px){
      #side.lcn-directory { width:min(302px,calc(100vw - 62px)); max-height:calc(100% - 74px); right:auto }
      .lcn-directory summary {letter-spacing:.09em}
    }
    @media(max-width:350px){.lcn-state{display:none}}
    .lcn-districts-off .place-label, .lcn-duplicate { display: none !important }
    .place-label span { color: #fff !important; font-size: 12px !important }
    .zoom-mid .place-label span { font-size: 10px !important; letter-spacing: .06em }
    .lcn-region {
      pointer-events: none; white-space: nowrap; font: 800 clamp(15px,1.45vw,21px) system-ui;
      color: #ffd16a; text-transform: uppercase; letter-spacing: .08em;
      text-shadow: 0 1px 4px #000, 0 0 6px #071222;
    }
    .lcn-water { color: #8adfff; font: italic 600 14px system-ui; text-transform: none }
    .zoom-far .lcn-region { font-size: 10px }
    .zoom-far .lcn-water { display: none }
    .lcn-switches {
      display: flex; gap: 3px; background: #0a172aef; padding: 4px; border: 1px solid #526277;
      border-radius: 10px; box-shadow: 0 3px 15px #0004;
    }
    .lcn-switches button {
      font: 600 12px system-ui; border: 0; border-radius: 6px; background: transparent;
      color: #a8b9cf; padding: 8px; min-height: 38px; cursor: pointer;
    }
    .lcn-switches button[aria-pressed=true] { background: #293e55; color: white }
    .lcn-switches button:first-child[aria-pressed=true] { color: #ffd16a }
    .lcn-editor input, .lcn-editor select { font-size: 16px; min-height: 34px; box-sizing: border-box }
    .lcn-editor button { min-height: 36px }
  `;
  container.append(style);
  const controls = document.createElement("div");
  controls.className = "maplibregl-ctrl lcn-switches";
  function layerButton(name: string, toggle: () => void) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.setAttribute("aria-pressed", "true");
    b.onclick = () => {
      toggle();
      render();
    };
    controls.append(b);
    return b;
  }
  const countyButton = layerButton("Counties", () => {
    showCounties = !showCounties;
  });
  const districtButton = layerButton("Districts", () => {
    showDistricts = !showDistricts;
  });
  map.addControl({ onAdd: () => controls, onRemove: () => controls.remove() }, "bottom-right");
  const current = () => turfs.find((t) => t.id === selected);
  const paint = () => {
    void map.getSource<GeoJSONSource>(source)!.setData(collection());
  };
  const panel = document.createElement("section");
  panel.className = "lcn-editor";
  panel.setAttribute("aria-label", "LCN turf editor");
  Object.assign(panel.style, {
    position: "absolute",
    top: "12px",
    right: "56px",
    zIndex: "10",
    boxSizing: "border-box",
    width: "270px",
    maxWidth: "calc(100% - 72px)",
    maxHeight: "min(72%, 550px)",
    overflow: "auto",
    background: "#142033",
    color: "#fff",
    padding: "12px",
    border: "1px solid #526277",
    borderRadius: "8px",
    font: "14px system-ui",
    boxShadow: "0 5px 18px #0008",
  });
  const status = document.createElement("div");
  status.setAttribute("role", "status");
  const msg = (s: string) => {
    status.textContent = s;
  };
  function button(text: string, action: () => void) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    Object.assign(b.style, {
      padding: "7px",
      margin: "3px",
      background: "#263d50",
      color: "white",
      border: "1px solid #617687",
      borderRadius: "4px",
      cursor: "pointer",
    });
    b.onclick = action;
    panel.append(b);
    return b;
  }
  function field(title: string, type: string, value: string, change: (v: string) => void) {
    const label = document.createElement("label"),
      input = document.createElement("input");
    label.textContent = title;
    label.style.display = "block";
    label.style.marginTop = "7px";
    input.type = type;
    input.value = value;
    input.style.width = "100%";
    input.onchange = () => change(input.value);
    if (type === "range") {
      input.min = "0";
      input.max = "0.85";
      input.step = "0.05";
      input.oninput = () => change(input.value);
    }
    label.append(input);
    panel.append(label);
    return input;
  }
  function changed() {
    dirty = true;
    paint();
    directory?.update(turfs);
    msg("Unpublished changes");
  }
  const crests = new Map<Emblem, HTMLCanvasElement>();
  function scaleEmblems() {
    const pixels = 2 ** (map.getZoom() - toMapZoom(0));
    for (const [e, canvas] of crests) {
      const side = Math.min(360, e.size * pixels);
      canvas.style.width = canvas.style.height = side + "px";
      canvas.style.opacity = String(e.opacity);
    }
  }
  map.on("zoom", scaleEmblems);
  const side = !embed && document.getElementById("side");
  const directory = side
    ? createDirectory(side, (t) => {
        if (!showDistricts) {
          showDistricts = true;
          render();
        }
        const narrow = container.clientWidth < 800 || container.clientHeight < 420;
        if (narrow) side.querySelector<HTMLButtonElement>(".brand .icon-btn")?.click();
        const extra = narrow ? 0 : side.offsetWidth + 16;
        highlight = t.id;
        map.setFilter(source + "-highlight", ["==", ["get", "id"], highlight]);
        const positions = t.border.length >= 3 ? ringsOf(t).flat() : [t.label];
        const xs = positions.map((p) => p[0]),
          ys = positions.map((p) => p[1]);
        const rtl = document.documentElement.dir === "rtl";
        map.fitBounds([ll([Math.min(...xs), Math.max(...ys)]), ll([Math.max(...xs), Math.min(...ys)])], {
          padding: { left: 36 + (rtl ? 0 : extra), right: 36 + (rtl ? extra : 0), top: 46, bottom: 72 },
          maxZoom: toMapZoom(4),
          duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600,
        });
      })
    : undefined;
  function render() {
    if (turfs.length || token) directory?.update(turfs);
    crests.clear();
    paint();
    marks.forEach((m) => m.remove());
    marks = [];
    countyButton.setAttribute("aria-pressed", String(showCounties));
    districtButton.setAttribute("aria-pressed", String(showDistricts));
    container.classList.toggle("lcn-districts-off", !showDistricts);
    for (const suffix of ["-fill", "-line", "-disputed", "-highlight"]) {
      map.setLayoutProperty(source + suffix, "visibility", showDistricts ? "visible" : "none");
    }
    map.setLayoutProperty("lcn-counties", "visibility", showCounties ? "visible" : "none");
    function label(name: string, position: XY, water = false, ownerName = "") {
      const el = document.createElement("div");
      el.className = "lcn-region" + (water ? " lcn-water" : "");
      el.textContent = name;
      if (ownerName) {
        const sub = document.createElement("small");
        sub.textContent = ownerName;
        sub.style.cssText = "display:block;text-align:center;font-size:.65em;letter-spacing:.02em";
        el.append(sub);
      }
      marks.push(new Marker({ element: el }).setLngLat(ll(position)).addTo(map));
    }
    if (showCounties && visible) {
      for (const c of counties) {
        const claim = showDistricts && turfs.find((t) => t.name === c.name && t.family.trim());
        label(c.name, c.label, false, claim ? claim.family : "");
      }
    }
    if (visible) {
      label("Lake Leonida", [448, 362], true);
      label("Bobcat Key", [310.97, 571], true);
    }
    // The base map reattaches its markers when labels are turned back on.
    requestAnimationFrame(() => {
      const names = new Set(turfs.map((t) => t.name.toLowerCase()));
      container.querySelectorAll(".place-label:not(.lcn-place)").forEach((el) => {
        el.classList.toggle("lcn-duplicate", names.has((el.textContent || "").trim().toLowerCase()));
      });
    });
    if (!showDistricts) return;
    for (const t of turfs) {
      const crest = t.emblem;
      if (crest) {
        const drag = !!token && selected === t.id;
        const holder = document.createElement("div");
        holder.style.cssText = drag
          ? "cursor:grab;touch-action:none;z-index:2;min-width:32px;min-height:32px;display:grid;place-items:center"
          : "pointer-events:none";
        const canvas = document.createElement("canvas");
        canvas.setAttribute("aria-label", t.name + " emblem");
        canvas.style.cssText = "display:block;object-fit:contain;pointer-events:none;max-width:none";
        const img = new Image();
        img.onload = () => {
          if (crests.get(crest) !== canvas) return;
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          ctx.drawImage(img, 0, 0);
          if (crest.cutout) cutout(ctx, canvas.width, canvas.height);
        };
        holder.append(canvas);
        crests.set(crest, canvas);
        img.src = crest.image;
        const marker = new Marker({ element: holder, draggable: drag }).setLngLat(ll(crest.position)).addTo(map);
        if (drag)
          marker.on("dragend", () => {
            crest.position = xy(marker.getLngLat());
            changed();
          });
        marks.push(marker);
      }
      if ((visible || token) && (!isCounty(t) || token)) {
        const el = document.createElement("div");
        el.className = "place-label lcn-place";
        if (token) el.style.pointerEvents = "auto";
        const span = document.createElement("span");
        span.textContent = t.name + (t.family ? " · " + t.family : "") + (t.disputed ? " · Disputed" : "");
        el.append(span);
        el.title = t.family ? t.name + " — " + t.family : t.name;
        const m = new Marker({ element: el, anchor: "top-left", draggable: !!token && t.id === selected })
          .setLngLat(ll(t.label))
          .addTo(map);
        if (token) {
          el.style.cursor = "grab";
          el.onclick = (e) => {
            e.stopPropagation();
            if (selected !== t.id) {
              selected = t.id;
              selectedRacket = "";
              ringIndex = 0;
              mode = "";
              render();
              ui();
            }
          };
          m.on("dragend", () => {
            t.label = xy(m.getLngLat());
            changed();
          });
        }
        marks.push(m);
      }
      for (const r of t.rackets ?? []) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "lcn-racket-pin";
        el.textContent = "R";
        el.title = r.name + " · " + r.business + (r.family ? " · " + r.family : "");
        el.setAttribute("aria-label", el.title);
        const drag = !!token && selected === t.id && selectedRacket === r.id;
        const m = new Marker({ element: el, draggable: drag }).setLngLat(ll(r.position)).addTo(map);
        const popup = new Popup({ offset: 18, closeButton: true }).setText(
          r.name + " — " + r.business + " · " + t.name + " · " + (r.family || "Unassigned"),
        );
        m.setPopup(popup);
        if (token) {
          el.addEventListener("click", (ev) => {
            ev.stopPropagation();
            selected = t.id;
            ringIndex = 0;
            selectedRacket = r.id;
            mode = "";
            ui();
            // Defer rebuilding the marker until the click has finished toggling its popup.
            requestAnimationFrame(render);
          });
          if (drag)
            m.on("dragend", () => {
              const p = xy(m.getLngLat());
              if (!inside(t, p)) {
                m.setLngLat(ll(r.position));
                msg("Keep the racket inside " + t.name + ".");
                return;
              }
              r.position = p;
              changed();
            });
        }
        marks.push(m);
      }
      if (token && t.id === selected)
        (ringsOf(t)[ringIndex] ?? t.border).forEach((p, i) => {
          const el = document.createElement("button");
          el.type = "button";
          el.textContent = String(i + 1);
          el.title = "Drag vertex; double-click to delete";
          Object.assign(el.style, {
            background: "white",
            color: "#142033",
            border: "2px solid " + t.colour,
            borderRadius: "50%",
            width: "24px",
            height: "24px",
            cursor: "grab",
            padding: "0",
          });
          const m = new Marker({ element: el, draggable: true }).setLngLat(ll(p)).addTo(map);
          m.on("drag", () => {
            (ringsOf(t)[ringIndex] ?? t.border)[i] = xy(m.getLngLat());
            paint();
          });
          m.on("dragend", changed);
          el.ondblclick = (e) => {
            e.stopPropagation();
            e.preventDefault();
            (ringsOf(t)[ringIndex] ?? t.border).splice(i, 1);
            changed();
            render();
          };
          marks.push(m);
        });
    }
    scaleEmblems();
  }
  const headers = (key: string) => ({
    Authorization: "Bearer " + key,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
  });
  async function signIn(key: string) {
    if (!key || busy) return;
    busy = true;
    msg("Checking GitHub…");
    try {
      const user = await fetch("https://api.github.com/user", { headers: headers(key) });
      if (!user.ok || ((await user.json()) as { login?: string }).login !== owner)
        throw new Error("Only the repository owner can edit.");
      const repo = await fetch("https://api.github.com/repos/" + owner + "/lcn-turf-map", { headers: headers(key) });
      if (!repo.ok || !((await repo.json()) as { permissions?: { push?: boolean } }).permissions?.push)
        throw new Error("Repository write access is required.");
      const r = await fetch(api + "?ref=main", { headers: headers(key), cache: "no-store" });
      if (r.ok) {
        const f = (await r.json()) as { content: string; sha: string };
        turfs = parse(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content), (c) => c.charCodeAt(0)))));
        sha = f.sha;
      } else throw new Error("Cannot read current turfs.");
      showDistricts = true;
      token = key;
      selected = turfs[0]?.id || "";
      dirty = false;
      render();
      ui();
      msg("Signed in as " + owner);
    } catch (e) {
      msg(e instanceof Error ? e.message : "Sign-in failed");
    } finally {
      busy = false;
    }
  }
  async function publish() {
    if (!token || busy || !dirty) return;
    if (turfs.some((t) => t.name.trim().toLowerCase() === "lake leonida")) {
      msg("Lake Leonida is a geographical label only.");
      return;
    }
    if (turfs.some((t) => (t.rackets ?? []).some((r) => !inside(t, r.position)))) {
      msg("All rackets must be inside their districts.");
      return;
    }
    if (turfs.some((t) => (t.family || t.disputed) && t.border.length < 3)) {
      msg("Claims and disputes need a complete district border.");
      return;
    }
    if (turfs.some((t) => t.border.length > 0 && t.border.length < 3)) {
      msg("Finish or clear incomplete borders first.");
      return;
    }
    busy = true;
    msg("Publishing to GitHub…");
    try {
      const draft = JSON.stringify(parse(turfs));
      const bytes = new TextEncoder().encode(JSON.stringify(parse(turfs), null, 2) + "\n");
      if (bytes.length >= 1000000) throw new Error("Map file full. Remove an emblem or use smaller images.");
      const content = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
      const r = await fetch(api, {
        method: "PUT",
        headers: headers(token),
        body: JSON.stringify({ message: "Publish LCN turf map", content, branch: "main", ...(sha ? { sha } : {}) }),
      });
      if (!r.ok)
        throw new Error(
          r.status === 409 || r.status === 422
            ? "Publish conflict: export your draft and reload before trying again."
            : "GitHub rejected publishing (" + r.status + "). Check token permissions.",
        );
      sha = ((await r.json()) as { content: { sha: string } }).content.sha;
      dirty = draft !== JSON.stringify(parse(turfs));
      if (dirty) {
        msg("Saved previous draft. Publish again for newer changes.");
        return;
      }
      msg("Committed to GitHub. The public map updates after deployment.");
    } catch (e) {
      msg(e instanceof Error ? e.message : "Publish failed");
    } finally {
      busy = false;
    }
  }
  function ui() {
    panel.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = "LCN Turf Editor";
    panel.append(title);
    const collapse = button("Minimise", () => {
      panel.replaceChildren();
      panel.style.width = "auto";
      button("Open editor", () => {
        panel.style.width = "270px";
        ui();
      });
    });
    collapse.style.marginLeft = "8px";
    if (!token) {
      const input = field("GitHub fine-grained token", "password", "", () => {});
      input.autocomplete = "off";
      button("Unlock editor", () => {
        const key = input.value.trim();
        input.value = "";
        void signIn(key);
      });
      const help = document.createElement("a");
      help.href = "https://github.com/settings/personal-access-tokens/new";
      help.target = "_blank";
      help.rel = "noopener noreferrer";
      help.textContent = "Create a token (this repository only, Contents read/write)";
      help.style.color = "#cde";
      panel.append(help);
    } else {
      const list = document.createElement("select");
      list.setAttribute("aria-label", "Select turf");
      list.style.width = "100%";
      for (const t of turfs) {
        const opt = document.createElement("option");
        opt.value = t.id;
        opt.textContent = t.name;
        list.append(opt);
      }
      list.value = selected;
      list.onchange = () => {
        selected = list.value;
        selectedRacket = "";
        ringIndex = 0;
        mode = "";
        render();
        ui();
      };
      panel.append(list);
      button("Add turf / label", () => {
        const t: Turf = {
          id: crypto.randomUUID(),
          name: "New turf",
          family: "",
          label: xy(map.getCenter()),
          border: [],
          colour: "#35b879",
          opacity: 0.3,
        };
        turfs.push(t);
        selected = t.id;
        selectedRacket = "";
        ringIndex = 0;
        mode = "label";
        changed();
        render();
        ui();
        msg("Click the map to place the label, or drag it.");
      });
      const t = current();
      if (t) {
        if (ringIndex >= ringsOf(t).length) ringIndex = 0;
        field("Name", "text", t.name, (v) => {
          if (v.trim()) {
            t.name = v.trim();
            changed();
            render();
            ui();
          }
        });
        field("Family", "text", t.family, (v) => {
          if (!t.family && v.trim()) {
            if (!t.opacity) t.opacity = 0.3;
            if (t.colour.toLowerCase() === "#ffffff") t.colour = "#35b879";
          }
          t.family = v.trim();
          if (t.emblem && t.family) t.emblem.displayName = t.family;
          ui();
          changed();
          render();
        });
        if (t.family) {
          button("Remove family", () => {
            t.family = "";
            delete t.emblem;
            changed();
            render();
            ui();
          });
        }
        const dispute = button(t.disputed ? "Resolve dispute" : "Mark disputed", () => {
          t.disputed = !t.disputed;
          changed();
          render();
          ui();
        });
        dispute.setAttribute("aria-pressed", String(!!t.disputed));
        field("Colour", "color", t.colour, (v) => {
          t.colour = v;
          changed();
          render();
        });
        field("Opacity", "range", String(Math.min(0.85, t.opacity)), (v) => {
          t.opacity = Number(v);
          changed();
        });
        const upload = document.createElement("input");
        upload.type = "file";
        upload.accept = "image/png,image/jpeg,image/webp";
        upload.hidden = true;
        panel.append(upload);
        button(t.emblem ? "Replace emblem" : "Upload emblem", () => upload.click());
        upload.onchange = async () => {
          const file = upload.files?.[0];
          if (!file || busy) return;
          upload.value = "";
          busy = true;
          try {
            const image = await prepareEmblem(file);
            if (!token || current() !== t) return;
            t.emblem = t.emblem
              ? { ...t.emblem, image, cutout: false }
              : {
                  image,
                  displayName: t.family || undefined,
                  position: [t.label[0], t.label[1] - 5],
                  size: 7,
                  opacity: 0.9,
                  cutout: false,
                };
            mode = "";
            showDistricts = true;
            changed();
            render();
            ui();
            msg("Drag the emblem to position it, then publish.");
          } catch (err) {
            msg(err instanceof Error ? err.message : "Image failed to load");
          } finally {
            busy = false;
          }
        };
        const crest = t.emblem;
        if (crest) {
          field("Emblem family (display only)", "text", crest.displayName || "", (v) => {
            crest.displayName = v.trim();
            changed();
            render();
          });
          const size = field("Emblem size", "range", String(crest.size), (v) => {
            crest.size = Number(v);
            scaleEmblems();
            changed();
          });
          Object.assign(size, { min: "1", max: "32", step: "0.5", value: String(crest.size) });
          const alpha = field("Emblem opacity", "range", String(crest.opacity), (v) => {
            crest.opacity = Number(v);
            scaleEmblems();
            changed();
          });
          Object.assign(alpha, { min: "0.05", max: "1", value: String(crest.opacity) });
          button(crest.cutout ? "Restore white background" : "Remove white background", () => {
            crest.cutout = !crest.cutout;
            changed();
            render();
            ui();
          });
          button("Remove emblem", () => {
            delete t.emblem;
            changed();
            render();
            ui();
          });
        }
        const rack = document.createElement("fieldset");
        rack.style.cssText = "border:1px solid #526277;margin:12px 0 4px;padding:8px";
        const heading = document.createElement("legend");
        heading.textContent = "Rackets in " + t.name;
        rack.append(heading);
        panel.append(rack);
        const end = panel.children.length;
        const rackSelect = document.createElement("select");
        rackSelect.setAttribute("aria-label", "Select racket");
        rackSelect.style.width = "100%";
        for (const r of [{ id: "", name: "New racket" }, ...(t.rackets ?? [])]) {
          const opt = document.createElement("option");
          opt.value = r.id;
          opt.textContent = r.name;
          rackSelect.append(opt);
        }
        rackSelect.value = (t.rackets ?? []).some((r) => r.id === selectedRacket) ? selectedRacket : "";
        rackSelect.onchange = () => {
          selectedRacket = rackSelect.value;
          mode = "";
          render();
          ui();
        };
        rack.append(rackSelect);
        const existing = t.rackets?.find((r) => r.id === rackSelect.value);
        const name = field("Racket name", "text", existing?.name ?? "", () => {});
        const business = field("Business type", "text", existing?.business ?? "", () => {});
        const family = field("Owning family", "text", existing?.family ?? t.family, () => {});
        button(existing ? "Save racket details" : "Place racket pin", () => {
          if (!token || !name.value.trim() || !business.value.trim()) {
            msg("Enter a racket name and business type.");
            return;
          }
          const record = {
            id: existing?.id ?? crypto.randomUUID(),
            name: name.value.trim(),
            business: business.value.trim(),
            family: family.value.trim(),
          };
          if (existing) {
            Object.assign(existing, record);
            changed();
            render();
            ui();
          } else {
            racketDraft = record;
            mode = "racket";
            showDistricts = true;
            render();
            msg("Click inside " + t.name + " to place the racket.");
          }
        });
        if (existing) {
          button("Move racket", () => {
            racketDraft = existing;
            mode = "racket";
            msg("Click inside " + t.name + " to move the racket.");
          });
          button("Remove racket", () => {
            t.rackets = t.rackets?.filter((r) => r.id !== existing.id);
            selectedRacket = "";
            mode = "";
            changed();
            render();
            ui();
          });
        }
        // Move the common editor inputs into the racket fieldset.
        for (const el of Array.from(panel.children).slice(end)) rack.append(el);
        if (t.extraBorders?.length) {
          const pick = document.createElement("select");
          pick.setAttribute("aria-label", "Select border part");
          ringsOf(t).forEach((_, i) => {
            const opt = document.createElement("option");
            opt.value = String(i);
            opt.textContent = "Border part " + (i + 1);
            pick.append(opt);
          });
          pick.value = String(ringIndex);
          pick.onchange = () => {
            ringIndex = Number(pick.value);
            render();
          };
          panel.append(pick);
        }
        button("Place label", () => {
          mode = "label";
          msg("Click the map to move the label.");
        });
        button("Draw / add vertices", () => {
          mode = "border";
          msg("Click map for each vertex. Drag points to edit; double-click a point to remove.");
        });
        button("Finish border", () => {
          if ((ringsOf(t)[ringIndex] ?? t.border).length < 3) {
            msg("At least 3 vertices needed.");
            return;
          }
          mode = "";
          msg("Border ready. Drag vertices to refine.");
        });
        button("Undo vertex", () => {
          (ringsOf(t)[ringIndex] ?? t.border).pop();
          changed();
          render();
        });
        button("Clear border", () => {
          if (confirm("Clear this turf's border?")) {
            if (ringIndex) {
              t.extraBorders?.splice(ringIndex - 1, 1);
              ringIndex = 0;
            } else t.border = [];
            changed();
            render();
          }
        });
        button("Delete turf", () => {
          if (confirm("Delete " + t.name + "?")) {
            turfs = turfs.filter((a) => a.id !== t.id);
            selected = turfs[0]?.id || "";
            selectedRacket = "";
            ringIndex = 0;
            mode = "";
            changed();
            render();
            ui();
          }
        });
      }
      button("Publish changes", () => {
        void publish();
      });
      button("Export draft", () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(turfs, null, 2)], { type: "application/json" }));
        a.download = "lcn-turfs.json";
        a.click();
        URL.revokeObjectURL(a.href);
      });
      button("Lock editor", () => {
        if (dirty && !confirm("Discard unpublished changes?")) return;
        token = "";
        mode = "";
        location.reload();
      });
    }
    panel.append(status);
  }
  if (!embed && editorRequested) {
    map.getContainer().append(panel);
    ui();
  }
  void fetch(import.meta.env.BASE_URL + "data/lcn-turfs.json", { cache: "no-store" })
    .then(async (r) => {
      if (!r.ok) throw new Error("Could not load districts");
      if (!token) {
        const data = parse(await r.json());
        if (!token) {
          turfs = data;
          render();
        }
      }
    })
    .catch(() => {
      if (!token) directory?.failed();
      msg("Could not load published turf data.");
    });
  return {
    setLabelsVisible(show: boolean) {
      if (visible !== show) {
        visible = show;
        render();
      }
    },
    handleClick(p: LngLat) {
      const t = current();
      if (!showDistricts || !token || !t || !mode) return false;
      if (mode === "racket") {
        if (!racketDraft) return false;
        const pos = xy(p);
        if (!inside(t, pos)) {
          msg("Choose a point inside " + t.name + ".");
          return true;
        }
        const r = { ...racketDraft, position: pos };
        t.rackets = [...(t.rackets ?? []).filter((x) => x.id !== r.id), r];
        selectedRacket = r.id;
        racketDraft = undefined;
        mode = "";
        changed();
        render();
        ui();
        return true;
      }
      if (mode === "label") {
        t.label = xy(p);
        mode = "";
      } else {
        (ringsOf(t)[ringIndex] ?? t.border).push(xy(p));
      }
      changed();
      render();
      return true;
    },
  };
}
