import { Marker, type Map as GLMap, type GeoJSONSource, type LngLat } from "maplibre-gl";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { difference, union } from "polyclip-ts";

const closedRing = (ring: XY[]) => [...ring, ring[0]] as XY[];
function polygonParts(result: XY[][][]) {
  return result.map((poly) => poly[0]?.slice(0, -1) ?? []).filter((ring) => ring.length >= 3);
}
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
  [425.8968093647568, 464.25009618070635],
];
const cityNorth: XY[] = [
  [425.8968093647568, 464.25009618070635],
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
  [395.3, 493.6],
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
const kellyCity: XY[] = [
  [425.8968093647568, 464.25009618070635],
  [421.75, 465.5],
  [420.7, 474],
  [417, 481],
  [415.9, 486],
  [418, 493],
  [411.6, 496.8],
  [405.6, 495.3],
  [397.4, 494.3],
  [395.3, 493.6],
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
// Divide Kelly along one shared edge; split the adjoining county edges at its endpoints.
function splitKellyEdges(north: XY[], south: XY[]) {
  function splitAtX(points: XY[]): [XY[], XY[]] {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      if (b[0] === 365 && i < points.length - 1) return [points.slice(0, i + 1), points.slice(i)];
      if ((a[0] - 365) * (b[0] - 365) < 0) {
        const p: XY = [365, a[1] + ((b[1] - a[1]) * (365 - a[0])) / (b[0] - a[0])];
        return [
          [...points.slice(0, i), p],
          [p, ...points.slice(i)],
        ];
      }
    }
    throw new Error("Kelly split does not meet county boundaries");
  }
  const [westNorth, eastNorth] = splitAtX(north);
  const [eastSouth, westSouth] = splitAtX(south);
  return {
    northWest: westNorth,
    kellyNorthEast: eastNorth,
    southWest: eastSouth,
    kellySouthWest: westSouth,
    kellyDivider: [westNorth[westNorth.length - 1], eastSouth[eastSouth.length - 1]] as XY[],
  };
}
const countyDefaults = {
  northEast,
  inland,
  kellyCity,
  cityNorth,
  cityWest,
  lummoxCoast,
  kellyCoast,
  leonardCoast,
  viceCoast,
  marianaCoast,
  ...splitKellyEdges(northWest, southWest),
};
type CountyEdge = keyof typeof countyDefaults;
type CountyEdges = Record<CountyEdge, XY[]>;
const countyKeys = Object.keys(countyDefaults) as CountyEdge[];
const countyEdgeNames: Record<CountyEdge, string> = {
  northWest: "West Kelly / Lummox",
  kellyNorthEast: "East Kelly / Lummox",
  kellyDivider: "West Kelly / East Kelly",
  northEast: "Lummox / Leonard",
  inland: "Kelly / Leonard",
  kellyCity: "Kelly / Vice-Dale",
  southWest: "East Kelly / Mariana",
  kellySouthWest: "West Kelly / Mariana",
  cityNorth: "Leonard / Vice-Dale",
  cityWest: "Mariana / Vice-Dale",
  lummoxCoast: "Lummox outer boundary",
  kellyCoast: "Kelly outer boundary",
  leonardCoast: "Leonard outer boundary",
  viceCoast: "Vice-Dale outer boundary",
  marianaCoast: "Mariana outer boundary",
};
const samePoint = (a: XY, b: XY) => a[0] === b[0] && a[1] === b[1];
const cloneEdges = (e: CountyEdges): CountyEdges => structuredClone(e);
function moveCountyNode(e: CountyEdges, key: CountyEdge, i: number, p: XY): CountyEdges {
  const next = cloneEdges(e),
    old = e[key][i];
  next[key][i] = p;
  // Moving a junction moves every edge ending there, not just the selected county.
  if (i === 0 || i === e[key].length - 1) {
    for (const k of countyKeys) {
      for (const j of [0, e[k].length - 1]) if (samePoint(e[k][j], old)) next[k][j] = p;
    }
  }
  return next;
}
function buildCounties(e: CountyEdges): { name: string; label: XY; ring: XY[] }[] {
  return [
    {
      name: "Lummox County",
      label: [401, 274],
      ring: joinEdges(e.northWest, e.kellyNorthEast, e.northEast, e.lummoxCoast),
    },
    {
      name: "West Kelly County",
      label: [296, 450],
      ring: joinEdges(e.northWest, e.kellyDivider, e.kellySouthWest, e.kellyCoast),
    },
    {
      name: "East Kelly County",
      label: [397, 409],
      ring: joinEdges(e.kellyNorthEast, e.inland, e.kellyCity, e.southWest, reversed(e.kellyDivider)),
    },
    {
      name: "Leonard County",
      label: [479, 350],
      ring: joinEdges(e.northEast, e.leonardCoast, reversed(e.cityNorth), reversed(e.inland)),
    },
    {
      name: "Vice-Dale County",
      label: [503, 506],
      ring: joinEdges(e.cityNorth, e.viceCoast, reversed(e.cityWest), reversed(e.kellyCity)),
    },
    {
      name: "Mariana County",
      label: [376, 612],
      ring: joinEdges(reversed(e.kellySouthWest), reversed(e.southWest), e.cityWest, e.marianaCoast),
    },
  ];
}
// Kelly remains a single public county, with two internal ownership areas.
function displayCounties(e: CountyEdges) {
  return buildCounties(e).flatMap((c) =>
    c.name === "West Kelly County"
      ? [
          {
            name: "Kelly County",
            label: [357, 404] as XY,
            ring: joinEdges(
              e.northWest,
              e.kellyNorthEast,
              e.inland,
              e.kellyCity,
              e.southWest,
              e.kellySouthWest,
              e.kellyCoast,
            ),
          },
        ]
      : c.name === "East Kelly County"
        ? []
        : [c],
  );
}
const defaultCounties = buildCounties(countyDefaults);

function validCountyEdges(e: CountyEdges): boolean {
  const eps = 1e-7;
  const cross = (a: XY, b: XY, c: XY) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const on = (a: XY, b: XY, p: XY) =>
    Math.abs(cross(a, b, p)) < eps &&
    p[0] >= Math.min(a[0], b[0]) - eps &&
    p[0] <= Math.max(a[0], b[0]) + eps &&
    p[1] >= Math.min(a[1], b[1]) - eps &&
    p[1] <= Math.max(a[1], b[1]) + eps;
  if (
    !countyKeys.every(
      (k) =>
        Array.isArray(e[k]) &&
        e[k].length >= 2 &&
        e[k].length <= 512 &&
        e[k].every((p) => point(p) && p.every((v) => v >= 0 && v <= 1024)),
    )
  )
    return false;
  const ends = countyKeys.flatMap((k) =>
    [0, 1].map((n) => ({
      old: countyDefaults[k][n ? countyDefaults[k].length - 1 : 0],
      now: e[k][n ? e[k].length - 1 : 0],
    })),
  );
  for (let i = 0; i < ends.length; i++)
    for (let j = 0; j < i; j++) {
      if (samePoint(ends[i].old, ends[j].old) !== samePoint(ends[i].now, ends[j].now)) return false;
    }
  const segs = countyKeys.flatMap((k) => e[k].slice(1).map((b, i) => ({ k, i, a: e[k][i], b })));
  for (let i = 0; i < segs.length; i++) {
    const x = segs[i];
    if (Math.hypot(x.a[0] - x.b[0], x.a[1] - x.b[1]) < 0.001) return false;
    for (let j = 0; j < i; j++) {
      const y = segs[j];
      const common = [x.a, x.b].find((p) => samePoint(p, y.a) || samePoint(p, y.b));
      if (common) {
        const adjacent = x.k === y.k && Math.abs(x.i - y.i) === 1;
        const endpoint = (z: typeof x) => samePoint(common, e[z.k][0]) || samePoint(common, e[z.k][e[z.k].length - 1]);
        if (!adjacent && !(x.k !== y.k && endpoint(x) && endpoint(y))) return false;
        const a = samePoint(common, x.a) ? x.b : x.a,
          b = samePoint(common, y.a) ? y.b : y.a;
        if (
          Math.abs(cross(common, a, b)) < eps &&
          (a[0] - common[0]) * (b[0] - common[0]) + (a[1] - common[1]) * (b[1] - common[1]) > 0
        )
          return false;
      } else if (
        (cross(x.a, x.b, y.a) * cross(x.a, x.b, y.b) < 0 && cross(y.a, y.b, x.a) * cross(y.a, y.b, x.b) < 0) ||
        on(x.a, x.b, y.a) ||
        on(x.a, x.b, y.b) ||
        on(y.a, y.b, x.a) ||
        on(y.a, y.b, x.b)
      )
        return false;
    }
  }
  const area = (r: XY[]) => r.slice(1).reduce((n, p, i) => n + r[i][0] * p[1] - p[0] * r[i][1], 0);
  return buildCounties(e).every(
    (c, i) =>
      samePoint(c.ring[0], c.ring[c.ring.length - 1]) &&
      Math.abs(area(c.ring)) > 1 &&
      Math.sign(area(c.ring)) === Math.sign(area(defaultCounties[i].ring)),
  );
}
// Keep the existing array format; the first turf carries optional shared county geometry.
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const isXY = (value: unknown): value is XY =>
  Array.isArray(value) && value.length === 2 && value.every((n) => typeof n === "number" && Number.isFinite(n));
const isXYList = (value: unknown): value is XY[] => Array.isArray(value) && value.every(isXY);

function readCountyEdges(value: unknown): CountyEdges {
  if (!Array.isArray(value)) throw new Error("Invalid turf data");
  const list: unknown[] = value;
  const holder = list.find((t): t is Record<string, unknown> => isRecord(t) && t.countyEdges !== undefined);
  const raw = holder?.countyEdges;
  if (raw === undefined) return cloneEdges(countyDefaults);
  if (!isRecord(raw)) throw new Error("Invalid county boundaries");
  // Migrate the previous four-way junction to two shared, gap-free junctions.
  if (!raw.kellyCity) {
    const legacy = raw as CountyEdges;
    const north = legacy.inland?.[legacy.inland.length - 1];
    const sw = legacy.southWest?.findIndex((p) => samePoint(p, southWest[0]));
    const cw = legacy.cityWest?.findIndex((p) => samePoint(p, cityWest[1]));
    if (north && sw !== undefined && sw >= 0 && cw !== undefined && cw >= 0) {
      const migrated: CountyEdges = {
        ...legacy,
        kellyCity: [north, ...kellyCity.slice(1, -1), legacy.southWest[sw]],
        southWest: legacy.southWest.slice(sw),
        cityWest: [legacy.southWest[sw], ...legacy.cityWest.slice(cw)],
      };
      const split = { ...migrated, ...splitKellyEdges(migrated.northWest, migrated.southWest) };
      if (validCountyEdges(split)) return cloneEdges(split);
    }
    throw new Error("Invalid legacy county boundaries");
  }
  if (!raw.kellyDivider) {
    if (!isXYList(raw.northWest) || !isXYList(raw.southWest)) throw new Error("Invalid county boundaries");
    const split = { ...raw, ...splitKellyEdges(raw.northWest, raw.southWest) };
    if (!validCountyEdges(split as CountyEdges)) throw new Error("Invalid county boundaries");
    return cloneEdges(split as CountyEdges);
  }
  if (!validCountyEdges(raw as CountyEdges)) throw new Error("Invalid county boundaries");
  return cloneEdges(raw as CountyEdges);
}

type Emblem = { displayName?: string; image: string; position: XY; size: number; opacity: number; cutout: boolean };
type Racket = { id: string; name: string; business: string; family: string; position: XY; description?: string; photo?: string };
type HistoryEntry = { at: string; family: string; note: string };
type Turf = {
  extraBorders?: XY[][];
  rackets?: Racket[];
  emblem?: Emblem;
  disputed?: boolean;
  restricted?: boolean;
  sharedFamilies?: string[];
  headquarters?: XY;
  history?: HistoryEntry[];
  id: string;
  name: string;
  family: string;
  label: XY;
  border: XY[];
  colour: string;
  opacity: number;
};
// Communal island reservations use stable district IDs and are not family claims.
const communalTerritories: Record<string, { label: string; short: string; colour: string; rule: string } | undefined> = {
  "lcn-leaf-links": { label: "Blessed Families Only", short: "Blessed Only", colour: "#c8a54a", rule: "Reserved for officially blessed families. No individual family may claim this island." },
  "lcn-starfish-island": { label: "LCN Council Territory", short: "LCN Council", colour: "#24c6c7", rule: "Neutral LCN Council ground for meetings, negotiations and official community business. No individual family may claim this island." },
};
const communal = (t: Pick<Turf, "id">) => communalTerritories[t.id];
const restrictionLabel = (t: Turf) => communal(t)?.label ?? "Restricted";
const owner = "MafiaCommunity";
const onLiveSite = location.hostname === "mafiacommunity.github.io" && !location.pathname.includes("/pr-preview/");
const editorBranch = onLiveSite ? "main" : "lcn-map-v2";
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
    !(
      (e.image.length <= 200000 && /^data:image\/(png|webp);base64,[A-Za-z0-9+/]+=*$/.test(e.image)) ||
      /^crests\/[a-z0-9-]+\.png$/.test(e.image)
    ) ||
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
      description: typeof r.description === "string" ? r.description.trim().slice(0, 500) : undefined,
      photo: typeof r.photo === "string" && r.photo.length <= 40000 && ["data:image/webp;base64,", "data:image/jpeg;base64,", "data:image/png;base64,"].some((prefix) => r.photo!.startsWith(prefix)) ? r.photo : undefined,
    };
  });
}
const ringsOf = (t: Turf) => [t.border, ...(t.extraBorders ?? [])];
function ringInside(ring: XY[], p: XY) {
  let yes = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]];
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) yes = !yes;
  }
  return yes;
}
function ringArea(ring: XY[]) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
    sum += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return Math.abs(sum) / 2;
}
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
const isCounty = (t: Turf) => defaultCounties.some((c) => c.name === t.name);
const isKellyHalf = (t: Turf) => t.name === "West Kelly County" || t.name === "East Kelly County";
const turfDisplayName = (t: Turf) =>
  t.name === "West Kelly County" ? "Port Gellhorn" : t.name === "East Kelly County" ? "Ambrosia" : t.name;
