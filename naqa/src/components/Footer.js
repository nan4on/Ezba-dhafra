// Global footer — visible on every screen.
import { html } from "../core/html.js";
import { useStore } from "../core/store.js";

export function Footer({ home = false }) {
  const { t } = useStore();
  return html`<footer class="app-footer">
    ${home && html`<div class="foot-tagline">${t("Ezba, built for Al Dhafra", "عزبة، صُممت للظفرة")}</div>`}
    <div>
      ${t("For feedback and bug reports, contact Medtech Pioneers", "للملاحظات والإبلاغ عن الأعطال، تواصل مع Medtech Pioneers")}
    </div>
  </footer>`;
}
