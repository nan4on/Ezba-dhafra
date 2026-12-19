// More: everything that isn't needed every day — score details, weather,
// spending, calendar, reminders, contacts and settings.
import { html, useState } from "../core/html.js";
import { useStore } from "../core/store.js";
import { FarmHealthCard } from "../components/FarmHealthCard.js";
import { WeatherWidget } from "../components/WeatherWidget.js";
import { AdvisoryBanner } from "../components/AdvisoryBanner.js";
import { WeatherHistory } from "../components/WeatherHistory.js";
import { ContactsModal } from "../components/Contacts.js";
import { CAT_AR, isThisMonth, byCategory, sumAmount } from "../utils/expenses.js";
import { Calendar, Clock, Users, Settings as Gear, Moon } from "../components/Icons.js";

function Spending({ onExpenses }) {
  const { t, lang, expenses } = useStore();
  const month = expenses.filter((e) => isThisMonth(e.date));
  const cats = byCategory(month).sort((a, b) => b.amount - a.amount);
  const max = cats.length ? cats[0].amount : 1;
  const total = sumAmount(month).toLocaleString("en");
  return html`<section class="card">
    <h2 class="h2">${t("Spent this month", "مصروفات هذا الشهر")}</h2>
    <div class="big-num">${t(`AED ${total}`, `${total} درهم`)}</div>
    ${cats.map((c) => html`<div key=${c.category} class="spend">
      <span>${lang === "ar" ? CAT_AR[c.category] : c.category}</span>
      <span class="prog"><span style=${{ width: (c.amount / max) * 100 + "%", background: "var(--dune-3)" }}></span></span>
      <span>${c.amount.toLocaleString("en")}</span>
    </div>`)}
    <div class="row gap-8 wrap" style=${{ marginBlockStart: "14px" }}>
      <button class="btn btn-ghost btn-sm" onClick=${() => onExpenses("camel")}>${t("Camel expenses", "مصروفات الإبل")}</button>
      <button class="btn btn-ghost btn-sm" onClick=${() => onExpenses("palm")}>${t("Palm expenses", "مصروفات النخيل")}</button>
    </div>
  </section>`;
}

export function MorePage({ weather, onCalendar, onWorker, onReminders, onSettings, onExpenses }) {
  const { t, theme, toggleTheme } = useStore();
  const [contacts, setContacts] = useState(false);
  const rows = [
    { icon: Users, label: t("Worker daily log", "سجل العامل اليومي"), run: onWorker },
    { icon: Calendar, label: t("Calendar", "التقويم"), run: onCalendar },
    { icon: Clock, label: t("Reminders", "التذكيرات"), run: onReminders },
    { icon: Users, label: t("Vet and farm contacts", "جهات الاتصال البيطرية"), run: () => setContacts(true) },
    { icon: Gear, label: t("Settings and WhatsApp", "الإعدادات وواتساب"), run: onSettings },
  ];
  return html`<div class="container page-pad">
    <h1 class="h1" style=${{ marginBlockEnd: "20px" }}>${t("More", "المزيد")}</h1>
    <div class="more">
      <div class="stack gap-16">
        <section class="card menu">
          ${rows.map((r) => html`<button key=${r.label} class="line" onClick=${r.run}><span class="row gap-12"><${r.icon} size=${20} /> ${r.label}</span><span class="chev flip-rtl" aria-hidden="true">›</span></button>`)}
          <label class="line"><span class="row gap-12"><${Moon} size=${20} /> ${t("Dark mode", "الوضع الليلي")}</span>
            <span class="switch"><input type="checkbox" checked=${theme === "dark"} onChange=${toggleTheme} /><span class="track"></span></span></label>
        </section>
        <${Spending} onExpenses=${onExpenses} />
      </div>
      <div class="stack gap-16">
        <${FarmHealthCard} />
        <${WeatherWidget} weather=${weather} loading=${!weather} />
        <${AdvisoryBanner} weather=${weather} farmType=${null} />
        <${WeatherHistory} />
      </div>
    </div>
    ${contacts && html`<${ContactsModal} onClose=${() => setContacts(false)} />`}
  </div>`;
}
