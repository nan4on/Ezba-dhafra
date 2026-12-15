// Today's jobs plus the actions to tick them off and undo them. Every action
// writes to the same farm records the profile pages use.
import { useStore } from "../core/store.js";
import { openJobs } from "../utils/jobs.js";
import { todayISO, uid } from "../utils/helpers.js";

const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const dropLast = (list, match) => {
  const i = list.map(match).lastIndexOf(true);
  return i < 0 ? list : [...list.slice(0, i), ...list.slice(i + 1)];
};

export function useJobs() {
  const s = useStore();
  const { camels, palms, dailyCare, reminders, doneJobs, setDoneJobs } = s;

  const open = openJobs({ camels, palms, dailyCare, reminders });
  const openKeys = new Set(open.map((j) => j.key));
  const done = doneJobs.filter((j) => j.day === todayISO() && !openKeys.has(j.key));

  function complete(job, value) {
    const today = todayISO();
    const c = camels.find((x) => x.id === job.id);
    const p = palms.find((x) => x.id === job.id);
    let old = null; // what undo needs to restore
    switch (job.kind) {
      case "water":
      case "food":
        s.toggleCare(job.id, job.kind);
        break;
      case "vaccine": {
        const v = c.vaccines.find((x) => x.id === job.ref);
        old = { date: v.date, next: v.next };
        s.updateCamel(c.id, { vaccines: c.vaccines.map((x) => (x.id === v.id ? { ...x, date: today, next: value || "" } : x)) });
        break;
      }
      case "weight":
        old = { weight: c.weight, kg: value };
        s.updateCamel(c.id, { weight: value, weightLog: [...(c.weightLog || []), { date: today, kg: value }] });
        break;
      case "irrigation": {
        const litres = Number(p.litresPerSession) || 120; // same default as the irrigation page
        old = { litres };
        s.updatePalm(p.id, { irrigationLog: [...(p.irrigationLog || []), { date: today, litres }] });
        break;
      }
      case "fertilise":
      case "pruning": {
        const prune = job.kind === "pruning";
        const id = uid("t");
        old = prune ? { id, patch: { lastPruning: p.lastPruning, nextPruning: p.nextPruning } } : { id, patch: { nextFertilise: p.nextFertilise } };
        s.updatePalm(p.id, {
          treatments: [...(p.treatments || []), { id, date: today, type: prune ? "Pruning" : "Fertilisation", note: "" }],
          ...(prune ? { lastPruning: today, nextPruning: inDays(182) } : { nextFertilise: inDays(60) }), // same intervals as the palm profile
        });
        break;
      }
      case "inspection":
        old = { patch: { lastInspection: p.lastInspection } };
        s.updatePalm(p.id, { lastInspection: today });
        break;
      case "reminder":
        s.updateReminder(job.ref, { done: today });
        break;
      default:
        return;
    }
    setDoneJobs((l) => [...l.filter((x) => x.key !== job.key), { ...job, done: true, day: today, old }]);
  }

  function undo(job) {
    const c = camels.find((x) => x.id === job.id);
    const p = palms.find((x) => x.id === job.id);
    const { old } = job;
    switch (job.kind) {
      case "water":
      case "food":
        s.toggleCare(job.id, job.kind);
        break;
      case "vaccine":
        s.updateCamel(c.id, { vaccines: c.vaccines.map((x) => (x.id === job.ref ? { ...x, ...old } : x)) });
        break;
      case "weight":
        s.updateCamel(c.id, { weight: old.weight, weightLog: dropLast(c.weightLog, (w) => w.date === job.day && w.kg === old.kg) });
        break;
      case "irrigation":
        s.updatePalm(p.id, { irrigationLog: dropLast(p.irrigationLog, (i) => i.date === job.day && i.litres === old.litres) });
        break;
      case "fertilise":
      case "pruning":
        s.updatePalm(p.id, { ...old.patch, treatments: p.treatments.filter((x) => x.id !== old.id) });
        break;
      case "inspection":
        s.updatePalm(p.id, old.patch);
        break;
      case "reminder":
        s.updateReminder(job.ref, { done: null });
        break;
    }
    setDoneJobs((l) => l.filter((x) => x.key !== job.key));
  }

  // Skip done jobs whose camel or palm has since been deleted.
  const exists = (j) => !j.id || j.kind === "reminder" || camels.some((x) => x.id === j.id) || palms.some((x) => x.id === j.id);
  return { open, done: done.filter(exists), complete, undo };
}
