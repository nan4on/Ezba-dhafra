// Quick scan: check any camel or palm by photo. Nothing is saved unless the
// farmer chooses to add it to the farm.
import { html, useState } from "../core/html.js";
import { useStore } from "../core/store.js";
import { DiagnosisTool } from "../components/Diagnosis.js";
import { resultToNote } from "../utils/diagnosis.js";
import { Plus } from "../components/Icons.js";

export function ScanPage({ type, onType, onAddToFarm }) {
  const { t } = useStore();
  const [result, setResult] = useState(null);
  const [round, setRound] = useState(0); // remounts the tool to clear it

  return html`<div class="container page-pad stack gap-16" style=${{ maxWidth: "620px" }}>
    <div>
      <h1 class="h1">${t("Scan", "فحص")}</h1>
      <p class="muted" style=${{ margin: "6px 0 0" }}>${t("Check a camel or palm from a photo. Nothing is saved unless you add it.", "افحص ناقة أو نخلة من صورة. لا يُحفظ شيء إلا إذا أضفته.")}</p>
    </div>

    <div class="seg">
      <button aria-pressed=${type === "camel"} onClick=${() => onType("camel")}>${t("Camel", "ناقة")}</button>
      <button aria-pressed=${type === "palm"} onClick=${() => onType("palm")}>${t("Palm", "نخلة")}</button>
    </div>

    <${DiagnosisTool} key=${round} type=${type} onResult=${(r) => setResult(r)} />

    ${result &&
      html`<div class="row gap-8 wrap">
        <button class="btn btn-primary grow" onClick=${() => onAddToFarm(type, resultToNote(result, type))}>
          <${Plus} size=${16} /> ${t("Add to my farm", "أضف إلى مزرعتي")}
        </button>
        <button class="btn btn-ghost grow" onClick=${() => { setResult(null); setRound(round + 1); }}>${t("Discard", "تجاهل")}</button>
      </div>`}
  </div>`;
}
