// Home: the farm drawn as Liwa dunes (tap an animal or tree to open it), the
// health score as a sun that rises as jobs get done, and today's job list.
import { html, useState, useEffect, Fragment } from "../core/html.js";
import { useStore } from "../core/store.js";
import { useJobs } from "../hooks/useJobs.js";
import { groupJobs, arDays } from "../utils/jobs.js";
import { farmHealthScore } from "../utils/health.js";
import { calendarEvents } from "../utils/calendar.js";
import { getAdvisory, describeCode } from "../utils/weather.js";
import { todayISO, daysBetween } from "../utils/helpers.js";
import { Dunes, EntityArt } from "../components/Art.js";
import { JobChip, JobForm } from "../components/Jobs.js";
import { TopBar } from "../components/Nav.js";
import { Scan, Clock, Users } from "../components/Icons.js";

// Where up to three camels and three palms stand (percent of the scene).
const CAMEL_SPOTS = [{ x: 21, y: 3, s: 32 }, { x: 76, y: 2, s: 34 }, { x: 50, y: 17, s: 22 }];
const PALM_SPOTS = [{ x: 71, y: 39, s: 15 }, { x: 13, y: 31, s: 17 }, { x: 88, y: 28, s: 17 }];
const GROUPS_SHOWN = 6;

const nameOf = (type, e) => (type === "camel" ? e.name : e.code);

function Standing({ type, entity, spot, left, onOpen }) {
  const { t } = useStore();
  const name = nameOf(type, entity);
  const px = type === "camel" ? spot.s * 6 : spot.s * 7;
  return html`<button class="who" style=${{ left: spot.x + "%", bottom: `calc(${spot.y}% + 32px)`, width: `min(${spot.s}%, calc(${px}px * var(--scene-scale)))` }}
    aria-label=${left ? t(`${name}, ${left} to do`, `${name}، المهام: ${left}`) : name} onClick=${() => onOpen(type, entity.id)}>
    <${EntityArt} type=${type} entity=${entity} />
    ${(type === "camel" || left > 0) && html`<span class="who-tag"><span class="who-name">${name}</span><span class=${`count ${left ? "" : "ok"}`}>${left || "✓"}</span></span>`}
  </button>`;
}

