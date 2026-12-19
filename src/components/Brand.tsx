import { useApp } from "../state";
import { t } from "../i18n";

export function Brand() {
  const app = useApp();
  return (
    <div class="brand">
      <h1 class="brand-title" style={{ margin: "0", "line-height": "1" }}>
        <span style={{ display: "block", "font-size": "64px", "font-weight": "900" }}>
          <span style={{ color: "#009246" }}>L</span>
          <span style={{ color: "#ffffff" }}>C</span>
          <span style={{ color: "#ce2b37" }}>N</span>
        </span>
        <span style={{ display: "block", "font-size": "12px", "margin-top": "6px" }}>
          COMMUNITY TURF MAP<sup>™</sup>
        </span>
      </h1>
      <button class="icon-btn" type="button" aria-label={t("hidePanel")} onClick={() => app.setPanelOpen(false)}>
        ×
      </button>
    </div>
  );
}
