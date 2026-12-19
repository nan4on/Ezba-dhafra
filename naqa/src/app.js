// Root component: state-based router + shared layout chrome
// (navigation, top bar, toasts, onboarding, reminders, settings, footer).
import { html, useState, useEffect } from "./core/html.js";
import { StoreProvider, useStore } from "./core/store.js";
import { useWeather } from "./hooks/useWeather.js";
import { themeForNow } from "./utils/weather.js";
import { todayISO } from "./utils/helpers.js";
import { routeFromHash } from "./utils/deeplink.js";
import { computeSummary } from "./utils/summary.js";
import { shouldSendDaily, buildDailyMessage, dispatchWhatsApp, flushWhatsAppQueue } from "./utils/whatsapp.js";
import { Nav, TopBar } from "./components/Nav.js";
import { SOSModal } from "./components/SOSModal.js";
import { Chatbot } from "./components/Chatbot.js";
import { OfflineBanner } from "./components/OfflineBanner.js";
import { Toaster } from "./components/Toaster.js";
import { Onboarding } from "./components/Onboarding.js";
import { RemindersModal } from "./components/Reminders.js";
import { SettingsModal } from "./components/Settings.js";
import { Footer } from "./components/Footer.js";
import { Intro, shouldShowIntro } from "./pages/Intro.js";
import { HomePage } from "./pages/Home.js";
import { MorePage } from "./pages/More.js";
import { CamelFarm } from "./pages/CamelFarm.js";
import { PalmFarm } from "./pages/PalmFarm.js";
import { ScanPage } from "./pages/ScanPage.js";
import { CalendarPage } from "./pages/Calendar.js";
import { WorkerPage } from "./pages/Worker.js";

