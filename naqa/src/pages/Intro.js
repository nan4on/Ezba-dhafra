// Start page: the sun rises over the Liwa dunes and a small caravan walks in.
// It covers the home screen, whose dunes are the same drawing, so opening the
// farm simply settles this scene into the dashboard.
import { html, useState, useEffect, useRef } from "../core/html.js";
import { useStore } from "../core/store.js";
import { CamelArt, PalmArt, Dunes } from "../components/Art.js";
import { Scan } from "../components/Icons.js";

const KEY = "naqa.intro"; // once per visit, so a refresh goes straight to the farm
const LEAVE_MS = 900;

export function shouldShowIntro() {
  try { return !location.hash && !sessionStorage.getItem(KEY); } catch { return !location.hash; }
}

const STARS = [[8, 9], [17, 22], [26, 6], [34, 17], [43, 10], [57, 5], [63, 20], [72, 11], [81, 24], [90, 7], [94, 18], [49, 27], [12, 33], [87, 35]];

export function Intro({ onDone }) {
  const { t, lang, setLang } = useStore();
  const [leaving, setLeaving] = useState(null); // where to go next
  const box = useRef(null);

  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    if (box.current) box.current.focus({ preventScroll: true }); // keyboard and screen readers start here
    return () => { document.documentElement.style.overflow = ""; };
  }, []);

  function open(to) {
    if (leaving) return;
    try { sessionStorage.setItem(KEY, "1"); } catch {}
    setLeaving(to);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (to === "scan") onDone("scan", false); // already waiting underneath when this fades
    setTimeout(() => onDone(to, true), still ? 0 : LEAVE_MS);
  }

  return html`<section ref=${box} tabIndex="-1" class=${`intro ${leaving ? `leaving to-${leaving}` : ""}`} aria-label=${t("Welcome", "مرحباً")}>
    <div class="intro-night" aria-hidden="true">
      ${STARS.map(([x, y], i) => html`<i key=${i} style=${{ left: x + "%", top: y + "%", animationDelay: (i % 5) * 0.4 + "s" }}></i>`)}
    </div>
    <div class="intro-sun" aria-hidden="true"></div>
    <${Dunes} />
    <div class="intro-palms" aria-hidden="true"><${PalmArt} /><${PalmArt} /><${PalmArt} /></div>
    <div class="caravan" aria-hidden="true">
      <${CamelArt} breed="Awarik" class="calf" />
      <${CamelArt} breed="Sofor" />
      <${CamelArt} breed="Majaheem" />
    </div>

    <button class="pill intro-lang" onClick=${() => setLang(lang === "ar" ? "en" : "ar")}>${lang === "ar" ? "English" : "العربية"}</button>
    <div class="intro-text">
      <h1><span lang="ar">ناقة</span><span lang="en">NAQA</span></h1>
      <p>${t("Every camel. Every palm.\nCared for, every day.", "كل ناقة وكل نخلة،\nفي رعايتك كل يوم.")}</p>
    </div>
    <div class="intro-actions">
      <button class="btn btn-primary" onClick=${() => open("home")}>${t("Open my farm", "افتح مزرعتي")}</button>
      <button class="btn intro-scan" onClick=${() => open("scan")}><${Scan} size=${20} /> ${t("Scan a photo", "افحص صورة")}</button>
    </div>
  </section>`;
}
