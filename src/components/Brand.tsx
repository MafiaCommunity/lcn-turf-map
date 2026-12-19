import { useApp } from "../state";
import { t } from "../i18n";

export function Brand() {
  const app = useApp();
  return (
    <div class="brand">
      <h1 class="brand-title">
        <img
          src={`${import.meta.env.BASE_URL}lcn-logo.png`}
          alt="LCN Community Turf Map"
          style={{ display: "block", width: "100%", "max-width": "220px", height: "auto" }}
        />
      </h1>
      <button class="icon-btn" type="button" aria-label={t("hidePanel")} onClick={() => app.setPanelOpen(false)}>
        ×
      </button>
    </div>
  );
}
