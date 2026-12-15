// Job chips shared by the home screen: tap to finish, tap again to undo.
import { html, useState } from "../core/html.js";
import { useStore } from "../core/store.js";
import { todayISO } from "../utils/helpers.js";
import { X } from "./Icons.js";

export function JobChip({ job, onTap }) {
  const { t } = useStore();
  const cls = `task ${job.late && !job.done ? "late" : ""} ${job.mode === "open" ? "open" : ""}`;
  return html`<button class=${cls} aria-pressed=${job.mode === "open" ? null : !!job.done} onClick=${() => onTap(job)}>${t(job.en, job.ar)}</button>`;
}

// Asks for the one value a vaccine or weight job needs before it can be ticked.
export function JobForm({ job, entity, onSave, onClose }) {
  const { t } = useStore();
  const [value, setValue] = useState("");
  const vaccine = job.kind === "vaccine";
  const title = vaccine ? t(`${job.name} vaccine given today`, `أُعطي لقاح ${job.name} اليوم`) : t("Today's weight", "وزن اليوم");

  function submit(e) {
    e.preventDefault();
    if (vaccine) return onSave(value);
    const kg = Number(value);
    if (kg > 0) onSave(kg);
  }

  return html`<div class="overlay" onClick=${onClose}>
    <form class="modal stack gap-12" role="dialog" aria-label=${title} onClick=${(e) => e.stopPropagation()} onSubmit=${submit}>
      <div class="row between" style=${{ flexWrap: "nowrap", gap: "10px" }}>
        <h3 style=${{ margin: 0 }}>${entity.name}: ${title}</h3>
        <button type="button" class="btn btn-ghost btn-icon" onClick=${onClose} aria-label=${t("Close", "إغلاق")}><${X} size=${16} /></button>
      </div>
      <div class="field" style=${{ margin: 0 }}>
        <label for="job-value">${vaccine ? t("Next dose date, if you know it", "تاريخ الجرعة القادمة إن كنت تعرفه") : t("Weight (kg)", "الوزن (كجم)")}</label>
        ${vaccine
          ? html`<input id="job-value" class="input" type="date" min=${todayISO()} value=${value} onInput=${(e) => setValue(e.target.value)} />`
          : html`<input id="job-value" class="input" type="number" min="1" step="any" inputMode="decimal" required autoFocus value=${value} onInput=${(e) => setValue(e.target.value)} />`}
      </div>
      <button class="btn btn-primary">${vaccine ? t("Mark as given", "تسجيل اللقاح") : t("Save weight", "حفظ الوزن")}</button>
    </form>
  </div>`;
}
