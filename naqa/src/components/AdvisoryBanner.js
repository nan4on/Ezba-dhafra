// Weather-derived, farm-aware advisory banner.
import { html } from "../core/html.js";
import { getAdvisory } from "../utils/weather.js";
import { useStore } from "../core/store.js";
import { Bell } from "./Icons.js";

export function AdvisoryBanner({ weather, farmType }) {
  const { t } = useStore();
  const adv = getAdvisory(weather, farmType);
  if (!adv) return null;
  return html`<div class=${`advisory ${adv.tone} fade-in`} role="status">
    <${Bell} size=${20} />
    <div><b>${t(adv.title, adv.titleAr)}</b><span>${t(adv.text, adv.textAr)}</span></div>
  </div>`;
}