function Shell() {
  const { data: weather } = useWeather();
  const { camels, palms, dailyCare, settings, updateSettings, pushToast, justReconnected, theme, setTheme } = useStore();
  // route: { name, openId, addPrefill, adding, tab } — honour a QR deep link on first load.
  // `visit` changes on every navigation so a farm page starts fresh from the menu.
  const [route, setRoute] = useState(() => ({ visit: 0, ...(routeFromHash() || { name: "home" }) }));
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [intro, setIntro] = useState(shouldShowIntro);

  const go = (name, extra) => setRoute((r) => ({ name, visit: r.visit + 1, ...extra }));
  const onNav = (key) => go(key === "scan" ? (route.name === "palm" ? "scan-palm" : "scan-camel") : key);
  const goToProfile = (farm, id) => go(farm === "palm" ? "palm" : "camel", { openId: id });
  const setOpen = (id) => setRoute((r) => ({ ...r, openId: id }));
  const openSOS = () => setSosOpen(true);
  const playIntro = () => { go("home"); setIntro(true); };

  // Every page opens at the top.
  useEffect(() => { window.scrollTo(0, 0); }, [route.visit, route.openId]);

  // Respond to QR deep links arriving while the app is already open.
  useEffect(() => {
    const onHash = () => { const r = routeFromHash(); if (r) go(r.name, r); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const isScan = route.name.startsWith("scan-");
  const farmType = route.name === "camel" || route.name === "palm" ? route.name : null;

  // On first load: maybe auto-send the daily WhatsApp. (Due reminders are
  // listed with today's jobs on the home page.)
  useEffect(() => {
    const today = todayISO();
    if (shouldSendDaily(settings)) {
      const msg = buildDailyMessage(computeSummary({ camels, palms, dailyCare }));
      dispatchWhatsApp(settings.number, settings.apiKey, msg)
        .then((res) => {
          updateSettings({ lastSent: today });
          pushToast(res.queued
            ? { tone: "warn", en: "Offline — daily summary will send when connection restored", ar: "غير متصل — سيُرسل الملخص عند عودة الاتصال" }
            : { tone: "ok", en: "Daily WhatsApp summary sent", ar: "تم إرسال ملخص واتساب اليومي" });
        })
        .catch(() => {});
    }
  }, []); // eslint-disable-line

  // Flush any queued WhatsApp messages when connectivity returns (Feature 2).
  useEffect(() => {
    if (!justReconnected) return;
    flushWhatsAppQueue().then((n) => {
      if (n > 0) pushToast({ tone: "ok", en: `Sent ${n} queued WhatsApp message${n > 1 ? "s" : ""}`, ar: `تم إرسال ${n} رسالة مؤجلة` });
    });
  }, [justReconnected]); // eslint-disable-line

  // Auto dark mode at sunset (Feature 3). Re-checks now + every 10 min while
  // auto mode is enabled. Manual theme toggles disable auto (see store).
  useEffect(() => {
    if (!settings.autoDark || !weather) return;
    function check() {
      const want = themeForNow(weather);
      if (!want || want === theme) return;
      setTheme(want);
      pushToast(want === "dark"
        ? { tone: "info", en: "Switched to dark mode (sunset in Liwa)", ar: "تم التحويل للوضع الليلي (غروب ليوا)" }
        : { tone: "info", en: "Switched to light mode (sunrise in Liwa)", ar: "تم التحويل للوضع النهاري (شروق ليوا)" });
    }
    check();
    const id = setInterval(check, 10 * 60 * 1000);
    return () => clearInterval(id);
  }, [settings.autoDark, weather, theme]); // eslint-disable-line

  const farmProps = {
    openId: route.openId, onOpen: setOpen, onBack: () => setOpen(null),
    addPrefill: route.addPrefill, startAdding: route.adding, startTab: route.tab,
  };

  return html`<div class="app">
    <${Nav} active=${isScan ? "scan" : route.name === "calendar" || route.name === "worker" ? "more" : route.name} onGo=${onNav} />
    <main class="page">
      <${OfflineBanner} />
      ${route.name !== "home" && html`<div class="container"><${TopBar} onSOS=${openSOS} onBrand=${playIntro} /></div>`}

      ${route.name === "home" && html`<${HomePage} weather=${weather} onGoTo=${goToProfile} onGo=${onNav} onAdd=${(f) => go(f, { adding: true })} onSOS=${openSOS} onBrand=${playIntro} />`}
      ${route.name === "camel" && html`<div class="container"><${CamelFarm} key=${route.visit} ...${farmProps} /></div>`}
      ${route.name === "palm" && html`<div class="container"><${PalmFarm} key=${route.visit} ...${farmProps} /></div>`}
      ${isScan && html`<${ScanPage} key=${route.visit} type=${route.name.slice(5)} onType=${(f) => go(`scan-${f}`)}
        onAddToFarm=${(f, notes) => go(f, { addPrefill: notes })} />`}
      ${route.name === "calendar" && html`<${CalendarPage} onBack=${() => go("more")} onGoTo=${goToProfile} />`}
      ${route.name === "more" && html`<${MorePage} weather=${weather} onCalendar=${() => go("calendar")} onWorker=${() => go("worker")}
        onReminders=${() => setRemindersOpen(true)} onSettings=${() => setSettingsOpen(true)} onExpenses=${(f) => go(f, { tab: "expenses" })} />`}
      ${route.name === "worker" && html`<${WorkerPage} setup=${route.setup}
        onSetupDone=${() => { history.replaceState(null, "", location.pathname + "#/worker"); setRoute((r) => ({ ...r, setup: null })); }} />`}

      <${Footer} home=${route.name === "home"} />
    </main>

    <div class="fab-wrap"><${Chatbot} farmType=${farmType} /></div>
    <${Toaster} />
    ${!intro && html`<${Onboarding} />`}
    ${intro && html`<${Intro} onDone=${() => setIntro(false)} />`}
    ${sosOpen && html`<${SOSModal} onClose=${() => setSosOpen(false)} />`}
    ${remindersOpen && html`<${RemindersModal} onClose=${() => setRemindersOpen(false)} />`}
    ${settingsOpen && html`<${SettingsModal} onClose=${() => setSettingsOpen(false)} />`}
  </div>`;
}

export function App() {
  return html`<${StoreProvider}><${Shell} /><//>`;
}
