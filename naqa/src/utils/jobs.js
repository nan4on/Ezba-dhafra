// Turns alerts into short jobs for the home screen ("Water", "Prune, 3 days late").
// The rules for WHAT is due live in alerts.js — this file only words and groups them.
import { allAlerts, isUrgent, SEVERITY } from "./alerts.js";

// How a job is completed:
//   tap  — done in one tap   |  form — needs one value first
//   open — can't be ticked off, opens the profile instead
const MODE = { vaccine: "form", weight: "form", weightloss: "open", health: "open", disease: "open" };

export const arDays = (n) => (n === 1 ? "يوم" : n === 2 ? "يومين" : n <= 10 ? `${n} أيام` : `${n} يوماً`);
const enDays = (n) => `${n} day${n === 1 ? "" : "s"}`;

// d = days until due (negative = late).
function due(d) {
  if (d < 0) return [`, ${enDays(-d)} late`, `، متأخر ${arDays(-d)}`];
  if (d === 0) return [" today", " اليوم"];
  return [` in ${enDays(d)}`, ` بعد ${arDays(d)}`];
}

function wording(a) {
  const d = a.days;
  switch (a.kind) {
    case "water":
    case "food": {
      const base = a.kind === "water" ? ["Water", "ماء"] : ["Food", "علف"];
      return d >= 2 && d !== Infinity ? [`${base[0]}, missed for ${enDays(d)}`, `${base[1]}، فات منذ ${arDays(d)}`] : base;
    }
    case "vaccine": { const w = due(d); return [`${a.name} vaccine${w[0]}`, `لقاح ${a.name}${w[1]}`]; }
    case "weight": return ["Weigh", "قياس الوزن"];
    case "weightloss": return [`Lost ${a.loss}% weight, check`, `فقدت ${a.loss}% من الوزن، افحصها`];
    case "health": return ["Marked sick, check", "مريضة، افحصها"];
    case "irrigation":
      return d >= 3 && d !== Infinity ? [`Water, ${enDays(d)} dry`, `ري، بلا ماء منذ ${arDays(d)}`] : ["Water", "ري"];
    case "fertilise": { const w = due(d); return [`Fertilise${w[0]}`, `تسميد${w[1]}`]; }
    case "pruning": { const w = due(d); return [`Prune${w[0]}`, `تقليم${w[1]}`]; }
    case "inspection": return ["Inspect", "فحص النخلة"];
    case "disease": return ["Signs of disease, check", "مؤشر مرض، افحصها"];
    default: return [a.subject, a.subject];
  }
}

// A herd with nothing logged yet isn't an emergency, so it isn't marked red.
function isLate(a) {
  if ((a.kind === "water" || a.kind === "food" || a.kind === "irrigation") && a.days === Infinity) return false;
  return isUrgent(a) || ((a.kind === "vaccine" || a.kind === "fertilise") && a.days < 0);
}

export function openJobs(data) {
  return allAlerts(data).map((a) => {
    const [en, ar] = wording(a);
    const ref = a.refId || a.reminderId || "";
    return { key: `${a.id || "farm"}:${a.kind}:${ref}`, farmType: a.farmType, id: a.id, kind: a.kind, ref, en, ar,
      name: a.name, late: isLate(a), rank: SEVERITY[a.severity].rank, mode: MODE[a.kind] || "tap" };
  });
}

// One group per camel / palm (plus one for general reminders), worst first.
// Done jobs count towards the order so nothing jumps while ticking jobs off.
export function groupJobs(jobs, { camels, palms }) {
  const groups = new Map();
  for (const j of jobs) {
    const list = j.farmType === "camel" ? camels : j.farmType === "palm" ? palms : [];
    const entity = list.find((x) => x.id === j.id) || null;
    const key = entity ? j.id : "farm";
    if (!groups.has(key)) groups.set(key, { key, entity, type: entity ? j.farmType : "farm", jobs: [], late: 0 });
    const g = groups.get(key);
    g.jobs.push(j);
    if (j.late) g.late++;
  }
  const out = [...groups.values()];
  for (const g of out) g.jobs.sort((a, b) => b.late - a.late || a.rank - b.rank || a.key.localeCompare(b.key));
  return out.sort((a, b) => b.late - a.late || b.jobs.length - a.jobs.length);
}
