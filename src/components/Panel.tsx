import { createEffect, untrack } from "solid-js";
import { useApp } from "../state";
import { Brand } from "./Brand";
import { t } from "../i18n";

export function Panel() {
  const app = useApp();

  createEffect(
    () => app.state.panel.open,
    (open) => {
      document.body.classList.toggle("closed", !open);
      const timer = setTimeout(() => untrack(app.map)?.invalidate(), 260);
      return () => clearTimeout(timer);
    },
  );

  return (
    <>
      <aside id="side" aria-label="LCN Turf Map">
        <header>
          <Brand />
        </header>
      </aside>
      <button
        type="button"
        class="side-toggle"
        aria-label={t(app.state.panel.open ? "hidePanel" : "filters")}
        onClick={() => app.setPanelOpen(!app.state.panel.open)}
      >
        <span aria-hidden="true">{app.state.panel.open ? "‹" : "›"}</span>
      </button>
    </>
  );
}