function kellyClaimForDistrict(data: Turf[], t: Turf) {
  const half = t.name === "Port Gellhorn" ? "West Kelly County" : t.name === "Ambrosia" ? "East Kelly County" : "";
  return half && t.family.trim()
    ? data.find((c) => c.name === half && c.family.trim().toLowerCase() === t.family.trim().toLowerCase())
    : undefined;
}
// A district held by the same family as its enclosing county inherits the county claim.
// Include points on shared borders, so the district fill does not stack over the county fill.
function enclosingClaim(data: Turf[], t: Turf) {
  if (isCounty(t) || !t.family.trim()) return undefined;
  return data.find((c) => {
    if (!isCounty(c) || c.family.trim().toLowerCase() !== t.family.trim().toLowerCase()) return false;
    return ringsOf(t)
      .flat()
      .every(
        (p) =>
          inside(c, p) ||
          ringsOf(c).some((ring) =>
            ring.some((a, i) => {
              const b = ring[(i + 1) % ring.length];
              const cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
              return (
                Math.abs(cross) < 1e-7 &&
                p[0] >= Math.min(a[0], b[0]) - 1e-7 &&
                p[0] <= Math.max(a[0], b[0]) + 1e-7 &&
                p[1] >= Math.min(a[1], b[1]) - 1e-7 &&
                p[1] <= Math.max(a[1], b[1]) + 1e-7
              );
            }),
          ),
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
    const reservation = communalTerritories[t.id];
    return {
      ...(t.emblem === undefined ? {} : { emblem: readEmblem(t.emblem) }),
      ...(t.extraBorders === undefined ? {} : { extraBorders: t.extraBorders as XY[][] }),
      rackets: readRackets(t.rackets),
      disputed: t.disputed === true,
      ...(t.restricted === true || reservation ? { restricted: true } : {}),
      ...(!reservation && Array.isArray(t.sharedFamilies) && t.sharedFamilies.every((name) => typeof name === "string")
        ? { sharedFamilies: t.sharedFamilies.map((name) => name.trim()).filter(Boolean) }
        : {}),
      ...(point(t.headquarters) ? { headquarters: t.headquarters } : {}),
      ...(Array.isArray(t.history) &&
      t.history.every(
        (entry) =>
          entry &&
          typeof entry === "object" &&
          typeof (entry as HistoryEntry).at === "string" &&
          typeof (entry as HistoryEntry).family === "string" &&
          typeof (entry as HistoryEntry).note === "string",
      )
        ? { history: t.history as HistoryEntry[] }
        : {}),
      id: t.id,
      name: t.name,
      family: t.restricted === true || reservation ? "" : t.family,
      label: t.label,
      border: t.border,
      colour: reservation?.colour ?? t.colour,
      opacity: reservation ? 0.4 : t.opacity,
    };
  });
}
type DirectoryActions = {
  focus: (places: Turf[]) => void;
  profile: (family: string) => void;
  racket: (t: Turf, racket: Racket) => void;
};
// Use the same district records for the sidebar, markers and authenticated editor.
type ListedFamily = { name: string; crest?: string };
const crestUrl = (image: string) => (image.startsWith("data:") ? image : import.meta.env.BASE_URL + image);
function createDirectory(side: HTMLElement, actions: DirectoryActions, layers: HTMLDetailsElement, openCredits: () => void) {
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
  const search = node("input", side, "", "lcn-search");
  search.type = "search";
  search.placeholder = "Search families, districts, rackets";
  search.setAttribute("aria-label", "Search families, districts, rackets");
  const scroll = node("div", side, "", "lcn-scroll");
  function section(title: string, caption: string, open: boolean) {
    const group = node("details", scroll);
    group.open = open;
    const summary = node("summary", group, title);
    const count = node("span", summary, "–");
    if (caption) node("small", group, caption);
    const list = node("div", group);
    return { group, list, count };
  }
  const families = section("Crime Families", "", false);
  const districts = section("District Registry", "", false);
  let registryMode: "taken" | "untaken" = "taken";
  const rackets = section("Racket Registry", "", false);
  const overview = section("Community Overview", "", false);
  const overviewGrid = node("div", overview.list, "", "lcn-overview");
  layers.open = false;
  layers.classList.remove("maplibregl-ctrl");
  scroll.append(layers);
  const community = section("Community Links", "", false);
  community.count.remove();
  community.list.classList.add("lcn-community-links");
  const communityLink = (label: string, hint: string, href: string) => {
    const anchor = node("a", community.list, label, "lcn-community-link");
    anchor.href = href;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    node("small", anchor, hint);
  };
  communityLink("Official LCN Website", "Community rules, Mafia Bible and registered families", "https://gtamafiacommunitylcn.weebly.com/");
  communityLink("Official LCN Discord", "Establish your family and apply for territory", "https://discord.gg/vFAKKGrSB");
  const creditsButton = node("button", community.list, "Map Credits & Licences", "lcn-community-link");
  creditsButton.type = "button";
  creditsButton.onclick = openCredits;
  const groups = [families.group, districts.group, rackets.group, overview.group, layers, community.group];
  for (const group of groups) {
    group.ontoggle = () => {
      if (!group.open) return;
      for (const other of groups) if (other !== group) other.open = false;
    };
  }
  let active = "";
  let signature = "";
  let previous: Turf[] | undefined;
  let latest: Turf[] = [];
  let listedFamilies: ListedFamily[] = [];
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
  function familyCount(data: Turf[], t: Turf) {
    const names = new Set<string>();
    if (t.family.trim()) names.add(t.family.trim().toLowerCase());
    for (const racket of t.rackets ?? []) if (racket.family.trim()) names.add(racket.family.trim().toLowerCase());
    if (isCounty(t)) {
      for (const district of data) {
        if (district.id === t.id || isCounty(district) || !district.family.trim()) continue;
        if (inside(t, district.label)) names.add(district.family.trim().toLowerCase());
      }
    }
    return names.size;
  }
  function matches(text: string) {
    const query = search.value.trim().toLowerCase();
    return !query || text.toLowerCase().includes(query);
  }
  function update(data: Turf[]) {
    latest = data;
    const key =
      search.value + registryMode +
      JSON.stringify(
        data.map((t) => [
          t.id,
          t.name,
          t.colour,
          t.family,
          t.disputed,
          t.restricted,
          t.sharedFamilies,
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
    overview.list.replaceChildren(overviewGrid);
    overviewGrid.replaceChildren();
    districts.list.replaceChildren();
    families.list.replaceChildren();
    rackets.list.replaceChildren();
    const racketTotal = sorted.reduce((n, t) => n + (t.rackets?.length ?? 0), 0);
    rackets.count.textContent = String(racketTotal);
    const registryOwners = (t: Turf) => [t.family.trim(), ...(t.sharedFamilies ?? [])].filter(Boolean);
    const claimable = sorted.filter((t) => !isCounty(t) && t.id !== "lcn-south-vice-dale-county" && !t.restricted && !communal(t));
    const taken = claimable.filter((t) => registryOwners(t).length > 0);
    const untaken = claimable.filter((t) => !registryOwners(t).length && !t.disputed);
    districts.count.textContent = String(taken.length + untaken.length);
    const filters = node("div", districts.list, "", "lcn-registry-filters");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "District ownership filters");
    for (const key of ["taken", "untaken"] as const) {
      const label = key === "taken" ? "Taken" : "Untaken";
      const count = key === "taken" ? taken.length : untaken.length;
      const filter = node("button", filters, label + " (" + count + ")");
      filter.type = "button";
      filter.setAttribute("aria-pressed", String(registryMode === key));
      filter.onclick = () => {
        if (registryMode === key) return;
        registryMode = key;
        update(data);
        districts.list.querySelector<HTMLButtonElement>('.lcn-registry-filters [aria-pressed="true"]')?.focus();
      };
    }
    const registryList = node("div", districts.list, "", "lcn-registry-list");
    const included = new Set((registryMode === "taken" ? taken : untaken).map((t) => t.id));
    function choose(places: Turf[]) {
      active = places[0]?.id ?? "";
      for (const el of scroll.querySelectorAll<HTMLElement>("[data-turf]"))
        el.setAttribute("aria-current", String(places.some((t) => t.id === el.dataset.turf)));
      actions.focus(places);
    }
    for (const listed of listedFamilies) family(listed.name);
    for (const t of sorted) {
      const ownerName = t.family.trim();
      const featured = t.emblem?.displayName;
      if (ownerName && !enclosingClaim(data, t) && !kellyClaimForDistrict(data, t)) family(ownerName).held.push(t);
      if (featured && featured.toLowerCase() !== ownerName.toLowerCase()) family(featured).featured.push(t);
      const owners = registryOwners(t);
      const hint = owners.length ? owners.join(" · ") : "Available";
      if (included.has(t.id) && matches(t.name + " " + hint)) {
        const entry = row(registryList, t.name, owners.length ? t.colour : "#6d7c74", familyCount(data, t), hint, () => choose([t]));
        entry.classList.add("lcn-registry-row");
        entry.dataset.turf = t.id;
        entry.setAttribute("aria-current", String(t.id === active));
      }
    }
    if (!registryList.childElementCount) node("p", registryList, "No " + registryMode + " districts match.");
    const claimedDistricts = sorted.filter((t) => !isCounty(t) && !t.restricted && t.family.trim()).length;
    overview.count.textContent = String(roster.size);
    const stats: [string, string][] = [
      ["Crime families", String(roster.size)],
      ["Districts claimed", String(claimedDistricts)],
      ["Unclaimed", String(sorted.filter((t) => !isCounty(t) && !t.restricted && !t.family.trim()).length)],
      ["Reserved", String(sorted.filter((t) => communal(t)).length)],
      ["Restricted", String(sorted.filter((t) => t.restricted && !communal(t)).length)],
      ["Disputed", String(sorted.filter((t) => t.disputed).length)],
      ["Shared", String(sorted.filter((t) => (t.sharedFamilies?.length ?? 0) > 0).length)],
      ["Rackets", String(racketTotal)],
    ];
    for (const [label, value] of stats) {
      const cell = node("div", overviewGrid);
      node("span", cell, label);
      node("b", cell, value);
    }
    const ownership = node("div", overview.list, "", "lcn-ownership");
    node("p", ownership, "Family territory ownership", "lcn-racket-group");
    for (const f of [...roster.values()].sort((a, b) => a.name.localeCompare(b.name, "en"))) {
      const held = f.held.map((t) => t.name).join(", ") || "No territory assigned";
      if (!matches(f.name + " " + held)) continue;
      node("p", ownership, f.name + " · " + held);
    }
    families.count.textContent = String(roster.size);
    if (!roster.size) node("p", families.list, "No families listed yet.");
    for (const f of [...roster.values()].sort((a, b) => a.name.localeCompare(b.name, "en"))) {
      const places = [...f.held, ...f.featured];
      const hint =
        places.map((t) => turfDisplayName(t) + (f.featured.includes(t) ? " · Emblem only" : "")).join(", ") ||
        "No territory assigned";
      if (!matches(f.name + " " + hint)) continue;
      const familyRow = node("div", families.list, "", "lcn-family-row");
      const entry = row(familyRow, f.name, places[0]?.colour || "#39d882", f.held.length, hint, () => {
        if (f.held.length) choose(f.held);
        else actions.profile(f.name);
      });
      const listedCrest = listedFamilies.find((item) => item.name.toLowerCase() === f.name.toLowerCase())?.crest;
      const crestImage = places.find((t) => t.emblem)?.emblem?.image || listedCrest;
      const icon = document.createElement(crestImage ? "img" : "span");
      icon.className = "lcn-family-crest";
      if (icon instanceof HTMLImageElement && crestImage) {
        icon.src = crestUrl(crestImage);
        icon.alt = "";
      } else {
        icon.textContent = f.name.charAt(0).toUpperCase();
        icon.title = "Official crest pending";
      }
      entry.firstElementChild?.replaceWith(icon);
      const profile = node("button", familyRow, "Profile", "lcn-profile");
      profile.type = "button";
      profile.setAttribute("aria-label", f.name + " profile");
      profile.onclick = () => actions.profile(f.name);
    }
    if (roster.size && !families.list.querySelector(".lcn-row"))
      node("p", families.list, "No families match this search.");
    if (!racketTotal) node("p", rackets.list, "No rackets recorded.");
    else {
      for (const t of sorted) {
        if (isKellyHalf(t) && !t.rackets?.length) continue;
        const owned = t.rackets ?? [];
        if (!owned.length) continue;
        const heading = turfDisplayName(t) + " · " + owned.length;
        if (!matches(heading + " " + owned.map((r) => r.name + " " + r.business + " " + r.family).join(" "))) continue;
        node("p", rackets.list, heading, "lcn-racket-group");
        for (const racket of owned) {
          const entry = row(
            rackets.list,
            racket.name,
            t.colour,
            1,
            racket.business + " · " + (racket.family || "Unassigned"),
            () => actions.racket(t, racket),
          );
          entry.dataset.turf = t.id;
        }
      }
      if (!rackets.list.childElementCount) node("p", rackets.list, "No rackets match this search.");
    }
  }
  search.oninput = () => {
    signature = "";
    if (latest.length) update(latest);
    if (!search.value.trim()) return;
    const matchesList = [families, districts, rackets].filter((group) => group.list.querySelector(".lcn-row"));
    const target = matchesList.find((group) => group.group.open) ?? matchesList[0];
    if (target) for (const group of groups) group.open = group === target.group;

  };
  return {
    update,
    setFamilies(families: ListedFamily[]) {
      listedFamilies = families;
      signature = "";
      if (latest.length) update(latest);
    },
    failed() {
      state.textContent = "Unavailable";
    },
  };
}

export function createTurfEditor(map: GLMap, embed: boolean) {
  let listedFamilies: ListedFamily[] = [];
  let turfs: Turf[] = [],
    selected = "",
    selectedRacket = "",
    highlight: string[] = [],
    ringIndex = 0,
    racketDraft: Omit<Racket, "position"> | undefined,
    token = "",
    sha: string | undefined;
  let mode: "label" | "border" | "racket" | "split" | "hq" | "" = "",
    splitDraft: XY[] = [],
    undoStack: string[] = [],
    redoStack: string[] = [],
    draftBackup = "",
    previewingPublished = false,
    visible = true,
    showDistricts = true,
    showCounties = true,
    showTerritories = true,
    showDistrictBorders = true,
    showCrests = false,
    showDistrictNames = true,
    showRackets = true,
    showHeadquarters = false,
    showDisputed = false,
    showCouncil = true,
    dirty = false,
    busy = false;
  let countyEdges = cloneEdges(countyDefaults);
  let counties = buildCounties(countyEdges);
  let countyMode = false,
    countyEdge: CountyEdge = "inland",
    countyPoint = -1,
    countyAdd = false;
  const countyUndo: CountyEdges[] = [];
  let editorMinimized = false;
  let marks: Marker[] = [];
  // Fit public labels in screen space without altering saved, draggable editor anchors.
  type LabelBox = [number, number, number, number];
  const fittedLabels: { turf: Turf; marker: Marker; el: HTMLElement; span: HTMLElement }[] = [];
  const intersectsBox = (a: LabelBox, b: LabelBox) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const edgeHitsBox = (a: XY, b: XY, box: LabelBox) => {
    let lo = 0, hi = 1;
    for (let axis = 0; axis < 2; axis++) {
      const d = b[axis] - a[axis];
      if (Math.abs(d) < 1e-9) {
        if (a[axis] < box[axis] || a[axis] > box[axis + 2]) return false;
      } else {
        const u = (box[axis] - a[axis]) / d, v = (box[axis + 2] - a[axis]) / d;
        lo = Math.max(lo, Math.min(u, v));
        hi = Math.min(hi, Math.max(u, v));
        if (lo > hi) return false;
      }
    }
    return true;
  };
  const boxInside = (ring: XY[], box: LabelBox) => {
    const corners: XY[] = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]];
    return corners.every((p) => ringInside(ring, p)) &&
      !ring.some((p, i) => edgeHitsBox(p, ring[(i + 1) % ring.length], box));
  };
  function fitPublicLabels() {
    if (token) return;
    const frame = container.getBoundingClientRect();
    const used: LabelBox[] = [];
    container.querySelectorAll<HTMLElement>(".lcn-region:not(.lcn-water)").forEach((el) => {
      el.style.visibility = map.getZoom() >= toMapZoom(2.5) ? "hidden" : "";
      if (el.style.visibility !== "hidden" && el.getClientRects().length) {
        const b = el.getBoundingClientRect();
        used.push([b.left - frame.left - 3, b.top - frame.top - 3, b.right - frame.left + 3, b.bottom - frame.top + 3]);
      }
    });
    for (const { turf, marker, el, span } of fittedLabels) {
      el.style.visibility = "";
      if (getComputedStyle(el).display === "none") continue;
      const preferred = map.project(ll(turf.label));
      const candidates = ringsOf(turf).filter((r) => r.length >= 3).flatMap((r) => {
        const ring: XY[] = r.map((p) => { const q = map.project(ll(p)); return [q.x, q.y]; });
        const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
        const left = Math.max(0, Math.min(...xs)), right = Math.min(frame.width, Math.max(...xs));
        const top = Math.max(0, Math.min(...ys)), bottom = Math.min(frame.height, Math.max(...ys));
        if (right <= left || bottom <= top) return [];
        const centers: XY[] = [[preferred.x, preferred.y]];
        for (let x = 1; x <= 5; x++) for (let y = 1; y <= 5; y++) centers.push([left + (right-left)*x/6, top + (bottom-top)*y/6]);
        return centers.filter((p) => ringInside(ring, p)).map((p) => ({ p, ring }));
      }).sort((a, b) => Math.hypot(a.p[0]-preferred.x, a.p[1]-preferred.y) - Math.hypot(b.p[0]-preferred.x, b.p[1]-preferred.y));
      const details = [turf.restricted ? restrictionLabel(turf) : turf.family, turf.disputed ? "Disputed" : "", turf.sharedFamilies?.length ? "Shared" : ""].filter(Boolean);
      const full = [turf.name, ...details].join("\n");
      const compact = [turf.name, ...details.map((v) => (v === restrictionLabel(turf) ? communal(turf)?.short ?? v : v.replace(/\s+crime family$/i, "")))].join("\n");
      const variants = [full, compact, turf.name];
      span.style.cssText = "white-space:pre;text-align:center;line-height:1.15;letter-spacing:.035em";
      let placed = false;
      for (const content of new Set(variants)) {
        span.textContent = content;
        span.style.setProperty("font-size", "10px", "important");
        const rect = span.getBoundingClientRect();
        const w = rect.width / 2 + 3, h = rect.height / 2 + 3;
        for (const { p, ring } of candidates) {
          const box: LabelBox = [p[0]-w, p[1]-h, p[0]+w, p[1]+h];
          if (box[0] < 0 || box[1] < 0 || box[2] > frame.width || box[3] > frame.height ||
              used.some((b) => intersectsBox(b, box)) || !boxInside(ring, box)) continue;
          marker.setLngLat(map.unproject(p));
          used.push(box);
          placed = true;
          break;
        }
        if (placed) break;
      }
      if (!placed) el.style.visibility = "hidden";
    }
  }
  map.on("moveend", fitPublicLabels);
  map.on("resize", fitPublicLabels);
  const collection = (): FeatureCollection => ({
    type: "FeatureCollection",
    features: turfs.flatMap((t) => {
      const p = t.border.map(ll);
      const inherited = kellyClaimForDistrict(turfs, t);
      const units = ringsOf(t)
        .filter((r) => r.length >= 3)
        .map((r) => [[...r, r[0]]]);
      // Merge touching rings so multipart territories have no internal border seams.
      const merged = units.length > 1 ? union(units[0], ...units.slice(1)) : units;
      // Keep any slivers of the original districts beyond the county, without double shading.
      const clipped =
        inherited && merged.length ? difference(merged, [[inherited.border.concat([inherited.border[0]])]]) : merged;
      const parts = clipped.map((poly) => poly.map((r) => r.map(ll)));
      const properties = {
        colour: t.colour,
        opacity: inherited || !enclosingClaim(turfs, t) ? Math.min(0.72, Math.max(t.opacity, t.opacity * 1.28)) : 0,
        county: isCounty(t) || !!inherited,
        id: t.id,
        disputed: !!t.disputed,
        shared: (t.sharedFamilies?.length ?? 0) > 0,
        shown: showTerritories && (t.id !== "lcn-starfish-island" || showCouncil),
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
      paint: {
        "fill-color": ["get", "colour"],
        "fill-opacity": ["case", ["==", ["get", "shown"], false], 0, ["get", "opacity"]],
      },
    },
    before,
  );
  map.addLayer(
    {
      id: source + "-casing",
      type: "line",
      source,
      filter: ["==", ["get", "county"], false],
      paint: { "line-color": "#0b1220", "line-width": 5.2, "line-opacity": 0.9 },
    },
    before,
  );
  map.addLayer(
    {
      id: source + "-line",
      type: "line",
      source,
      filter: ["==", ["get", "county"], false],
      paint: { "line-color": "#ffffff", "line-width": 2.6 },
    },
    before,
  );
  map.addLayer(
    {
      id: source + "-highlight",
      type: "line",
      source,
      filter: ["in", ["get", "id"], ["literal", []]],
      paint: { "line-color": "#39ef9d", "line-width": 3.5 },
    },
    before,
  );
  const countyCollection = (edges = countyEdges): FeatureCollection => ({
    type: "FeatureCollection",
    features: [
      ...displayCounties(edges).map((c) => ({
        type: "Feature" as const,
        properties: { name: c.name, selected: false },
        geometry: { type: "LineString" as const, coordinates: c.ring.map(ll) },
      })),
      ...(token && countyMode
        ? [
            {
              type: "Feature" as const,
              properties: { name: countyEdgeNames[countyEdge], selected: true },
              geometry: { type: "LineString" as const, coordinates: edges[countyEdge].map(ll) },
            },
          ]
        : []),
    ],
  });
  map.addSource("lcn-counties", { type: "geojson", data: countyCollection() });
  const paintCounties = (edges = countyEdges) =>
    void map.getSource<GeoJSONSource>("lcn-counties")!.setData(countyCollection(edges));
  map.addLayer(
    {
      id: "lcn-counties-casing",
      type: "line",
      source: "lcn-counties",
      layout: { "line-join": "round" },
      paint: { "line-color": "#1a1208", "line-width": 7.2, "line-opacity": 0.9 },
    },
    before,
  );
  map.addLayer(
    {
      id: "lcn-counties",
      type: "line",
      source: "lcn-counties",
      layout: { "line-join": "round" },
      paint: {
        "line-color": ["case", ["==", ["get", "selected"], true], "#39ef9d", "#f0b429"],
        "line-width": 3.4,
        "line-dasharray": [2.4, 1.3],
        "line-opacity": 0.96,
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
  map.addLayer(
    {
      id: source + "-shared",
      type: "line",
      source,
      filter: ["==", ["get", "shared"], true],
      paint: { "line-color": "#7ad7ff", "line-width": 3, "line-dasharray": [1.2, 1.2] },
    },
    before,
  );
  const container = map.getContainer();
  const style = document.createElement("style");
  style.textContent = `
    .lcn-family-crest {width:36px;height:36px;flex:none;object-fit:contain;border-radius:7px;background:#102016;color:#b7f5cc;display:grid;place-items:center;font-weight:800;border:1px solid #39d88255}
    .lcn-search { width:100%; min-height:44px; border:1px solid #39d88255; border-radius:12px; background:#070b09e8; color:#f4fff8; padding:0 14px; font:600 14px system-ui }
    .lcn-search::placeholder { color:#8eaa98 }
    .lcn-profile { margin:0 12px 8px auto; display:block; border:1px solid #39d88266; background:#123222; color:#b7f5cc; border-radius:999px; padding:4px 10px; font:700 12px system-ui; cursor:pointer }
    .lcn-racket-group { margin:8px 16px 0; color:#9cf8bf; font-size:12px; font-weight:800; letter-spacing:.04em }
    .lcn-ownership p { margin:6px 16px; color:#d7e6dc; font-size:13px }
    .lcn-info { position:absolute; z-index:12; right:12px; top:12px; width:min(340px,calc(100% - 24px)); max-height:min(72%,560px); overflow:auto;
      background:#121412f2; color:#f4fff8; border:1px solid #2c3a32; border-radius:18px; padding:16px; box-shadow:0 16px 40px #000a;
      backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); transition:opacity .2s ease, transform .2s ease }
    .lcn-info[hidden] { display:none }
    .lcn-info h2 { margin:0 28px 4px 0; font-size:28px; letter-spacing:-.03em }
    .lcn-info-head { display:flex; gap:12px; align-items:flex-start; margin-bottom:12px }
    .lcn-info-crest { width:72px; height:72px; flex:none; object-fit:contain; border-radius:14px; background:#0b0d0c; border:1px solid #2c3a32 }
    .lcn-info-county { margin:0; color:#9aa89f; font-size:11px; font-weight:800; letter-spacing:.12em; text-transform:uppercase }
    .lcn-info-status { margin:6px 0 2px; color:#3ddc84; font-weight:800 }
    .lcn-info-status.unassigned { color:#c5d0c8 }
    .lcn-info-status.restricted { color:#f0b429 }
    .lcn-info-status.disputed { color:#ff6b78 }
    .lcn-info-family { margin:0; color:#f4fff8; font-weight:700 }
    .lcn-info dl { display:grid; gap:10px; margin:12px 0; padding-top:12px; border-top:1px solid #2c3a32 }
    .lcn-info-row { display:flex; justify-content:space-between; gap:12px }
    .lcn-info dt { color:#9aa89f; font-size:13px; font-weight:600 }
    .lcn-info dd { margin:0; font-size:14px; font-weight:800; text-align:end }
    .lcn-info details { border-top:1px solid #2c3a32; padding:8px 0 }
    .lcn-info summary { cursor:pointer; font-weight:800; color:#f4fff8 }
    .lcn-info details p { margin:6px 0 0; color:#c5d0c8; font-size:13px }
    .lcn-history { margin:6px 0 0; padding-inline-start:18px; color:#c5d0c8; font-size:13px }
    .lcn-info-close { position:absolute; top:10px; right:10px; width:32px; height:32px; border:0; border-radius:8px; background:#1b2a22; color:#fff; cursor:pointer }
    .lcn-layers { display:flex; flex-direction:column; gap:8px; background:#121412f2; padding:12px; border:1px solid #2c3a32; border-radius:16px; max-width:250px; color:#f4fff8 }
    .lcn-layers summary { font:800 13px system-ui; color:#f4fff8; cursor:pointer }
    .lcn-layers label { display:flex; gap:8px; align-items:center; justify-content:space-between; font:600 13px system-ui; cursor:pointer }
    .lcn-layers input { appearance:none; width:42px; height:24px; border-radius:999px; background:#3a433e; position:relative; flex:none; order:2 }
    .lcn-layers input:checked { background:#2fbf6b }
    .lcn-layers input:before { content:""; position:absolute; width:18px; height:18px; border-radius:50%; background:white; top:3px; left:3px; transition:transform .16s ease }
    .lcn-layers input:checked:before { transform:translateX(18px) }
    .lcn-layers small { color:#8eaa98; font-size:11px; margin-inline-start:auto }
    .lcn-overview { display:grid; grid-template-columns:1fr 1fr; gap:8px; padding:10px 12px 4px }
    .lcn-overview b { display:block; font-size:28px; color:#f4fff8 }
    .lcn-overview span { color:#9aa89f; font-size:12px }
    .lcn-racket-pin { border:2px solid #89ffc3; border-radius:50%; background:#143628; color:#fff; width:30px;height:30px;font-weight:900; cursor:pointer;box-shadow:0 2px 5px #0009 }
    .lcn-business-pin {width:40px;height:46px;padding:0;border:0;background:none;cursor:pointer;filter:drop-shadow(0 2px 3px #0009)}
    .lcn-business-pin svg {display:block;width:100%;height:100%;pointer-events:none}
    .lcn-racket-photo {display:block;width:100%;max-height:200px;object-fit:contain;background:#09130e;border:1px solid #31463a;border-radius:10px;margin:10px 0}
    .lcn-racket-photo[hidden] {display:none}
    .lcn-racket-description {white-space:pre-wrap;overflow-wrap:anywhere;color:#dce9df;font-size:14px;line-height:1.5;margin:12px 0 0}
    .lcn-editor textarea {font:inherit;font-size:16px;width:100%;min-height:80px;resize:vertical;box-sizing:border-box}
    #map.lcn-hide-district-names .place-label { display:none!important }
    #side.lcn-directory {
      --card:rgba(6,10,8,.88); --edge:1px solid #39d88240;
      width:min(334px,calc(100vw - 64px)); bottom:auto; max-height:calc(100% - 28px);
      gap:9px; border:0; background:none; box-shadow:none; backdrop-filter:none;
      -webkit-backdrop-filter:none; color:#f6f7fb; pointer-events:none;
    }
    #side.lcn-directory > * { pointer-events:auto }
    #side.lcn-directory header,.lcn-label-toggle,.lcn-directory details {
      border:var(--edge); background:var(--card); border-radius:12px; box-shadow:0 5px 18px #0003;
    }
    #side.lcn-directory header { position:relative; padding:16px; background:linear-gradient(110deg,#07140ef7,#0c1210f7) }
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
    .lcn-registry-filters {display:flex;gap:8px;padding:8px 12px;position:sticky;top:0;z-index:1;background:#0b1410}
    .lcn-registry-filters button {flex:1;min-width:0;min-height:40px;border:1px solid #405648;border-radius:8px;background:#151e19;color:#dce9df;font:700 13px system-ui;cursor:pointer}
    .lcn-registry-filters button[aria-pressed=true] {background:#1d6b3e;border-color:#39d882;color:#fff}
    .lcn-registry-row > span:last-child {display:none}
    .lcn-row i { width:9px; height:9px; flex:none; border-radius:50% }
    .lcn-row,.lcn-directory details,.lcn-info,.lcn-layers { transition:background .18s ease, box-shadow .18s ease, transform .18s ease }
    .lcn-row:hover,.lcn-row[aria-current=true],.lcn-directory summary:hover { background:#39d88214; color:white }
    .lcn-row[aria-current=true] { box-shadow:inset 3px 0 #39d882 }
    .lcn-directory :focus-visible { outline-offset:-3px }
    body:not(.closed) .lcn-directory + .side-toggle { inset-inline-start:min(346px,calc(100vw - 52px)) }
    @media(max-width:520px){
      #side.lcn-directory { width:min(302px,calc(100vw - 62px)); max-height:calc(100% - 74px); right:auto }
      .lcn-directory summary {letter-spacing:.09em}
      .lcn-info { top:auto; bottom:78px; right:8px; left:8px; width:auto; max-height:42% }
      .lcn-layers { max-width:168px }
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
    .lcn-view-switch { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:4px; max-width:min(280px,calc(100vw - 24px)); background:#121412f2; padding:4px; border:1px solid #2c3a32; border-radius:10px }
    .lcn-view-switch button { border:0; border-radius:7px; background:transparent; color:#d7e6dc; padding:8px 10px; min-height:36px; cursor:pointer; font:700 12px system-ui }
    .lcn-view-switch button[aria-pressed=true] { background:#1d6b3e; color:white }
    /* Only Day and Night are exposed in the floating map control. */
    .lcn-view-switch > button:nth-of-type(n+3) { display:none!important }
    /* Unified sidebar, retaining the original map controls. */
    #side.lcn-directory {pointer-events:auto;background:#0a110ff2;border:1px solid #31463a;border-radius:14px;box-shadow:0 12px 30px #0007;gap:0;padding:0;overflow:hidden}
    #side.lcn-directory header {border:0;box-shadow:none;border-radius:0;padding:12px 14px;border-bottom:1px solid #31463a}
    .lcn-directory .brand-title > span:first-child {font-size:30px!important}
    .lcn-state {top:15px}
    #side.lcn-directory .lcn-search {width:calc(100% - 20px);margin:10px;min-height:42px;flex:none;border-radius:8px;box-sizing:border-box;font-size:16px}
    #side.lcn-directory .lcn-scroll {display:block;overflow:auto;border-radius:0;padding:0 10px 10px}
    #side.lcn-directory details {display:block;padding:0;border-radius:9px;background:#111e18;border:1px solid #31463a;box-shadow:none;max-width:none;width:100%;box-sizing:border-box;overflow:hidden}
    #side.lcn-directory details+details {margin-top:7px}
    #side.lcn-directory details[open] {min-height:0}
    #side.lcn-directory details[open]>div {overflow:visible}
    #side.lcn-directory details>div {padding:0}
    #side.lcn-directory summary {text-transform:none;letter-spacing:0;font-size:15px;min-height:46px;padding:0 12px;box-sizing:border-box;gap:8px}
    #side.lcn-directory details[open]>summary {border-bottom:1px solid #31463a}
    #side.lcn-directory summary:after {margin-inline-start:auto;color:#77bf96;width:16px}
    #side.lcn-directory summary span {margin-inline-start:auto}
    #side.lcn-directory .lcn-row {min-height:52px;padding:7px 10px;gap:8px;font-size:13px;box-sizing:border-box}
    #side.lcn-directory .lcn-row small {font-size:11px;line-height:1.35}
    .lcn-family-row {display:flex;align-items:center;gap:4px;padding-inline-end:8px;border-bottom:1px solid #ffffff0d}
    .lcn-family-row:last-child {border-bottom:0}
    #side.lcn-directory .lcn-family-row .lcn-row {flex:1;min-width:0;width:auto}
    #side.lcn-directory .lcn-family-crest {width:32px;height:32px}
    #side.lcn-directory .lcn-profile {margin:0;flex:none;padding:6px 8px;min-height:34px;font-size:11px;border-radius:7px}
    #side.lcn-directory .lcn-layers label {padding:8px 12px;gap:6px;min-height:40px;box-sizing:border-box;border-bottom:1px solid #ffffff0d}
    #side.lcn-directory .lcn-layers label:last-child {border-bottom:0}
    #side.lcn-directory .lcn-layers input {margin:0}
    #side.lcn-directory .lcn-layers small {font-size:10px;max-width:55px}
    @media(max-width:520px) {
      #side.lcn-directory {width:min(320px,calc(100vw - 56px));max-height:calc(100% - 24px)}
      body:not(.closed) .lcn-directory + .side-toggle {inset-inline-start:min(332px,calc(100vw - 44px))}
      #side.lcn-directory .lcn-state {font-size:9px;padding:4px 6px;inset-inline-end:49px}
    }
    /* A separate footer keeps attribution outside the interactive map canvas. */
    body.lcn-credit-layout {--lcn-footer-height:calc(52px + env(safe-area-inset-bottom, 0px))}
    #map.lcn-credit-footer-map {bottom:var(--lcn-footer-height)}
    body.lcn-credit-layout #side.lcn-directory {max-height:calc(100% - var(--lcn-footer-height) - 24px)}
    #map.lcn-credit-footer-map .maplibregl-ctrl-attrib {display:none!important}
    .lcn-map-footer {position:absolute;bottom:0;left:0;right:0;height:var(--lcn-footer-height);padding:4px 6px calc(4px + env(safe-area-inset-bottom, 0px));background:#0a110f;color:#e5f2e9;border-top:1px solid #31463a;display:flex;flex-direction:column;justify-content:center;align-items:center;z-index:1001;text-align:center;line-height:1.2}
    .lcn-map-footer strong {font-size:12px;font-weight:750;letter-spacing:.01em}
    .lcn-map-footer button {color:#a6c9b2;font-size:11px;text-decoration:underline;background:none;border:0;padding:5px 2px;cursor:pointer}
    .lcn-community-links {display:flex;flex-direction:column}
    .lcn-community-link {display:block;box-sizing:border-box;padding:12px;color:#e1f5e8;text-align:start;font-size:14px;font-weight:700;text-decoration:none;background:none;border:0;border-bottom:1px solid #31463a;cursor:pointer;width:100%}
    .lcn-community-link:last-child {border:0}
    .lcn-community-link:hover {background:#39d88214}
    .lcn-community-link small {display:block;color:#9ab4a4;font-size:11px;font-weight:400;margin-top:3px}
    .lcn-credits-dialog {background:#111e18;border:1px solid #31463a;color:#e5f2e9;border-radius:14px;max-width:min(460px,calc(100vw - 32px));padding:20px;max-height:75vh;overflow:auto}
    .lcn-credits-dialog a {color:#81dda9;text-decoration:underline}
    .lcn-credits-dialog button {border:1px solid #39d88266;background:#1d6b3e;border-radius:8px;padding:10px 16px;cursor:pointer}
    .lcn-editor input, .lcn-editor select { font-size: 16px; min-height: 34px; box-sizing: border-box }
    .lcn-editor button { min-height: 36px }
  `;
  container.append(style);
  const creditsDialog = document.createElement("dialog");
  creditsDialog.className = "lcn-credits-dialog";
  creditsDialog.setAttribute("aria-labelledby", "lcn-credits-title");
  creditsDialog.innerHTML = '<h2 id="lcn-credits-title">Map Credits &amp; Licences</h2><p><strong>LCN Turf Map</strong> — Created by Richard Neopolo. LCN territory boundaries, family assignments and community interface are separate from the base geography.</p><p><strong><a href="https://opengtamap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenGTAMap contributors</a></strong><br>Map data available under the <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">Open Database License 1.0 (ODbL)</a>.</p><p><strong><a href="https://github.com/fbritoferreira/gta6" target="_blank" rel="noopener noreferrer">Open GTA 6 Map — fbritoferreira and contributors</a></strong><br>Base map under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Adapted with LCN styling and territory overlays.</p>';
  const closeCredits = document.createElement("button");
  closeCredits.type = "button";
  closeCredits.textContent = "Close";
  closeCredits.onclick = () => creditsDialog.close();
  creditsDialog.append(closeCredits);
  document.body.append(creditsDialog);
  const openCredits = () => { if (!creditsDialog.open) creditsDialog.showModal(); };
  const footer = document.createElement("footer");
  footer.className = "lcn-map-footer";
  const signature = document.createElement("strong");
  signature.textContent = "LCN Turf Map · Created by Richard Neopolo";
  const attributionLink = document.createElement("button");
  attributionLink.type = "button";
  attributionLink.textContent = "Map data: OpenGTAMap · Open GTA 6 Map";
  attributionLink.setAttribute("aria-label", "Map Credits & Licences: OpenGTAMap and Open GTA 6 Map");
  attributionLink.onclick = openCredits;
  footer.append(signature, attributionLink);
  container.insertAdjacentElement("afterend", footer);
  document.body.classList.add("lcn-credit-layout");
  container.classList.add("lcn-credit-footer-map");
  requestAnimationFrame(() => map.resize());
  const controls = document.createElement("details");
  controls.className = "maplibregl-ctrl lcn-layers";
  controls.setAttribute("aria-label", "Map layers");
  controls.open = container.clientWidth >= 700;
  const layersTitle = document.createElement("summary");
  layersTitle.textContent = "Map layers";
  controls.append(layersTitle);
  const layerInputs = new Map<string, HTMLInputElement>();
  function layerToggle(name: string, checked: boolean, note: string, change: (on: boolean) => void) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = checked;
    input.onchange = () => {
      change(input.checked);
      render();
    };
    label.append(input, document.createTextNode(name));
    if (note) {
      const small = document.createElement("small");
      small.textContent = note;
      label.append(small);
    }
    controls.append(label);
    layerInputs.set(name, input);
    return input;
  }
  layerToggle("County boundaries", true, "", (on) => {
    if (!countyMode) showCounties = on;
  });
  layerToggle("District boundaries", true, "", (on) => {
    showDistrictBorders = on;
  });
  layerToggle("Family territories", true, "", (on) => {
    showTerritories = on;
  });
  layerToggle("Family crests", false, "", (on) => {
    showCrests = on;
  });
  layerToggle("District names", true, "", (on) => {
    showDistrictNames = on;
    document.getElementById("map")?.classList.toggle("lcn-hide-district-names", !on);
    const labels = document.querySelector<HTMLButtonElement>(".lcn-label-toggle");
    labels?.setAttribute("aria-checked", String(on));
  });
  layerToggle("Rackets and businesses", true, "", (on) => {
    showRackets = on;
  });
  layerToggle("Family headquarters", false, "None recorded", (on) => {
    showHeadquarters = on;
  });
  layerToggle("Disputed territories", false, "None recorded", (on) => {
    showDisputed = on;
  });
  layerToggle("LCN Council territory", true, "", (on) => {
    showCouncil = on;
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
  function syncCountyClaims() {
    for (const t of turfs) {
      const c = counties.find((c) => c.name === t.name);
      if (c) {
        t.border = c.ring.slice(0, -1).map((p) => [...p] as XY);
        delete t.extraBorders;
      }
    }
  }
  function loadMap(value: unknown) {
    const data = parse(value),
      edges = readCountyEdges(value);
    turfs = data;
    countyEdges = edges;
    counties = buildCounties(edges);
    // Centre the compact Corleone label within Ambrosia, preserving later manual edits.
    const ambrosia = turfs.find((t) => t.name === "Ambrosia");
    if (ambrosia && samePoint(ambrosia.label, [415.8, 380.8])) ambrosia.label = [412, 391];
    // Migrate Corleone’s original green before creating the new county claim.
    if (!turfs.some((t) => t.name === "East Kelly County")) {
      const corleone = turfs.find((t) => t.name === "Ambrosia" && t.family === "Corleone Crime Family");
      if (corleone && corleone.colour === "#419477") corleone.colour = "#e6d233";
    }
    // New county halves retain separately editable ownership.
    for (const c of counties.filter((c) => c.name === "West Kelly County" || c.name === "East Kelly County")) {
      if (!turfs.some((t) => t.name === c.name)) {
        const west = c.name === "West Kelly County";
        const district = turfs.find((t) => t.name === (west ? "Port Gellhorn" : "Ambrosia"));
        turfs.push({
          id: west ? "lcn-west-kelly-county" : "lcn-east-kelly-county",
          name: c.name,
          label: c.label,
          border: c.ring.slice(0, -1),
          family: district?.family || (west ? "Müller Crime Family" : "Corleone Crime Family"),
          colour: district?.colour || (west ? "#a5313f" : "#e6d233"),
          opacity: district?.opacity ?? 0.3,
          rackets: [],
          disputed: false,
        });
      }
    }
    countyUndo.length = 0;
    syncCountyClaims();
    committed = snapshot();
    undoStack = [];
    redoStack = [];
  }
  function draftData() {
    const data = parse(turfs);
    if (JSON.stringify(countyEdges) === JSON.stringify(countyDefaults)) return data;
    if (!data.length) throw new Error("Keep at least one turf to save county boundaries.");
    return data.map((t, i) => (i === 0 ? { ...t, countyEdges } : t));
  }
  function snapshot() {
    return JSON.stringify({ turfs, countyEdges });
  }
  function restoreSnapshot(raw: string) {
    const data = JSON.parse(raw) as { turfs: Turf[]; countyEdges: CountyEdges };
    turfs = data.turfs;
    countyEdges = data.countyEdges;
    counties = buildCounties(countyEdges);
    syncCountyClaims();
    dirty = true;
    render();
    ui();
  }
  let committed = "";
  function changed() {
    if (!previewingPublished && committed) {
      undoStack.push(committed);
      if (undoStack.length > 40) undoStack.shift();
      redoStack.length = 0;
    }
    syncCountyClaims();
    dirty = true;
    paint();
    directory?.update(turfs);
    committed = snapshot();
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
  const info = document.createElement("section");
  info.className = "lcn-info";
  info.hidden = true;
  info.setAttribute("aria-label", "Territory information");
  container.append(info);
  const unavailable = "Unavailable";
  function countyFor(t: Turf) {
    if (t.name === "West Kelly County" || t.name === "East Kelly County") return "Kelly County";
    if (isCounty(t)) return t.name;
    const hitCounty = displayCounties(countyEdges).find((c) => ringInside(c.ring, t.label));
    return hitCounty?.name || unavailable;
  }
  function crestFor(family: string) {
    const key = family.trim().toLowerCase();
    const saved = turfs.find(
      (t) => t.emblem && (t.family.trim().toLowerCase() === key || t.emblem.displayName?.trim().toLowerCase() === key),
    )?.emblem;
    if (saved) return saved;
    const listed = listedFamilies.find((item) => item.name.toLowerCase() === key);
    if (!listed?.crest) return undefined;
    return { image: crestUrl(listed.crest), position: [0, 0] as XY, size: 8, opacity: 1, cutout: false };
  }
  function fieldRow(list: HTMLElement, label: string, value: string, crest?: Emblem) {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    if (crest) {
      const img = document.createElement("img");
      img.className = "lcn-info-crest";
      img.src = crestUrl(crest.image);
      img.alt = "";
      dd.append(img);
    }
    dd.append(document.createTextNode(value));
    list.append(dt, dd);
  }
  function closeInfo() {
    info.hidden = true;
    info.replaceChildren();
  }
  function openInfo(title: string, rows: [string, string, Emblem?][]) {
    info.hidden = false;
    info.replaceChildren();
    const close = document.createElement("button");
    close.type = "button";
    close.className = "lcn-info-close";
    close.setAttribute("aria-label", "Close territory information");
    close.textContent = "×";
    close.onclick = closeInfo;
    const heading = document.createElement("h2");
    heading.textContent = title;
    const list = document.createElement("dl");
    for (const [label, value, crest] of rows) fieldRow(list, label, value, crest);
    info.append(close, heading, list);
  }
  function openRacket(t: Turf, r: Racket) {
    openInfo(r.name, [
      ["Business type", r.business || unavailable],
      ["District", turfDisplayName(t)],
      ["Owning family", r.family || "Unassigned"],
    ]);
    if (r.photo) {
      const img = document.createElement("img");
      img.className = "lcn-racket-photo";
      img.alt = "Front of " + r.name;
      img.src = r.photo;
      img.onerror = () => { img.hidden = true; };
      info.querySelector("h2")?.after(img);
    }
    if (r.description) {
      const desc = document.createElement("p");
      desc.className = "lcn-racket-description";
      desc.textContent = r.description;
      info.append(desc);
    }
  }
  function openTerritory(t: Turf) {
    const family = t.family.trim();
    if (family && !t.restricted && !communal(t)) {
      openFamily(family);
      return;
    }
    const reservation = communal(t);
    const status = reservation ? reservation.label : t.restricted ? "Restricted territory" : t.disputed ? "Disputed territory" : "Untaken district";
    const rows: [string, string][] = [
      ["County", countyFor(t)],
      ["Status", status],
      ["Territory type", isCounty(t) || t.name === "South Vice-Dale County" ? "County" : "District"],
    ];
    if (reservation) rows.push(["Access", reservation.rule]);
    else if (t.restricted) rows.push(["Access", restrictionLabel(t)]);
    if (t.rackets?.length) rows.push(["Businesses & rackets", t.rackets.map((r) => r.name + " · " + r.business).join("; ")]);
    openInfo(t.name, rows.filter(([, value]) => value !== unavailable));
  }
  function openFamily(name: string) {
    const key = name.trim().toLowerCase();
    const owns = (value: string) => value.trim().toLowerCase() === key;
    const held = turfs.filter((t) => !t.restricted && (owns(t.family) || (t.sharedFamilies ?? []).some(owns)));
    const rackets = turfs.flatMap((t) => (t.rackets ?? []).filter((r) => owns(r.family)).map((r) => ({ t, r })));
    const crest = crestFor(name);
    const neopolo = key === "neopolo crime family";
    const main = neopolo ? held.find((t) => t.id === "lcn-capri" && owns(t.family)) : undefined;
    const counties = [...new Set(held.map(countyFor).filter((county) => county !== unavailable))];
    const hqs = held.filter((t) => t.headquarters && owns(t.family));
    const headquarters = main ? "Capri Country Club" : hqs.map((t) => t.name + " (placed)").join(", ");
    const districtName = (t: Turf) => t.name + (t.disputed ? " (disputed)" : t.sharedFamilies?.length ? " (shared)" : "");
    info.hidden = false;
    info.replaceChildren();
    const close = document.createElement("button");
    close.type = "button";
    close.className = "lcn-info-close";
    close.setAttribute("aria-label", "Close family profile");
    close.textContent = "×";
    close.onclick = closeInfo;
    const head = document.createElement("div");
    head.className = "lcn-info-head";
    if (crest) {
      const img = document.createElement("img");
      img.className = "lcn-info-crest";
      img.src = crestUrl(crest.image);
      img.alt = name + " crest";
      head.append(img);
    }
    const copy = document.createElement("div");
    const heading = document.createElement("h2");
    heading.textContent = name;
    const status = document.createElement("p");
    status.className = "lcn-info-status" + (held.length ? "" : " unassigned");
    status.textContent = held.length ? "Claimed territory" : "No territory assigned";
    copy.append(heading, status);
    if (neopolo) {
      const affiliation = document.createElement("p");
      affiliation.className = "lcn-info-family";
      affiliation.textContent = "LCN Council · Blessed Family";
      copy.append(affiliation);
    }
    head.append(copy);
    const list = document.createElement("dl");
    const row = (label: string, value: string | HTMLElement) => {
      const wrapper = document.createElement("div");
      wrapper.className = "lcn-info-row";
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      if (typeof value === "string") dd.textContent = value;
      else dd.append(value);
      wrapper.append(dt, dd);
      list.append(wrapper);
    };
    if (main) row("Main territory", districtName(main));
    const others = held.filter((t) => t !== main);
    if (others.length) row(main ? "Other territories" : "Territories held", others.map(districtName).join(", "));
    if (counties.length) row(counties.length === 1 ? "County" : "Counties", counties.join(", "));
    if (held.length) row("Ownership", name.replace(/ Crime Family$/i, ""));
    if (headquarters) row("Headquarters", headquarters);
    if (neopolo) row("Established", "2021");
    if (held.length && !neopolo) row("Affiliation", "LCN");
    if (neopolo) {
      const instagram = document.createElement("a");
      instagram.href = "https://www.instagram.com/neopolo.crime.family/";
      instagram.target = "_blank";
      instagram.rel = "noopener noreferrer";
      instagram.textContent = "@Neopolo.crime.family";
      instagram.style.color = "#91e8b0";
      instagram.style.overflowWrap = "anywhere";
      row("Instagram", instagram);
    }
    info.append(close, head);
    if (list.childElementCount) info.append(list);
    const block = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = "Rackets owned (" + rackets.length + ")";
    block.append(summary);
    if (!rackets.length) {
      const empty = document.createElement("p");
      empty.textContent = "None recorded";
      block.append(empty);
    }
    for (const { t, r } of rackets) {
      const item = document.createElement("p");
      const link = document.createElement("button");
      link.type = "button";
      link.className = "lcn-profile";
      link.style.margin = "6px 0";
      link.style.textAlign = "left";
      link.textContent = r.name + " · " + r.business + " · " + t.name;
      link.onclick = () => openRacket(t, r);
      item.append(link);
      block.append(item);
    }
    if (rackets.length) block.open = true;
    info.append(block);
  }
  function focusPlaces(places: Turf[], open?: Turf) {
    if (!places.length) return;
    if (!showDistricts) {
      showDistricts = true;
      render();
    }
    const narrow = container.clientWidth < 800 || container.clientHeight < 420;
    const panel = side instanceof HTMLElement ? side : undefined;
    if (narrow) panel?.querySelector<HTMLButtonElement>(".brand .icon-btn")?.click();
    const extra = narrow ? 0 : (panel?.offsetWidth ?? 0) + 16;
    highlight = places.map((t) => t.id);
    map.setFilter(source + "-highlight", ["in", ["get", "id"], ["literal", highlight]]);
    const positions = places.flatMap((t) => (t.border.length >= 3 ? ringsOf(t).flat() : [t.label]));
    const xs = positions.map((p) => p[0]),
      ys = positions.map((p) => p[1]);
    const rtl = document.documentElement.dir === "rtl";
    map.fitBounds([ll([Math.min(...xs), Math.max(...ys)]), ll([Math.max(...xs), Math.min(...ys)])], {
      padding: { left: 36 + (rtl ? 0 : extra), right: 36 + (rtl ? extra : 0), top: 46, bottom: 72 },
      maxZoom: toMapZoom(4),
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800,
    });
    if (open) openTerritory(open);
  }
  const directory = side
    ? createDirectory(side, {
        focus: (places) => focusPlaces(places, places.length === 1 ? places[0] : undefined),
        profile: (family) => openFamily(family),
        racket: (t, racket) => {
          focusPlaces([t]);
          map.easeTo({
            center: ll(racket.position),
            zoom: Math.max(map.getZoom(), toMapZoom(4)),
            duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800,
          });
          openRacket(t, racket);
        },
      }, controls, openCredits)
    : undefined;
  function applyCountyEdit(next: CountyEdges, remember = true) {
    if (!token || !countyMode) return false;
    if (!validCountyEdges(next)) {
      countyPoint = -1;
      render();
      ui();
      msg("That edit would cross or disconnect county borders. Try another point.");
      return false;
    }
    if (remember) {
      countyUndo.push(cloneEdges(countyEdges));
      if (countyUndo.length > 50) countyUndo.shift();
    }
    countyEdges = next;
    counties = buildCounties(next);
    countyAdd = false;
    changed();
    render();
    ui();
    return true;
  }
  function focusCountyEdge() {
    const pts = countyEdges[countyEdge],
      xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    map.fitBounds([ll([Math.min(...xs), Math.max(...ys)]), ll([Math.max(...xs), Math.min(...ys)])], {
      padding: 48,
      maxZoom: toMapZoom(4),
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450,
    });
  }
  function deleteCountyPoint() {
    const pts = countyEdges[countyEdge];
    if (countyPoint <= 0 || countyPoint >= pts.length - 1) return;
    const next = cloneEdges(countyEdges);
    next[countyEdge].splice(countyPoint, 1);
    countyPoint = -1;
    applyCountyEdit(next);
  }
  function renderCountyHandles() {
    if (!token || !countyMode) return;
    const key = countyEdge,
      pts = countyEdges[key];
    pts.forEach((p, i) => {
      const junction = i === 0 || i === pts.length - 1;
      const el = document.createElement("button");
      el.type = "button";
      el.textContent = junction ? "◆" : String(i + 1);
      el.title = junction ? "Drag shared junction" : "Drag or select point " + (i + 1);
      el.setAttribute("aria-label", el.title);
      el.setAttribute("aria-pressed", String(i === countyPoint));
      el.style.cssText =
        "width:25px;height:25px;border:2px solid #172033;border-radius:50%;padding:0;z-index:4;color:#142033;cursor:grab;touch-action:none;font:700 11px system-ui;background:" +
        (i === countyPoint ? "#39ef9d" : junction ? "#ffdb75" : "#fff4d1");
      const marker = new Marker({ element: el, draggable: true }).setLngLat(ll(p)).addTo(map);
      el.onclick = (e) => {
        e.stopPropagation();
        countyPoint = i;
        countyAdd = false;
        render();
        ui();
      };
      marker.on("drag", () => paintCounties(moveCountyNode(countyEdges, key, i, xy(marker.getLngLat()))));
      marker.on("dragend", () => {
        countyPoint = i;
        applyCountyEdit(moveCountyNode(countyEdges, key, i, xy(marker.getLngLat())));
      });
      marks.push(marker);
    });
  }
  function render() {
    if (turfs.length || token) directory?.update(turfs);
    crests.clear();
    paint();
    paintCounties();
    marks.forEach((m) => m.remove());
    marks = [];
    fittedLabels.length = 0;
    const countyOn = showCounties ? "visible" : "none";
    layerInputs.get("County boundaries")!.checked = showCounties;
    layerInputs.get("District boundaries")!.checked = showDistrictBorders;
    layerInputs.get("Family territories")!.checked = showTerritories;
    layerInputs.get("Family crests")!.checked = showCrests;
    layerInputs.get("District names")!.checked = showDistrictNames;
    layerInputs.get("Rackets and businesses")!.checked = showRackets;
    layerInputs.get("Family headquarters")!.checked = showHeadquarters;
    layerInputs.get("Disputed territories")!.checked = showDisputed;
    layerInputs.get("LCN Council territory")!.checked = showCouncil;
    container.classList.toggle("lcn-districts-off", !showDistricts || !showDistrictBorders);
    container.classList.toggle("lcn-hide-district-names", !showDistrictNames);
    map.setLayoutProperty(source + "-fill", "visibility", showDistricts && showTerritories ? "visible" : "none");
    map.setLayoutProperty(source + "-casing", "visibility", showDistricts && showDistrictBorders ? "visible" : "none");
    map.setLayoutProperty(source + "-line", "visibility", showDistricts && showDistrictBorders ? "visible" : "none");
    map.setLayoutProperty(source + "-disputed", "visibility", showDistricts && showDisputed ? "visible" : "none");
    map.setLayoutProperty(source + "-shared", "visibility", showDistricts && showTerritories ? "visible" : "none");
    const disputedNote = layerInputs.get("Disputed territories")?.closest("label")?.querySelector("small");
    if (disputedNote) disputedNote.textContent = turfs.some((t) => t.disputed) ? "" : "None recorded";
    map.setLayoutProperty(source + "-highlight", "visibility", showDistricts ? "visible" : "none");
    map.setLayoutProperty("lcn-counties", "visibility", countyOn);
    map.setLayoutProperty("lcn-counties-casing", "visibility", countyOn);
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
      for (const c of displayCounties(countyEdges)) {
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
    for (const t of turfs) {
      const crest = t.emblem;
      if (crest && showCrests) {
        const drag = !!token && !countyMode && selected === t.id;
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
        img.src = crestUrl(crest.image);
        const marker = new Marker({ element: holder, draggable: drag }).setLngLat(ll(crest.position)).addTo(map);
        if (drag)
          marker.on("dragend", () => {
            crest.position = xy(marker.getLngLat());
            changed();
          });
        marks.push(marker);
      }
      if (
        showDistrictNames &&
        (visible || token) &&
        t.id !== "lcn-south-vice-dale-county" &&
        !isKellyHalf(t) &&
        (!isCounty(t) || token)
      ) {
        const el = document.createElement("div");
        el.className = "place-label lcn-place";
        if (token && !countyMode) el.style.pointerEvents = "auto";
        const span = document.createElement("span");
        span.textContent =
          t.name +
          (t.restricted ? " · " + restrictionLabel(t) : t.family ? " · " + t.family : "") +
          (t.disputed ? " · Disputed" : "") +
          (t.sharedFamilies?.length ? " · Shared" : "");
        if (t.name === "Ambrosia" && t.family === "Corleone Crime Family") {
          span.textContent = "Ambrosia\nCorleone\nCrime Family" + (t.disputed ? "\nDisputed" : "");
          span.style.cssText =
            "white-space:pre;text-align:center;line-height:1.1;letter-spacing:.03em;font-size:10px!important";
        }
        el.append(span);
        el.title = t.restricted ? t.name + " — " + restrictionLabel(t) : t.family ? t.name + " — " + t.family : t.name;
        const m = new Marker({
          element: el,
          anchor: "top-left",
          draggable: !!token && !countyMode && t.id === selected,
        })
          .setLngLat(ll(t.label))
          .addTo(map);
        if (token && !countyMode) {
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
        if (!token && t.border.length >= 3) fittedLabels.push({ turf: t, marker: m, el, span });
      }
      if (showHeadquarters && t.headquarters) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "lcn-racket-pin";
        el.textContent = "H";
        el.title = t.name + " headquarters";
        el.setAttribute("aria-label", el.title);
        marks.push(new Marker({ element: el }).setLngLat(ll(t.headquarters)).addTo(map));
      }
      for (const r of showRackets ? (t.rackets ?? []) : []) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "lcn-business-pin";
        el.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 46" aria-hidden="true"><path d="M20 44C17 39 3 27 3 19a17 17 0 1 1 34 0c0 8-14 20-17 25Z" fill="#0d1f17" stroke="#53cf85" stroke-width="2.2"/><g fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="14" width="20" height="14" rx="2"/><path d="M16 14v-3h8v3M10 20h20M18 19v3h4v-3"/></g></svg>';
        el.title = r.name + " · " + r.business + (r.family ? " · " + r.family : "");
        el.setAttribute("aria-label", el.title);
        const drag = !!token && !countyMode && selected === t.id && selectedRacket === r.id;
        const m = new Marker({ element: el, anchor: "bottom", draggable: drag }).setLngLat(ll(r.position)).addTo(map);
        el.addEventListener("click", (event) => {
          event.stopPropagation();
          openRacket(t, r);
        });
        if (token && !countyMode) {
          el.addEventListener("click", (ev) => {
            ev.stopPropagation();
            selected = t.id;
            ringIndex = 0;
            selectedRacket = r.id;
            mode = "";
            ui();
            // Rebuild the marker after the editor selection is updated.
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
      if (showDistricts && token && !countyMode && !isCounty(t) && t.id === selected)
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
    renderCountyHandles();
    requestAnimationFrame(fitPublicLabels);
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
      const r = await fetch(api + "?ref=" + editorBranch, { headers: headers(key), cache: "no-store" });
      if (r.ok) {
        const f = (await r.json()) as { content: string; sha: string };
        loadMap(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content), (c) => c.charCodeAt(0)))));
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
    if (turfs.some((t) => t.restricted && (t.family.trim() || t.sharedFamilies?.length))) {
      msg("Restricted districts cannot be claimed.");
      return;
    }
    if (turfs.some((t) => t.border.length > 0 && t.border.length < 3)) {
      msg("Finish or clear incomplete borders first.");
      return;
    }
    busy = true;
    msg("Publishing to GitHub…");
    try {
      const draft = JSON.stringify(draftData());
      const bytes = new TextEncoder().encode(JSON.stringify(draftData(), null, 2) + "\n");
      if (bytes.length >= 1000000) throw new Error("Map file full. Remove an emblem or business photo before publishing.");
      const content = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
      const r = await fetch(api, {
        method: "PUT",
        headers: headers(token),
        body: JSON.stringify({
          message: onLiveSite ? "Publish LCN turf map" : "Publish LCN V2 turf map",
          content,
          branch: editorBranch,
          ...(sha ? { sha } : {}),
        }),
      });
      if (!r.ok)
        throw new Error(
          r.status === 409 || r.status === 422
            ? "Publish conflict: export your draft and reload before trying again."
            : "GitHub rejected publishing (" + r.status + "). Check token permissions.",
        );
      sha = ((await r.json()) as { content: { sha: string } }).content.sha;
      dirty = draft !== JSON.stringify(draftData());
      if (dirty) {
        msg("Saved previous draft. Publish again for newer changes.");
        return;
      }
      msg(
        onLiveSite
          ? "Saved. The live map updates after GitHub Pages rebuilds."
          : "Saved to V2 only. The live map is unchanged.",
      );
    } catch (e) {
      msg(e instanceof Error ? e.message : "Publish failed");
    } finally {
      busy = false;
    }
  }
  function ui() {
    panel.replaceChildren();
    if (editorMinimized) {
      panel.style.width = "auto";
      button("Open editor", () => {
        editorMinimized = false;
        ui();
      });
      return;
    }
    panel.style.width = "270px";
    const title = document.createElement("strong");
    title.textContent = "LCN Turf Editor";
    panel.append(title);
    const collapse = button("Minimise", () => {
      editorMinimized = true;
      ui();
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
      button(countyMode ? "Back to turf editor" : "Edit county boundaries", () => {
        countyMode = !countyMode;
        countyAdd = false;
        countyPoint = -1;
        mode = "";
        if (countyMode) showCounties = true;
        render();
        ui();
        if (countyMode) {
          focusCountyEdge();
          msg("Choose a border. Drag points to reshape it.");
        }
      });
      if (countyMode) {
        const heading = document.createElement("div");
        heading.textContent = "County border";
        heading.style.cssText = "font-weight:700;margin-top:8px;color:#ffd16a";
        panel.append(heading);
        const pick = document.createElement("select");
        pick.setAttribute("aria-label", "Select county border");
        pick.style.width = "100%";
        for (const k of countyKeys) {
          const opt = document.createElement("option");
          opt.value = k;
          opt.textContent = countyEdgeNames[k];
          pick.append(opt);
        }
        pick.value = countyEdge;
        pick.onchange = () => {
          countyEdge = pick.value as CountyEdge;
          countyPoint = -1;
          countyAdd = false;
          render();
          ui();
          focusCountyEdge();
        };
        panel.append(pick);
        button("Zoom to border", focusCountyEdge);
        const add = button(countyAdd ? "Cancel adding" : "Add point", () => {
          countyAdd = !countyAdd;
          countyPoint = -1;
          render();
          ui();
          msg(
            countyAdd
              ? "Tap near the selected boundary to insert a point."
              : "Drag the points or select one to delete.",
          );
        });
        add.setAttribute("aria-pressed", String(countyAdd));
        const del = button("Delete selected point", deleteCountyPoint);
        del.disabled = countyPoint <= 0 || countyPoint >= countyEdges[countyEdge].length - 1;
        const undo = button("Undo county edit", () => {
          const prev = countyUndo.pop();
          if (prev) {
            countyPoint = -1;
            applyCountyEdit(prev, false);
          }
        });
        undo.disabled = !countyUndo.length;
        const hint = document.createElement("p");
        hint.textContent =
          "Drag any point. Diamonds are shared junctions (move, not delete). Tap a numbered point then Delete to remove it. Both counties update together.";
        hint.style.cssText = "font-size:12px;line-height:1.5;color:#cfdeea;margin:6px 0";
        panel.append(hint);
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
          const turfName = field("Name", "text", t.name, (v) => {
            if (v.trim()) {
              t.name = v.trim();
              changed();
              render();
              ui();
            }
          });
          turfName.disabled = isCounty(t);
          const sharedField = field("Shared families", "text", (t.sharedFamilies ?? []).join(", "), (v) => {
            if (t.restricted) {
              msg("Restricted districts cannot be claimed.");
              return;
            }
            t.sharedFamilies = v
              .split(",")
              .map((name) => name.trim())
              .filter(Boolean);
            changed();
            render();
          });
          sharedField.disabled = !!t.restricted;
          const familyField = field("Family", "text", t.family, (v) => {
            if (t.restricted) {
              t.family = "";
              msg("Restricted districts cannot be claimed.");
              ui();
              return;
            }
            if (!t.family && v.trim()) {
              if (!t.opacity) t.opacity = 0.3;
              if (t.colour.toLowerCase() === "#ffffff") t.colour = "#35b879";
            }
            const previous = t.family;
            t.family = v.trim();
            if (previous !== t.family) {
              t.history = [
                ...(t.history ?? []),
                {
                  at: new Date().toISOString().slice(0, 10),
                  family: t.family,
                  note: "Family set to " + (t.family || "unassigned"),
                },
              ];
            }
            if (t.emblem && t.family) t.emblem.displayName = t.family;
            ui();
            changed();
            render();
          });
          familyField.disabled = !!t.restricted;
          if (t.restricted) {
            const note = document.createElement("p");
            note.textContent = communal(t)?.rule ?? "Restricted. This district cannot be claimed or assigned to a family.";
            note.style.cssText = "font-size:12px;line-height:1.5;color:#f0b429;margin:6px 0";
            panel.append(note);
          }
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
          const descriptionLabel = document.createElement("label");
          descriptionLabel.textContent = "Business description";
          const description = document.createElement("textarea");
          description.maxLength = 500;
          description.placeholder = "A short description of the business";
          description.value = existing?.description ?? "";
          descriptionLabel.append(description);
          panel.append(descriptionLabel);
          let photo = existing?.photo;
          const photoPreview = document.createElement("img");
          photoPreview.className = "lcn-racket-photo";
          photoPreview.alt = "Business frontage preview";
          const updatePhoto = () => {
            photoPreview.hidden = !photo;
            if (photo) photoPreview.src = photo;
            else photoPreview.removeAttribute("src");
          };
          updatePhoto();
          panel.append(photoPreview);
          const photoInput = document.createElement("input");
          photoInput.type = "file";
          photoInput.accept = "image/png,image/jpeg,image/webp";
          photoInput.hidden = true;
          panel.append(photoInput);
          button("Upload business photo", () => photoInput.click());
          button("Remove photo", () => { photo = undefined; updatePhoto(); });
          photoInput.onchange = async () => {
            const file = photoInput.files?.[0];
            if (!file || busy) return;
            photoInput.value = "";
            busy = true;
            try {
              const image = await prepareEmblem(file);
              if (!token || current() !== t || !photoPreview.isConnected) return;
              photo = image;
              updatePhoto();
              msg("Photo ready. Save racket details or place the pin, then publish.");
            } catch {
              msg("Choose a valid PNG, JPEG or WebP photo up to 10 MB.");
            } finally { busy = false; }
          };
          button(existing ? "Save racket details" : "Place racket pin", () => {
            if (busy) return;
            if (!token || !name.value.trim() || !business.value.trim()) {
              msg("Enter a racket name and business type.");
              return;
            }
            const record = {
              id: existing?.id ?? crypto.randomUUID(),
              name: name.value.trim(),
              business: business.value.trim(),
              family: family.value.trim(),
              description: description.value.trim(),
              photo,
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
          if (!isCounty(t)) {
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
          } else {
            button("Edit this county border", () => {
              countyMode = true;
              showCounties = true;
              mode = "";
              countyPoint = -1;
              countyAdd = false;
              countyEdge =
                (
                  {
                    "Lummox County": "northWest",
                    "West Kelly County": "kellyDivider",
                    "East Kelly County": "kellyDivider",
                    "Leonard County": "inland",
                    "Vice-Dale County": "cityNorth",
                    "Mariana County": "southWest",
                  } as Record<string, CountyEdge>
                )[t.name] || "inland";
              render();
              ui();
              focusCountyEdge();
            });
          }
          button("Place headquarters", () => {
            mode = "hq";
            msg("Click inside " + t.name + " to place headquarters.");
          });
          if (t.headquarters) {
            button("Remove headquarters", () => {
              delete t.headquarters;
              changed();
              render();
              ui();
            });
          }
          button("Merge with another turf", () => {
            const otherName = prompt("Merge " + t.name + " with which turf? Enter the other turf name.");
            const other = turfs.find((item) => item.name.toLowerCase() === (otherName || "").trim().toLowerCase());
            if (t.restricted || other?.restricted) {
              msg("Restricted districts cannot be merged.");
              return;
            }
            if (!other || other.id === t.id || t.border.length < 3 || other.border.length < 3) {
              msg("Choose another turf with a finished border.");
              return;
            }
            const merged = polygonParts(union([closedRing(t.border)], [closedRing(other.border)]));
            if (!merged.length) {
              msg("Those borders could not be merged.");
              return;
            }
            t.border = merged[0];
            t.extraBorders = merged.slice(1);
            turfs = turfs.filter((item) => item.id !== other.id);
            changed();
            render();
            ui();
            msg("Merged " + other.name + " into " + t.name + ". Preview, then publish.");
          });
          button("Split by drawing a piece", () => {
            if (t.restricted) {
              msg("Restricted districts cannot be split.");
              return;
            }
            mode = "split";
            splitDraft = [];
            msg("Click the piece to split off, then use Finish split.");
          });
          button("Finish split", () => {
            if (splitDraft.length < 3 || t.border.length < 3) {
              msg("Draw at least 3 points for the split piece.");
              return;
            }
            const subject = [[closedRing(t.border)]];
            const cutter = [[closedRing(splitDraft)]];
            const piece = polygonParts(difference(cutter, difference(cutter, subject)));
            const rest = polygonParts(difference(subject, cutter));
            if (!piece.length || !rest.length) {
              msg("The split piece must overlap this turf and leave the rest.");
              return;
            }
            t.border = rest[0];
            t.extraBorders = rest.slice(1);
            turfs.push({
              id: crypto.randomUUID(),
              name: t.name + " split",
              family: "",
              label: splitDraft[0],
              border: piece[0],
              extraBorders: piece.slice(1),
              colour: t.colour,
              opacity: t.opacity,
              rackets: [],
              disputed: false,
            });
            splitDraft = [];
            mode = "";
            changed();
            render();
            ui();
            msg("Split created. Rename the new turf, preview, then publish.");
          });
          button("Delete turf", () => {
            if (communal(t)) { msg("Reserved islands cannot be deleted."); return; }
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
      }
      button("Undo", () => {
        const prev = undoStack.pop();
        if (!prev) return;
        redoStack.push(snapshot());
        restoreSnapshot(prev);
        msg("Undid the last edit.");
      });
      button("Redo", () => {
        const next = redoStack.pop();
        if (!next) return;
        undoStack.push(snapshot());
        restoreSnapshot(next);
        msg("Redid the edit.");
      });
      button(previewingPublished ? "Show draft preview" : "Preview published map", () => {
        if (!previewingPublished) {
          draftBackup = snapshot();
          previewingPublished = true;
          void fetch(import.meta.env.BASE_URL + "data/lcn-turfs.json", { cache: "no-store" })
            .then((r) => r.json())
            .then((data) => {
              loadMap(data);
              render();
              ui();
              msg("Showing the published map. The draft is kept until you publish or discard.");
            });
        } else if (draftBackup) {
          previewingPublished = false;
          restoreSnapshot(draftBackup);
          msg("Showing the unpublished draft.");
        }
      });
      button("Publish changes", () => {
        if (previewingPublished) {
          msg("Return to the draft preview before publishing.");
          return;
        }
        void publish();
      });
      const restore = document.createElement("input");
      restore.type = "file";
      restore.accept = "application/json";
      restore.hidden = true;
      panel.append(restore);
      button("Import backup", () => restore.click());
      restore.onchange = async () => {
        const file = restore.files?.[0];
        if (!file) return;
        try {
          loadMap(JSON.parse(await file.text()));
          dirty = true;
          render();
          ui();
          msg("Backup loaded into the draft. Preview it, then publish if it is correct.");
        } catch (err) {
          msg(err instanceof Error ? err.message : "Backup could not be read");
        }
      };
      button("Export draft", () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(draftData(), null, 2)], { type: "application/json" }));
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
  void fetch(import.meta.env.BASE_URL + "data/lcn-families.json", { cache: "no-store" })
    .then(async (r) => {
      if (!r.ok) return;
      const data: unknown = await r.json();
      if (!Array.isArray(data)) return;
      listedFamilies = data.flatMap((raw) => {
        if (!raw || typeof raw !== "object") return [];
        const item = raw as { name?: unknown; crest?: unknown };
        if (typeof item.name !== "string" || !item.name.trim()) return [];
        return [{ name: item.name.trim(), ...(typeof item.crest === "string" ? { crest: item.crest } : {}) }];
      });
      directory?.setFamilies(listedFamilies);
    })
    .catch(() => {});
  void fetch(import.meta.env.BASE_URL + "data/lcn-turfs.json", { cache: "no-store" })
    .then(async (r) => {
      if (!r.ok) throw new Error("Could not load districts");
      if (!token) {
        const data: unknown = await r.json();
        if (!token) {
          loadMap(data);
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
    inspect(p: LngLat) {
      if (token && (countyMode || mode)) return false;
      const point = xy(p);
      const hits = turfs
        .filter((t) => t.border.length >= 3 && inside(t, point))
        .sort((a, b) => ringArea(a.border) - ringArea(b.border));
      const turf = hits.find((t) => !isCounty(t)) ?? hits[0];
      if (!turf) {
        closeInfo();
        return false;
      }
      focusPlaces([turf], turf);
      return true;
    },
    handleClick(p: LngLat) {
      if (token && countyMode) {
        if (!countyAdd) return true;
        const pts = countyEdges[countyEdge],
          target = map.project(p);
        let best = -1,
          distance = Infinity;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = map.project(ll(pts[i])),
            b = map.project(ll(pts[i + 1]));
          const dx = b.x - a.x,
            dy = b.y - a.y;
          const u = Math.max(
            0,
            Math.min(1, ((target.x - a.x) * dx + (target.y - a.y) * dy) / (dx * dx + dy * dy || 1)),
          );
          const d = Math.hypot(target.x - a.x - u * dx, target.y - a.y - u * dy);
          if (d < distance) {
            distance = d;
            best = i;
          }
        }
        if (best < 0 || distance > 45) {
          msg("Tap closer to the selected border, or zoom in.");
          return true;
        }
        const next = cloneEdges(countyEdges);
        next[countyEdge].splice(best + 1, 0, xy(p));
        countyPoint = best + 1;
        applyCountyEdit(next);
        return true;
      }
      const t = current();
      if (!showDistricts || !token || !t || !mode) return false;
      if (mode === "hq") {
        const pos = xy(p);
        if (!inside(t, pos)) {
          msg("Place headquarters inside " + t.name + ".");
          return true;
        }
        t.headquarters = pos;
        mode = "";
        changed();
        render();
        ui();
        return true;
      }
      if (mode === "split") {
        splitDraft.push(xy(p));
        msg(splitDraft.length + " split points. Use Finish split when the piece is drawn.");
        return true;
      }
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
