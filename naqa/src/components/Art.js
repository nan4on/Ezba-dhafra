// Drawn camel and palm used on the home scene, list cards and as the
// placeholder when an animal or tree has no photo.
import { html } from "../core/html.js";

// Coat colours by breed: [near side, far legs].
const COAT = {
  Majaheem: ["#3b2a22", "#241813"],
  Sofor: ["#b9793a", "#8d5823"],
  Awarik: ["#f3e3c3", "#cdb68c"],
  Homor: ["#a4502c", "#7d3a1d"],
  Shaele: ["#d9ae72", "#b18748"],
  Other: ["#c99a5b", "#a1763d"],
};

export function CamelArt({ breed, ...rest }) {
  const [coat, far] = COAT[breed] || COAT.Other;
  return html`<svg viewBox="0 0 200 160" aria-hidden="true" ...${rest}>
    <g fill="none" stroke=${far} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
      <path class="leg leg-2" d="M52 92 46 118 50 153" /><path class="leg leg-1" d="M126 90 132 118 129 153" />
    </g>
    <path fill=${coat} d="M27 78C28 62 44 57 58 55 70 53 76 27 92 27s21 25 33 31c10 4 18 0 22-11 4-12 5-22 12-28 5-5 12-6 19-3l13 6c5 2 5 9-1 10l-14 1c-6 1-7 5-9 12-4 17-11 38-28 46-12 6-28 8-42 8-20 0-38 0-52-6-11-4-18-8-18-15Z" />
    <path fill=${coat} d="m160 20-5-9 11 5z" />
    <g fill="none" stroke=${coat} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
      <path class="leg leg-1" d="M40 88 34 118 38 153" /><path class="leg leg-2" d="M114 92 118 120 115 153" />
    </g>
    <path fill="none" stroke=${coat} strokeWidth="4" strokeLinecap="round" d="M28 74c-7 8-8 18-7 30" />
    <path fill="#d3134a" d="M60 57c10-3 17-32 32-32 16 0 20 26 33 33l-4 26c-18 7-42 7-58 1z" />
    <path fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="6 5" d="M62 70c20 7 42 7 61 0" />
    <circle cx="176" cy="22" r="2" fill=${breed === "Awarik" ? "#3b2a22" : "#fff"} />
  </svg>`;
}

export function PalmArt({ healthy = true, ...rest }) {
  const top = healthy ? "#0a8f62" : "#7fae2a";
  const low = healthy ? "#077250" : "#93b93d";
  return html`<svg viewBox="0 0 160 200" aria-hidden="true" ...${rest}>
    <path fill="none" stroke="#8a5a1c" strokeWidth="13" strokeLinecap="round" d="M74 192c-2-46 0-86 6-122" />
    <path fill=${top} d="M80 70C60 34 26 34 6 66c22-14 46-14 74 4ZM80 70c20-36 54-36 74-4-22-14-46-14-74 4ZM80 70C76 30 50 8 26 14c24 8 40 26 54 56ZM80 70c4-40 30-62 54-56-24 8-40 26-54 56Z" />
    <path fill=${low} d="M80 70C48 62 24 82 24 118c12-24 30-40 56-48ZM80 70c32-8 56 12 56 48-12-24-30-40-56-48Z" />
    <g fill="#ffb700" stroke="#b86a00" strokeWidth="1.5">
      <ellipse cx="67" cy="84" rx="6" ry="9" /><ellipse cx="93" cy="84" rx="6" ry="9" />
      <ellipse cx="62" cy="98" rx="6" ry="9" /><ellipse cx="98" cy="98" rx="6" ry="9" />
    </g>
  </svg>`;
}

// Picks the right drawing for a stored camel or palm.
export function EntityArt({ type, entity, ...rest }) {
  return type === "camel"
    ? html`<${CamelArt} breed=${entity.breed} ...${rest} />`
    : html`<${PalmArt} healthy=${entity.status === "healthy"} ...${rest} />`;
}

// Liwa dunes, stretched to fill their parent. Shared by the start page and home.
export function Dunes() {
  return html`<svg class="dunes" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
    <path fill="var(--dune-1)" d="M0 372C150 300 260 330 400 366S720 300 1000 350V600H0Z" />
    <path fill="var(--dune-2)" d="M0 452C180 480 330 380 520 420S820 480 1000 410V600H0Z" />
    <path fill="var(--dune-3)" opacity=".55" d="M520 420C640 440 700 520 1000 500V410C860 470 640 450 520 420Z" />
    <path fill="var(--dune-3)" d="M0 548C260 500 460 590 700 552S920 530 1000 540V600H0Z" />
  </svg>`;
}
