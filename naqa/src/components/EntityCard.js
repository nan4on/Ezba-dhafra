// Picture card for one camel or palm in the list pages.
import { html } from "../core/html.js";
import { useStore } from "../core/store.js";
import { statusMeta } from "../utils/alerts.js";
import { EntityArt } from "./Art.js";

function Line({ values }) {
  if (!values || values.length < 2) return null;
  const lo = Math.min(...values), span = Math.max(...values) - lo || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 96 + 2},${36 - ((v - lo) / span) * 30}`).join(" ");
  const down = values[values.length - 1] < values[0];
  return html`<svg class="spark" viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true">
    <polyline points=${pts} fill="none" stroke=${down ? "var(--danger)" : "var(--ok)"} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
  </svg>`;
}

export function EntityCard({ type, entity, title, subtitle, left, series, foot, onOpen }) {
  const { t } = useStore();
  const m = statusMeta[entity.status] || statusMeta.healthy;
  return html`<button class="entity" onClick=${() => onOpen(entity.id)}>
    <span class="entity-pic">${entity.photo ? html`<img src=${entity.photo} alt="" />` : html`<${EntityArt} type=${type} entity=${entity} class=${type} />`}</span>
    <span class="entity-body">
      <span class="entity-row"><b>${title}</b><span class=${`badge ${m.tone}`}>${t(m.en, m.ar)}</span></span>
      <span class="entity-row muted"><span>${subtitle}</span>${left > 0 && html`<span class="todo">${t(`${left} to do`, `المهام: ${left}`)}</span>`}</span>
      <${Line} values=${series} />
      <span class="entity-row"><span>${foot[0]}</span><span class="muted">${foot[1]}</span></span>
    </span>
  </button>`;
}
