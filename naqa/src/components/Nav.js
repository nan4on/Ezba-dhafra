// Main navigation: bottom bar on phones, side rail on wide screens.
import { html } from "../core/html.js";
import { useStore } from "../core/store.js";
import { Home, Camel, Scan, Palm, Menu } from "./Icons.js";

export function Nav({ active, onGo }) {
  const { t } = useStore();
  const items = [
    { key: "home", icon: Home, label: t("Home", "الرئيسية") },
    { key: "camel", icon: Camel, label: t("Camels", "الإبل") },
    { key: "scan", icon: Scan, label: t("Scan", "فحص") },
    { key: "palm", icon: Palm, label: t("Palms", "النخيل") },
    { key: "more", icon: Menu, label: t("More", "المزيد") },
  ];
  return html`<nav class="nav" aria-label=${t("Main", "القائمة الرئيسية")}>
    <span class="nav-brand">${t("NAQA", "ناقة")}</span>
    ${items.map(({ key, icon: Icon, label }) => html`<button key=${key} class=${`nav-item nav-${key}`}
      aria-current=${active === key ? "page" : null} onClick=${() => onGo(key)}>
      <span class="nav-ico"><${Icon} size=${22} stroke=${1.9} /></span>${label}
    </button>`)}
  </nav>`;
}

// Brand (replays the start page), language switch and SOS. On top of every page.
export function TopBar({ onSOS, onBrand }) {
  const { t, lang, setLang } = useStore();
  return html`<div class="topbar no-print">
    <button class="topbar-brand" aria-label=${t("NAQA, show the start page", "ناقة، عرض صفحة البداية")} onClick=${onBrand}>${t("NAQA", "ناقة")}</button>
    <span class="row gap-8">
      <button class="pill" onClick=${() => setLang(lang === "ar" ? "en" : "ar")}>${lang === "ar" ? "English" : "العربية"}</button>
      <button class="pill pill-sos" aria-label=${t("Emergency contacts", "أرقام الطوارئ")} onClick=${onSOS}>SOS</button>
    </span>
  </div>`;
}

export function BackBar({ onBack, children }) {
  const { t } = useStore();
  return html`<div class="row between no-print" style=${{ marginBlock: "10px 6px" }}>
    <button class="back-link" onClick=${onBack}><${ArrowBack} /> ${t("Back", "رجوع")}</button>
    <div class="row gap-8 wrap">${children}</div>
  </div>`;
}

// Arrow that points the right way in both reading directions.
export function ArrowBack() {
  return html`<svg class="flip-rtl" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>`;
}
