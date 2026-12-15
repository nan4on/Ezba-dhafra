// Photo check (second opinion). The server asks a vision model whether the photo
// really shows a camel / palm and which signs are visible. combine() then weighs
// that against our own trained model. Pure logic, no UI.

const WEAK = 0.6; // below this our own model is close to guessing

// Shrink before upload: faster on farm connections, and the model needs no more.
export function shrinkPhoto(dataUrl, max = 1024) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * k));
      c.height = Math.max(1, Math.round(img.height * k));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => reject(new Error("Could not decode image"));
    img.src = dataUrl;
  });
}

// True for a covered lens, a blank wall or a pitch-dark photo. Works offline.
export function isBlank(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 48;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, 48, 48);
      const { data } = ctx.getImageData(0, 0, 48, 48);
      let sum = 0, sq = 0;
      const n = 48 * 48;
      for (let i = 0; i < data.length; i += 4) {
        const l = 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2];
        sum += l; sq += l * l;
      }
      resolve(Math.sqrt(Math.max(0, sq / n - (sum / n) ** 2)) < 5);
    };
    img.onerror = () => resolve(false);
    img.src = dataUrl;
  });
}

// Returns the check, or null when it is unavailable (offline, no key, limit reached).
export async function checkPhoto(dataUrl, type) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 28000);
  try {
    const res = await fetch("/api/photo-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: await shrinkPhoto(dataUrl), type }),
      signal: ctl.signal,
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// --- outcomes that are not a diagnosis: no confidence, nothing to save ---
const retake = (condition, conditionAr, recommendation, recommendationAr, extra = {}) => ({
  unsure: true, condition, conditionAr, recommendation, recommendationAr,
  confidence: null, concerns: [], vetRequired: false, ...extra,
});

export const blankPhoto = () => retake(
  "Nothing to see in this photo", "لا يظهر شيء في الصورة",
  "The photo is blank or too dark. Take it again in good light.", "الصورة فارغة أو مظلمة. التقطها مرة أخرى في إضاءة جيدة.");

const wrongSubject = (type) => type === "camel"
  ? retake("No camel found", "لم يتم العثور على ناقة", "This doesn't look like a camel. Take a clear photo of the whole animal or the affected area.", "لا تبدو هذه ناقة. التقط صورة واضحة للحيوان كاملاً أو للمنطقة المصابة.")
  : retake("No palm found", "لم يتم العثور على نخلة", "This doesn't look like a date palm. Take a clear photo of the fronds, trunk or crown.", "لا تبدو هذه نخلة. التقط صورة واضحة للسعف أو الجذع أو القمة.");

const notClear = () => retake(
  "Not sure", "غير متأكد",
  "The photo isn't clear enough to judge. Move closer, hold steady and take another one in daylight.", "الصورة غير واضحة بما يكفي للحكم. اقترب وثبّت يدك والتقط صورة أخرى في ضوء النهار.");

const disagree = (type, own, vision) => {
  const [who, whoAr] = type === "camel" ? ["a vet", "طبيباً بيطرياً"] : ["an agronomist", "مختصاً زراعياً"];
  return retake("Not sure", "غير متأكد",
    `The two checks don't agree. Take another photo in daylight, and ask ${who} if you are worried.`,
    `لم يتفق الفحصان. التقط صورة أخرى في ضوء النهار، واسأل ${whoAr} إذا كنت قلقاً.`,
    // Keep the vet warning when the camel model saw high risk.
    { ...details(vision), vetRequired: type === "camel" && own.vetRequired });
};

const details = (v) => v.health === "signs"
  ? { signs: v.signs_en, signsAr: v.signs_ar, cause: v.cause_en, causeAr: v.cause_ar }
  : {};

// own: result of our trained model. vision: checkPhoto() result or null.
export function combine(type, own, vision) {
  const result = weigh(type, own, vision);
  // The palm model answers ~100% even for a blank wall, so its number would mislead.
  return type === "palm" ? { ...result, confidence: null } : result;
}

function weigh(type, own, vision) {
  if (!vision) {
    // Only our own model answered: accept it unless it was close to guessing.
    return own.confidence < WEAK ? notClear() : { ...own, checks: "own" };
  }
  if (!vision.shows_subject) return wrongSubject(type);
  if (!vision.clear && vision.health !== "signs") return notClear();

  const sure = vision.confidence !== "low";
  const ownSick = own.concerns.length > 0;
  const seesSigns = vision.health === "signs";
  const both = { ...own, ...details(vision), checks: "both" };

  // Visible signs that need someone today are never hidden behind "not sure".
  if (seesSigns && sure && vision.urgent) return { ...both, ...expertNow(type), concerns: own.concerns };
  const agree = vision.health !== "unclear" && seesSigns === ownSick;
  if (agree) return both;
  // The photo check couldn't tell. The camel model can stand alone when it is
  // fairly sure; the palm model can't, it calls almost anything diseased.
  if (vision.health === "unclear" || !sure) return type === "camel" && own.confidence >= WEAK ? both : notClear();
  // The palm model was trained on too few photos and calls healthy palms sick,
  // so a confident photo check decides for palms.
  if (type === "palm" && vision.confidence === "high") return { ...palmVerdict(seesSigns), ...details(vision), checks: "vision" };
  return disagree(type, own, vision);
}

const palmVerdict = (sick) => sick
  ? { condition: "Signs of disease", conditionAr: "علامات مرض", concerns: [{ name: "Signs of disease", severity: "high" }], vetRequired: true,
      recommendation: "Look closely at the fronds, crown and trunk for the signs listed here, and ask an agronomist.",
      recommendationAr: "افحص السعف والقمة والجذع عن قرب بحثاً عن العلامات المذكورة، واستشر مختصاً زراعياً." }
  : { condition: "Looks healthy", conditionAr: "تبدو سليمة", concerns: [], vetRequired: false,
      recommendation: "No signs of disease seen in this photo. Keep up regular watering and fertilising, and scan again if anything changes.",
      recommendationAr: "لا تظهر علامات مرض في هذه الصورة. استمر في الري والتسميد المنتظم، وأعد الفحص إذا تغيّر شيء." };

const expertNow = (type) => type === "camel"
  ? { condition: "Needs a vet", conditionAr: "تحتاج إلى طبيب بيطري", confidence: null, vetRequired: true,
      recommendation: "The photo shows signs that shouldn't wait. Keep the camel apart from the herd, in shade with water, and call a vet today.",
      recommendationAr: "تظهر في الصورة علامات لا تحتمل الانتظار. اعزل الناقة عن القطيع في الظل مع الماء واتصل بالطبيب البيطري اليوم." }
  : { condition: "Needs an expert", conditionAr: "تحتاج إلى مختص", confidence: null, vetRequired: true,
      recommendation: "The photo shows signs that shouldn't wait. Don't move cuttings or offshoots from this palm, and call an agronomist today.",
      recommendationAr: "تظهر في الصورة علامات لا تحتمل الانتظار. لا تنقل الفسائل أو المخلفات من هذه النخلة واتصل بمختص زراعي اليوم." };