function Upcoming({ onGoTo }) {
  const { t, camels, palms, reminders } = useStore();
  const today = todayISO();
  const soon = new Set(["vaccine", "fertilise", "pruning"]); // within 7 days these are already jobs
  const list = calendarEvents({ camels, palms, reminders })
    .filter((e) => e.status === "due" && e.date > today && !(soon.has(e.type) && daysBetween(today, e.date) <= 7))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  if (!list.length) return null;
  return html`<section>
    <h2 class="h2">${t("Coming up", "قادم")}</h2>
    ${list.map((e, i) => {
      const d = daysBetween(today, e.date);
      const body = html`<${Fragment}><span>${t(e.title, e.titleAr)}</span><span class="muted">${t(d === 1 ? "tomorrow" : `in ${d} days`, d === 1 ? "غداً" : `بعد ${arDays(d)}`)}</span><//>`;
      return e.id
        ? html`<button key=${i} class="line" onClick=${() => onGoTo(e.farmType, e.id)}>${body}</button>`
        : html`<div key=${i} class="line">${body}</div>`;
    })}
  </section>`;
}

export function HomePage({ weather, onGoTo, onGo, onAdd, onSOS, onBrand }) {
  const { t, camels, palms, dailyCare, online } = useStore();
  const { open, done, complete, undo } = useJobs();
  const [form, setForm] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [, tick] = useState(0);

  // Pick up reminders that become due while the page is open.
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 60000); return () => clearInterval(id); }, []);

  const groups = groupJobs([...open, ...done], { camels, palms });
  const leftFor = (id) => open.filter((j) => j.id === id).length;
  const order = new Map(groups.map((g, i) => [g.key, i]));
  const byNeed = (list) => list.slice().sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999)).slice(0, 3);

  const { score } = farmHealthScore({ camels, palms, dailyCare });
  const empty = !camels.length && !palms.length;
  const n = open.length;
  const heading = empty ? t("Start your farm", "ابدأ مزرعتك")
    : n ? t(`${n} ${n === 1 ? "job" : "jobs"} left today`, n === 1 ? "بقيت مهمة واحدة اليوم" : `بقي ${n} من مهام اليوم`)
    : t("All done for today", "اكتملت مهام اليوم");

  const adv = getAdvisory(weather, null);
  const sky = weather && describeCode(weather.code);
  const weatherLine = !weather ? (online ? t("Loading the Liwa weather", "جارٍ تحميل طقس ليوا") : t("No weather while offline", "الطقس غير متاح بدون اتصال"))
    : t(`${weather.temp}° in Liwa, ${sky[0].toLowerCase()}.`, `\u200e${weather.temp}°\u200e في ليوا، ${sky[2]}.`);

  function tap(job) {
    if (job.done) return undo(job);
    if (job.mode === "open") return onGoTo(job.farmType, job.id);
    if (job.mode === "form") return setForm(job);
    complete(job);
  }

  // One-tap shortcuts once the herd or grove is too big to tick one by one.
  const bulk = [["water", "camel", "Water all camels", "سقي كل الإبل"], ["food", "camel", "Feed all camels", "إطعام كل الإبل"], ["irrigation", "palm", "Water all palms", "ري كل النخيل"]]
    .map(([kind, type, en, ar]) => ({ kind, en, ar, jobs: open.filter((j) => j.kind === kind && j.farmType === type) }))
    .filter((b) => b.jobs.length > 3);

  const shown = showAll ? groups : groups.slice(0, GROUPS_SHOWN);
  const extraCamels = camels.length - 3;

  return html`<div>
    <section class="scene">
      <${Dunes} />
      <${TopBar} onSOS=${onSOS} onBrand=${onBrand} />
      <div class="scene-text">
        <h1 class="h1">${heading}</h1>
        <p>${weatherLine}${adv && adv.tone === "ok" ? " " + t("Good weather for outside work.", "طقس مناسب للعمل في الخارج.") : ""}</p>
      </div>
      ${!empty && html`<button class="sun" style=${{ "--rise": score / 100 }} onClick=${() => onGo("more")}
        aria-label=${t(`Farm health ${score} out of 100. See details`, `صحة المزرعة ${score} من 100. عرض التفاصيل`)}>
        <strong>${score}</strong><span>${t("farm health", "صحة المزرعة")}</span>
      </button>`}
      ${byNeed(palms).map((p, i) => html`<${Standing} key=${p.id} type="palm" entity=${p} spot=${PALM_SPOTS[i]} left=${leftFor(p.id)} onOpen=${onGoTo} />`)}
      ${byNeed(camels).map((c, i) => html`<${Standing} key=${c.id} type="camel" entity=${c} spot=${CAMEL_SPOTS[i]} left=${leftFor(c.id)} onOpen=${onGoTo} />`)}
      ${extraCamels > 0 && html`<button class="who-tag scene-more" onClick=${() => onGo("camel")}>${t(`+${extraCamels} more`, `+${extraCamels} أخرى`)}</button>`}
    </section>

    <div class="container home">
      <section>
        ${adv && adv.tone !== "ok" && html`<div class=${`advisory ${adv.tone}`} role="status" style=${{ marginBlockEnd: "22px" }}>
          <div><b>${t(adv.title, adv.titleAr)}</b><span>${t(adv.text, adv.textAr)}</span></div>
        </div>`}
        ${empty
          ? html`<${Fragment}>
              <h2 class="h2">${t("Add what you look after", "أضف ما ترعاه")}</h2>
              <p class="muted" style=${{ marginBlock: "6px 16px" }}>${t("Your daily jobs show up here once you add a camel or a palm.", "تظهر مهامك اليومية هنا بعد إضافة ناقة أو نخلة.")}</p>
              <div class="row gap-8 wrap">
                <button class="btn btn-primary" onClick=${() => onAdd("camel")}>${t("Add camel", "إضافة ناقة")}</button>
                <button class="btn btn-ghost" onClick=${() => onAdd("palm")}>${t("Add palm", "إضافة نخلة")}</button>
              </div>
            <//>`
          : html`<${Fragment}>
              <h2 class="h2">${t("Today's jobs", "مهام اليوم")}</h2>
              ${!groups.length && html`<p class="muted" style=${{ marginBlockStart: "8px" }}>${t("Nothing is due. New jobs appear here on their own.", "لا شيء مستحق. تظهر المهام الجديدة هنا تلقائياً.")}</p>`}
              ${bulk.length > 0 && html`<div class="tasks" style=${{ marginBlock: "14px 4px" }}>
                ${bulk.map((b) => html`<button key=${b.kind} class="btn btn-ghost" onClick=${() => b.jobs.forEach((j) => complete(j))}>${t(b.en, b.ar)} (${b.jobs.length})</button>`)}
              </div>`}
              ${shown.map((g) => html`<div key=${g.key} class="job-group">
                ${g.entity
                  ? html`<button class="job-pic" tabIndex="-1" aria-hidden="true" onClick=${() => onGoTo(g.type, g.key)}>${g.entity.photo ? html`<img src=${g.entity.photo} alt="" />` : html`<${EntityArt} type=${g.type} entity=${g.entity} />`}</button>`
                  : html`<span class="job-pic"><${Clock} size=${24} /></span>`}
                <div>
                  <h3 class="h3">${g.entity ? nameOf(g.type, g.entity) : t("Farm", "المزرعة")}${" "}${g.type === "palm" ? html`<span class="muted">${g.entity.variety}</span>` : null}</h3>
                  <div class="tasks">${g.jobs.map((j) => html`<${JobChip} key=${j.key} job=${j} onTap=${tap} />`)}</div>
                </div>
              </div>`)}
              ${groups.length > GROUPS_SHOWN && html`<button class="btn btn-ghost btn-block" style=${{ marginBlockStart: "16px" }} onClick=${() => setShowAll(!showAll)}>
                ${showAll ? t("Show fewer", "عرض أقل") : t(`Show all ${groups.length}`, `عرض الكل (${groups.length})`)}
              </button>`}
            <//>`}
      </section>

      <div class="stack" style=${{ gap: "32px" }}>
        <section class="scan-promo">
          <h2 class="h2">${t("Something looks wrong?", "لاحظت مشكلة؟")}</h2>
          <p>${t("Take a photo of the camel or palm and let the AI check it.", "صوّر الناقة أو النخلة ودع الذكاء الاصطناعي يفحصها.")}</p>
          <button class="btn" onClick=${() => onGo("scan")}><${Scan} size=${20} /> ${t("Scan now", "افحص الآن")}</button>
        </section>
        <section>
          <h2 class="h2">${t("Workers do the daily care?", "العمال يقومون بالرعاية اليومية؟")}</h2>
          <p class="muted" style=${{ marginBlock: "6px 12px" }}>${t(
            "A simple Arabic log for your workers. They mark food and water, report problems with a photo, and send you the day's report on WhatsApp.",
            "سجل عربي بسيط لعمالك. يسجلون الأكل والماء، ويبلغون عن المشاكل بصورة، ويرسلون لك تقرير اليوم على واتساب.")}</p>
          <button class="btn btn-ghost" onClick=${() => onGo("worker")}><${Users} size=${20} /> ${t("Open worker log", "افتح سجل العامل")}</button>
        </section>
        <${Upcoming} onGoTo=${onGoTo} />
      </div>
    </div>

    ${form && html`<${JobForm} job=${form} entity=${camels.find((c) => c.id === form.id)} onClose=${() => setForm(null)}
      onSave=${(v) => { complete(form, v); setForm(null); }} />`}
  </div>`;
}
