import { Marker, type Map as GLMap, type GeoJSONSource, type LngLat } from "maplibre-gl";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { lngLatToUnits, unitsToLngLat } from "./coords";

type XY = [number, number];
type Turf = { id: string; name: string; family: string; label: XY; border: XY[]; colour: string; opacity: number };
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
      typeof t.colour !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(t.colour) ||
      typeof t.opacity !== "number" ||
      !(t.opacity >= 0 && t.opacity <= 1)
    )
      throw new Error("Invalid turf entry");
    ids.add(t.id);
    return {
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
export function createTurfEditor(map: GLMap, embed: boolean) {
  let turfs: Turf[] = [],
    selected = "",
    token = "",
    sha: string | undefined;
  let mode: "label" | "border" | "" = "",
    visible = true,
    dirty = false,
    busy = false;
  let marks: Marker[] = [];
  const collection = (): FeatureCollection => ({
    type: "FeatureCollection",
    features: turfs.flatMap((t) => {
      const p = t.border.map(ll);
      const properties = { colour: t.colour, opacity: t.opacity, id: t.id };
      const f: Feature<Geometry>[] = [];
      if (p.length >= 3)
        f.push({ type: "Feature", properties, geometry: { type: "Polygon", coordinates: [[...p, p[0]]] } });
      else if (p.length === 2)
        f.push({ type: "Feature", properties, geometry: { type: "LineString", coordinates: p } });
      return f;
    }),
  });
  map.addSource(source, { type: "geojson", promoteId: "id", data: collection() });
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
      paint: {
        "line-color": ["case", ["==", ["get", "colour"], "#ffffff"], "#F5EFE6", ["get", "colour"]],
        "line-width": 1.5,
        "line-dasharray": [5 / 1.5, 6 / 1.5],
        "line-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 0.95, 0.5],
      },
    },
    before,
  );
  let hovered: string | undefined;
  function hover(id?: string) {
    if (hovered === id) return;
    if (hovered) map.setFeatureState({ source, id: hovered }, { hover: false });
    hovered = id;
    if (id) map.setFeatureState({ source, id }, { hover: true });
  }
  map.on("mousemove", source + "-fill", (e) => {
    const id = e.features?.[0]?.id;
    hover(typeof id === "string" ? id : undefined);
  });
  map.on("mouseleave", source + "-fill", () => hover());
  const current = () => turfs.find((t) => t.id === selected);
  const paint = () => {
    void map.getSource<GeoJSONSource>(source)!.setData(collection());
  };
  const panel = document.createElement("section");
  panel.setAttribute("aria-label", "LCN turf editor");
  Object.assign(panel.style, {
    position: "absolute",
    top: "12px",
    right: "56px",
    zIndex: "10",
    width: "250px",
    maxWidth: "calc(100% - 72px)",
    maxHeight: "75%",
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
      input.max = "1";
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
    msg("Unpublished changes");
  }
  function render() {
    paint();
    marks.forEach((m) => m.remove());
    marks = [];
    for (const t of turfs) {
      if (visible || token) {
        const el = document.createElement("div");
        el.className = "place-label";
        const span = document.createElement("span");
        span.textContent = t.name;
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
      if (token && t.id === selected)
        t.border.forEach((p, i) => {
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
            t.border[i] = xy(m.getLngLat());
            paint();
          });
          m.on("dragend", changed);
          el.ondblclick = (e) => {
            e.stopPropagation();
            e.preventDefault();
            t.border.splice(i, 1);
            changed();
            render();
          };
          marks.push(m);
        });
    }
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
      } else if (r.status !== 404) throw new Error("Cannot read current turfs.");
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
    if (turfs.some((t) => t.border.length > 0 && t.border.length < 3)) {
      msg("Finish or clear incomplete borders first.");
      return;
    }
    busy = true;
    msg("Publishing to GitHub…");
    try {
      const bytes = new TextEncoder().encode(JSON.stringify(parse(turfs), null, 2) + "\n");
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
      dirty = false;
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
        mode = "label";
        changed();
        render();
        ui();
        msg("Click the map to place the label, or drag it.");
      });
      const t = current();
      if (t) {
        field("Name", "text", t.name, (v) => {
          if (v.trim()) {
            t.name = v.trim();
            changed();
            render();
            ui();
          }
        });
        field("Family", "text", t.family, (v) => {
          t.family = v.trim();
          changed();
          render();
        });
        field("Colour", "color", t.colour, (v) => {
          t.colour = v;
          changed();
          render();
        });
        field("Opacity", "range", String(t.opacity), (v) => {
          t.opacity = Number(v);
          changed();
        });
        button("Place label", () => {
          mode = "label";
          msg("Click the map to move the label.");
        });
        button("Draw / add vertices", () => {
          mode = "border";
          msg("Click map for each vertex. Drag points to edit; double-click a point to remove.");
        });
        button("Finish border", () => {
          if (t.border.length < 3) {
            msg("At least 3 vertices needed.");
            return;
          }
          mode = "";
          msg("Border ready. Drag vertices to refine.");
        });
        button("Undo vertex", () => {
          t.border.pop();
          changed();
          render();
        });
        button("Clear border", () => {
          if (confirm("Clear this turf's border?")) {
            t.border = [];
            changed();
            render();
          }
        });
        button("Delete turf", () => {
          if (confirm("Delete " + t.name + "?")) {
            turfs = turfs.filter((a) => a.id !== t.id);
            selected = turfs[0]?.id || "";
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
      if (r.ok && !token) {
        const data = parse(await r.json());
        if (!token) {
          turfs = data;
          render();
        }
      }
    })
    .catch(() => {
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
      if (!token || !t || !mode) return false;
      if (mode === "label") {
        t.label = xy(p);
        mode = "";
      } else {
        t.border.push(xy(p));
      }
      changed();
      render();
      return true;
    },
  };
}
