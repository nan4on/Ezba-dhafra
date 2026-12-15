// Start page: the sun rises over the Liwa dunes and a small caravan walks in.
// It covers the home screen, whose dunes are the same drawing, so when the
// sunrise ends the scene settles into the dashboard. A tap or key skips ahead.
import { html, useState, useEffect, useRef } from "../core/html.js";
import { useStore } from "../core/store.js";
import { CamelArt, PalmArt, Dunes } from "../components/Art.js";

const KEY = "naqa.intro"; // once per visit, so a refresh goes straight to the farm
const PLAY_MS = 4800; // the sunrise in intro.css takes about 4.2s
const LEAVE_MS = 900;

export function shouldShowIntro() {
  try { return !location.hash && !sessionStorage.getItem(KEY); } catch { return !location.hash; }
}

const STARS = [[8, 9], [17, 22], [26, 6], [34, 17], [43, 10], [57, 5], [63, 20], [72, 11], [81, 24], [90, 7], [94, 18], [49, 27], [12, 33], [87, 35]];

export function Intro({ onDone }) {
  const { t } = useStore();
  const [leaving, setLeaving] = useState(false);
  const box = useRef(null);
  const still = useRef(matchMedia("(prefers-reduced-motion: reduce)").matches).current;

  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    if (box.current) box.current.focus({ preventScroll: true });
    const skip = () => setLeaving(true);
    const timer = setTimeout(skip, still ? 1800 : PLAY_MS);
    window.addEventListener("keydown", skip);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", skip);
      document.documentElement.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    try { sessionStorage.setItem(KEY, "1"); } catch {}
    const timer = setTimeout(onDone, still ? 0 : LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  return html`<section ref=${box} tabIndex="-1" class=${`intro ${leaving ? "leaving" : ""}`} aria-label=${t("Welcome to Ezba", "مرحباً بك في عزبة")} onClick=${() => setLeaving(true)}>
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

    <div class="intro-text">
      <h1><span lang="ar">عزبة</span><span lang="en">Ezba</span></h1>
      <p>${t("Every camel. Every palm.\nCared for, every day.", "كل ناقة وكل نخلة،\nفي رعايتك كل يوم.")}</p>
    </div>
  </section>`;
}
