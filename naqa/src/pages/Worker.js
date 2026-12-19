// Worker mode: a simple daily log for the hired workers who do the daily care.
// Added after Milestone 3 testing: a farm owner told us he would hand Ezba to
// his workers so they log food and water every day while he follows the farm
// from home. Big buttons, Arabic first, and one tap sends the day's report to
// the owner on WhatsApp.
import { html, useState, useEffect } from "../core/html.js";
import { useStore } from "../core/store.js";
import { careForDay } from "../utils/care.js";
import { shrinkPhoto } from "../utils/photoCheck.js";
import { todayISO, uid } from "../utils/helpers.js";
import {
  buildWorkerReport, waLink, waDigits, workerLinkUrl, photoFile,
} from "../utils/workerLink.js";
import { Camera, Check, Send, Trash, Users } from "../components/Icons.js";

// Owner side: the link that sets up a worker's phone with this herd.
function WorkerLinkCard() {
  const { t, camels, settings, updateSettings, pushToast } = useStore();
  const owner = settings.ownerNumber || settings.number || "";
  const [workerNo, setWorkerNo] = useState("");
  const link = workerLinkUrl({ camels, owner, farmName: settings.farmName });
  const msg = t(
    `Salam! This is our farm's daily log. Open it every day, mark which camels ate and drank, and send me the report:\n${link}`,
    `السلام عليكم! هذا سجل المزرعة اليومي. افتحه كل يوم، سجّل أكل وشرب الإبل، وأرسل لي التقرير:\n${link}`,
  );
  async function copy() {
    try { await navigator.clipboard.writeText(link); pushToast({ tone: "ok", en: "Worker link copied", ar: "تم نسخ رابط العامل" }); }
    catch { pushToast({ tone: "warn", en: "Could not copy, use the WhatsApp button", ar: "تعذّر النسخ، استخدم زر واتساب" }); }
  }
  return html`<section class="card stack gap-12">
    <h2 class="h2 row gap-8"><${Users} size=${20} /> ${t("For the owner: set up a worker", "للمالك: إعداد العامل")}</h2>
    <p class="muted" style=${{ margin: 0 }}>${t(
      "Send this link once. It opens Ezba on the worker's phone with your camels and your WhatsApp number already in place.",
      "أرسل هذا الرابط مرة واحدة. يفتح عزبة على هاتف العامل وفيه إبلك ورقم واتساب الخاص بك.")}</p>
    <div class="field" style=${{ margin: 0 }}><label>${t("Your WhatsApp number (reports come here)", "رقم واتساب الخاص بك (تصلك التقارير عليه)")}</label>
      <input class="input" inputMode="tel" dir="ltr" value=${owner} placeholder="+971501234567"
        onInput=${(e) => updateSettings({ ownerNumber: e.target.value })} /></div>
    <div class="field" style=${{ margin: 0 }}><label>${t("Worker's WhatsApp number (optional)", "رقم واتساب العامل (اختياري)")}</label>
      <input class="input" inputMode="tel" dir="ltr" value=${workerNo} placeholder="+971551234567" onInput=${(e) => setWorkerNo(e.target.value)} /></div>
    <div class="row gap-8 wrap">
      <a class="btn btn-primary" href=${waDigits(workerNo) ? waLink(workerNo, msg) : `https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener">
        <${Send} size=${16} /> ${t("Send link on WhatsApp", "أرسل الرابط بواتساب")}</a>
      <button class="btn btn-ghost" onClick=${copy}>${t("Copy link", "نسخ الرابط")}</button>
    </div>
  </section>`;
}

function ProblemForm({ onSaved }) {
  const { t, camels, addWorkerEntry, pushToast } = useStore();
  const [camelId, setCamelId] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);

  async function pick(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    try {
      const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
      setPhoto(await shrinkPhoto(url, 640)); // small enough to keep on the phone
    } catch {
      pushToast({ tone: "warn", en: "Could not read that photo", ar: "تعذّرت قراءة الصورة" });
    }
    setBusy(false);
  }

  function save() {
    if (!note.trim() && !photo) {
      pushToast({ tone: "warn", en: "Write what you saw or add a photo", ar: "اكتب ما لاحظته أو أضف صورة" });
      return;
    }
    const camel = camels.find((c) => c.id === camelId);
    addWorkerEntry({ kind: "problem", camelId: camel ? camel.id : null, camelName: camel ? camel.name : "", note: note.trim(), photo });
    setNote(""); setPhoto(""); setCamelId("");
    pushToast({ tone: "ok", en: "Problem saved. Send the report so the owner sees it.", ar: "تم حفظ المشكلة. أرسل التقرير ليراها المالك." });
    onSaved && onSaved();
  }

  return html`<section class="card stack gap-12">
    <h2 class="h2">${t("Something wrong?", "هل توجد مشكلة؟")}</h2>
    <div class="field" style=${{ margin: 0 }}><label>${t("Which camel", "أي ناقة")}</label>
      <select class="select input" value=${camelId} onChange=${(e) => setCamelId(e.target.value)}>
        <option value="">${t("Whole farm / not sure", "المزرعة كلها / غير متأكد")}</option>
        ${camels.map((c) => html`<option key=${c.id} value=${c.id}>${c.name}</option>`)}
      </select></div>
    <div class="field" style=${{ margin: 0 }}><label>${t("What did you see?", "ماذا لاحظت؟")}</label>
      <textarea class="input" rows="3" value=${note} onInput=${(e) => setNote(e.target.value)}
        placeholder=${t("e.g. limping, not eating, swelling", "مثال: تعرج، لا تأكل، تورم")}></textarea></div>
    ${photo && html`<div class="worker-photo"><img src=${photo} alt=${t("Problem photo", "صورة المشكلة")} />
      <button class="btn btn-ghost btn-sm" onClick=${() => setPhoto("")}><${Trash} size=${14} /> ${t("Remove", "حذف")}</button></div>`}
    <div class="row gap-8 wrap">
      <label class="btn btn-ghost">
        <${Camera} size=${18} /> ${busy ? t("Loading…", "جارٍ التحميل…") : photo ? t("Change photo", "تغيير الصورة") : t("Add photo", "أضف صورة")}
        <input type="file" accept="image/*" capture="environment" hidden onChange=${pick} />
      </label>
      <button class="btn btn-primary" onClick=${save}>${t("Save problem", "حفظ المشكلة")}</button>
    </div>
  </section>`;
}

export function WorkerPage({ setup, onSetupDone }) {
  const s = useStore();
  const { t, camels, dailyCare, toggleCare, settings, updateSettings, workerLog, addWorkerEntry, removeWorkerEntry, pushToast } = s;
  const day = todayISO();
  const [litres, setLitres] = useState("");
  const [sending, setSending] = useState(false);

  // Arabic first. They can still switch with the button at the top. On the
  // owner's phone it is only for this page, so the rest of the app keeps its language.
  useEffect(() => {
    if (setup || settings.workerPhone) return;
    s.setPageLang("ar");
    return () => s.setPageLang(null);
  }, []); // eslint-disable-line

  // A worker link was opened: take the owner's herd list and number.
  useEffect(() => {
    if (!setup) return;
    s.importWorkerSetup(setup);
    s.setLang("ar");
    pushToast({ tone: "ok", en: `Set up for ${setup.farmName || "the farm"}: ${setup.camels.length} camels`, ar: `تم الإعداد لـ ${setup.farmName || "المزرعة"}: ${setup.camels.length} من الإبل` });
    onSetupDone && onSetupDone();
  }, [setup]); // eslint-disable-line

  const owner = settings.ownerNumber || settings.number || "";
  const todays = workerLog.filter((e) => e.day === day);
  const litresToday = todays.filter((e) => e.kind === "water").reduce((n, e) => n + Number(e.litres || 0), 0);
  const problems = todays.filter((e) => e.kind === "problem");
  const done = (c, key) => !!careForDay(dailyCare, c.id, day)[key]?.done;
  const allDone = (key) => camels.length > 0 && camels.every((c) => done(c, key));
  const markAll = (key) => camels.forEach((c) => { if (!done(c, key)) toggleCare(c.id, key); });

  function addLitres() {
    const n = Number(litres);
    if (!(n > 0)) return;
    addWorkerEntry({ kind: "water", litres: n });
    setLitres("");
  }

  async function send() {
    if (!waDigits(owner)) {
      pushToast({ tone: "warn", en: "Add the owner's WhatsApp number first", ar: "أضف رقم واتساب المالك أولاً" });
      return;
    }
    const text = buildWorkerReport({ camels, dailyCare, log: workerLog, workerName: settings.workerName, farmName: settings.farmName, day });
    setSending(true);
    // With problem photos, use the phone's share sheet so the photos go too.
    const withPhotos = problems.filter((p) => p.photo);
    try {
      if (withPhotos.length && navigator.canShare) {
        const files = await Promise.all(withPhotos.map((p, i) => photoFile(p.photo, `ezba-problem-${i + 1}.jpg`)));
        if (navigator.canShare({ files, text })) {
          await navigator.share({ files, text });
          addWorkerEntry({ kind: "sent" });
          setSending(false);
          return;
        }
      }
    } catch (e) {
      if (e && e.name === "AbortError") { setSending(false); return; }
    }
    window.open(waLink(owner, text), "_blank", "noopener");
    addWorkerEntry({ kind: "sent" });
    setSending(false);
  }

  const sentToday = todays.some((e) => e.kind === "sent");

  return html`<div class="container page-pad worker">
    <h1 class="h1">${t("Worker daily log", "سجل العامل اليومي")}</h1>
    <p class="muted" style=${{ marginBlock: "4px 18px" }}>${day}${settings.farmName ? ` · ${settings.farmName}` : ""}</p>

    <div class="worker-grid">
      <div class="stack gap-16">
        <section class="card stack gap-12">
          <div class="field" style=${{ margin: 0 }}><label>${t("Your name", "اسمك")}</label>
            <input class="input" value=${settings.workerName || ""} onInput=${(e) => updateSettings({ workerName: e.target.value })}
              placeholder=${t("Worker name", "اسم العامل")} /></div>
          <div class="field" style=${{ margin: 0 }}><label>${t("Owner's WhatsApp number", "رقم واتساب المالك")}</label>
            <input class="input" inputMode="tel" dir="ltr" value=${owner} placeholder="+971501234567"
              onInput=${(e) => updateSettings({ ownerNumber: e.target.value })} /></div>
        </section>

        <section class="card stack gap-12">
          <div class="row between wrap gap-8">
            <h2 class="h2">${t("Food and water today", "الأكل والماء اليوم")}</h2>
            ${camels.length > 1 && html`<div class="row gap-8 wrap">
              <button class="btn btn-ghost btn-sm" disabled=${allDone("food")} onClick=${() => markAll("food")}>${t("All ate", "الكل أكل")}</button>
              <button class="btn btn-ghost btn-sm" disabled=${allDone("water")} onClick=${() => markAll("water")}>${t("All drank", "الكل شرب")}</button>
            </div>`}
          </div>
          ${!camels.length && html`<p class="muted">${t("No camels yet. Ask the owner to send you the worker link.", "لا توجد إبل بعد. اطلب من المالك إرسال رابط العامل.")}</p>`}
          ${camels.map((c) => html`<div key=${c.id} class="worker-row">
            <span class="worker-name">${c.name}</span>
            <button class=${`worker-tick ${done(c, "food") ? "on" : ""}`} aria-pressed=${done(c, "food")} onClick=${() => toggleCare(c.id, "food")}>
              ${done(c, "food") ? html`<${Check} size=${20} />` : "🌾"} ${t("Ate", "أكلت")}</button>
            <button class=${`worker-tick ${done(c, "water") ? "on" : ""}`} aria-pressed=${done(c, "water")} onClick=${() => toggleCare(c.id, "water")}>
              ${done(c, "water") ? html`<${Check} size=${20} />` : "💧"} ${t("Drank", "شربت")}</button>
          </div>`)}
          <div class="field" style=${{ margin: "6px 0 0" }}><label>${t("Water given (litres)", "كمية الماء (لتر)")}</label>
            <div class="row gap-8">
              <input class="input" type="number" min="0" inputMode="numeric" value=${litres} onInput=${(e) => setLitres(e.target.value)} placeholder="200" />
              <button class="btn btn-ghost" onClick=${addLitres}>${t("Add", "أضف")}</button>
            </div>
            ${litresToday > 0 && html`<span class="muted">${t(`Today: ${litresToday} L`, `اليوم: ${litresToday} لتر`)}</span>`}
          </div>
        </section>
      </div>

      <div class="stack gap-16">
        <${ProblemForm} />
        ${problems.length > 0 && html`<section class="card stack gap-8">
          <h2 class="h2">${t("Problems today", "مشاكل اليوم")}</h2>
          ${problems.map((p) => html`<div key=${p.id} class="line">
            <span class="row gap-8">${p.photo && html`<img class="worker-thumb" src=${p.photo} alt="" />`}
              <span><b>${p.camelName || t("Farm", "المزرعة")}</b><br /><span class="muted">${p.note}</span></span></span>
            <button class="btn btn-ghost btn-icon" aria-label=${t("Delete", "حذف")} onClick=${() => removeWorkerEntry(p.id)}><${Trash} size=${16} /></button>
          </div>`)}
        </section>`}

        <section class="card stack gap-12 worker-send">
          <button class="btn btn-primary btn-block worker-big" disabled=${sending} onClick=${send}>
            <${Send} size=${20} /> ${t("Send today's report to the owner", "أرسل تقرير اليوم للمالك")}</button>
          <span class="muted" style=${{ textAlign: "center" }}>${sentToday
            ? t("Report sent today. You can send it again after changes.", "تم إرسال التقرير اليوم. يمكنك إعادة إرساله بعد أي تغيير.")
            : t("Opens WhatsApp with the report ready. Works offline too: WhatsApp sends it when the signal comes back.", "يفتح واتساب والتقرير جاهز. يعمل بدون إنترنت أيضاً: يرسله واتساب عند عودة الإشارة.")}</span>
        </section>

        ${!setup && !settings.workerPhone && html`<${WorkerLinkCard} />`}
      </div>
    </div>
  </div>`;
}
