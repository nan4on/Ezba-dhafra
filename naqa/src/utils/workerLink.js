// Worker mode helpers. There is no shared database, so two things carry data
// between the owner's phone and a worker's phone:
//   1. A worker link the owner sends once on WhatsApp. It holds the camel names
//      and the owner's number, so the worker's phone gets the same herd list.
//   2. The daily report the worker sends back to the owner on WhatsApp.
import { careForDay } from "./care.js";
import { todayISO } from "./helpers.js";

// Unicode-safe, URL-safe base64.
const toB64 = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64 = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

export function workerLinkUrl({ camels, owner, farmName }) {
  const data = { o: owner || "", f: farmName || "", c: camels.map((c) => [c.id, c.name]) };
  return `${location.origin}${location.pathname}#/worker/${toB64(JSON.stringify(data))}`;
}

// Returns { owner, farmName, camels: [{id, name}] } or null.
export function readWorkerSetup(payload) {
  try {
    const d = JSON.parse(fromB64(payload));
    return { owner: d.o || "", farmName: d.f || "", camels: (d.c || []).map(([id, name]) => ({ id, name })) };
  } catch {
    return null;
  }
}

// A camel record with only what the worker link carries. The owner keeps the full record.
export const minimalCamel = ({ id, name }) => ({
  id, name, breed: "", age: "", weight: 0, status: "healthy", notes: "",
  weightLog: [], vaccines: [], feeding: "", tagNumber: "", photo: "", gender: "female",
});

// WhatsApp wants the number as digits only, with the country code.
// UAE numbers typed the local way (050 123 4567) get 971 added.
export const waDigits = (n) => String(n || "").replace(/[^\d]/g, "")
  .replace(/^00/, "").replace(/^0(?=\d)/, "971").replace(/^9710/, "971").replace(/^(5\d{8})$/, "971$1");

export function waLink(number, text) {
  const d = waDigits(number);
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}

// The daily report, in Arabic, for the owner.
export function buildWorkerReport({ camels, dailyCare, log, workerName, farmName, day = todayISO() }) {
  const rec = (c) => careForDay(dailyCare, c.id, day);
  const fed = camels.filter((c) => rec(c).food?.done);
  const watered = camels.filter((c) => rec(c).water?.done);
  const notFed = camels.filter((c) => !rec(c).food?.done).map((c) => c.name);
  const notWatered = camels.filter((c) => !rec(c).water?.done).map((c) => c.name);
  const todays = log.filter((e) => e.day === day);
  const litres = todays.filter((e) => e.kind === "water").reduce((s, e) => s + Number(e.litres || 0), 0);
  const problems = todays.filter((e) => e.kind === "problem");

  const lines = [
    `🐪 عزبة | Ezba — تقرير العامل اليومي`,
    farmName ? `🏡 ${farmName}` : null,
    `📅 ${day}${workerName ? ` · 👤 ${workerName}` : ""}`,
    "",
    `🌾 أكلت: ${fed.length}/${camels.length}${notFed.length ? ` (لم تأكل: ${notFed.join("، ")})` : ""}`,
    `💧 شربت: ${watered.length}/${camels.length}${notWatered.length ? ` (لم تشرب: ${notWatered.join("، ")})` : ""}`,
    litres ? `🚰 الماء المستخدم اليوم: ${litres} لتر` : null,
    "",
    problems.length
      ? `⚠️ مشاكل (${problems.length}):\n` + problems.map((p) => `• ${p.camelName || "المزرعة"}: ${p.note || "بدون وصف"}${p.photo ? " 📷" : ""}`).join("\n")
      : `✅ لا توجد مشاكل اليوم`,
  ];
  return lines.filter((l) => l !== null).join("\n");
}

// Turns a stored data-URL photo into a File for the phone's share sheet.
export async function photoFile(dataUrl, name) {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], name, { type: blob.type || "image/jpeg" });
}
