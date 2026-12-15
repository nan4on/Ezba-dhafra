import { html, useState, useEffect } from "../core/html.js";
import { useStore } from "../core/store.js";
import { shrinkPhoto } from "../utils/photoCheck.js";
import { runDiagnosisModel, preloadPalmModel, preloadCamelModel } from "../utils/diagnosis.js";
import { Camera, Image as Gallery, Camel, Palm, Check, AlertTriangle, FileText } from "./Icons.js";

export function DiagnosisResult({ result }) {
  const { t } = useStore();
  const pct = Math.round((result.confidence || 0) * 100);
  const healthy = !result.unsure && !result.vetRequired && (result.concerns || []).length === 0;
  const signs = t(result.signs || [], result.signsAr || result.signs || []);
  const rec = t(
    result.recommendation || "",
    result.recommendationAr || result.recommendation || ""
  );
  return html`<div class="card stack gap-12 fade-in">
    <div class="row gap-12" style=${{ alignItems: "center" }}>
      <span class="avatar" style=${{ background: healthy ? "var(--palm)" : result.unsure ? "var(--ink-soft)" : "var(--sadu)", width: "44px", height: "44px" }}>
        ${healthy ? html`<${Check} size=${22} />` : html`<${AlertTriangle} size=${22} />`}
      </span>
      <div class="grow">
        <div class="muted" style=${{ fontSize: "12.5px" }}>${t("Scan result", "نتيجة الفحص")}</div>
        <div style=${{ fontWeight: 800, fontSize: "20px", fontFamily: "var(--font-head)" }}>${t(result.condition, result.conditionAr || result.condition)}</div>
      </div>
    </div>

    ${result.confidence != null && html`<div class="stack gap-4">
      <div class="row between" style=${{ fontSize: "13px" }}>
        <span class="muted">${t("Confidence", "نسبة الثقة")}</span>
        <span style=${{ fontWeight: 700 }}>${pct}%</span>
      </div>
      <div class="conf-bar"><span style=${{ width: pct + "%" }}></span></div>
    </div>`}

    ${(signs.length > 0 || result.cause) &&
      html`<div class="stack gap-4">
        <div class="muted" style=${{ fontSize: "13px" }}>${t("Seen in the photo", "ما يظهر في الصورة")}</div>
        ${signs.length > 0 && html`<ul style=${{ margin: 0, paddingInlineStart: "20px", lineHeight: 1.6 }}>${signs.map((x, i) => html`<li key=${i}>${x}</li>`)}</ul>`}
        ${result.cause && html`<div>${t("Possible cause", "السبب المحتمل")}: <b>${t(result.cause, result.causeAr || result.cause)}</b></div>`}
      </div>`}

    <div style=${{ background: "var(--surface-2)", borderRadius: "10px", padding: "12px 14px" }}>
      <div class="muted" style=${{ fontSize: "13px", marginBlockEnd: "2px" }}>${t("Recommendation", "التوصية")}</div>
      <div>${rec}</div>
    </div>

    ${result.vetRequired &&
      html`<div class="vet-banner"><${AlertTriangle} size=${18} /> ${t("Expert visit needed", "زيارة مختص مطلوبة")}</div>`}

    ${!result.unsure && html`<div class="muted" style=${{ fontSize: "13px" }}>${result.checks === "vision"
      ? t("Based on the online photo check. Our trained palm model disagreed. Not an expert's diagnosis.", "بناءً على فحص الصورة عبر الإنترنت. لم يتفق معه نموذجنا المدرّب للنخيل. ليست تشخيصاً من مختص.")
      : result.checks === "both"
      ? t("Checked twice: our trained model and an online photo check. Not a vet's diagnosis.", "فُحصت مرتين: نموذجنا المدرّب وفحص الصورة عبر الإنترنت. ليست تشخيصاً بيطرياً.")
      : t("Our trained model only, so treat it as a hint. The online photo check wasn't available, try again in a minute.", "نموذجنا المدرّب فقط، فاعتبرها إشارة أولية. فحص الصورة عبر الإنترنت غير متاح، حاول بعد دقيقة.")}</div>`}
  </div>`;
}

// type: "camel" | "palm". onSave(result) optional → shows Save button.
// onResult(result) optional → notifies parent (used by Quick Scan).
export function DiagnosisTool({ type, onSave, onResult }) {
  const { t, online } = useStore();
  const [image, setImage] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const Icon = type === "camel" ? Camel : Palm;

  // Start downloading TF.js + model weights as soon as the diagnosis card is
  // visible so that by the time the user picks an image, the model is ready.
  useEffect(() => {
    if (type === "palm") preloadPalmModel();
    if (type === "camel") preloadCamelModel();
  }, []);

  if (!online)
    return html`<div class="vet-banner" style=${{ background: "var(--warn-bg)", color: "var(--warn)", borderColor: "transparent" }}>
      <${AlertTriangle} size=${18} /> ${t("Camera diagnosis unavailable offline", "التشخيص بالكاميرا غير متاح بدون اتصال")}
    </div>`;

  function pick(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const fail = () => setError(t("This photo couldn't be opened. Try another one, or a screenshot of it.", "تعذّر فتح هذه الصورة. جرّب صورة أخرى أو لقطة شاشة لها."));
    setResult(null);
    setSaved(false);
    setError(null);
    onResult && onResult(null);
    const reader = new FileReader();
    // Shrink straight away: phone photos are huge, and this also turns HEIC into JPEG.
    reader.onload = () => shrinkPhoto(reader.result, 1600).then(setImage).catch(fail);
    reader.onerror = fail;
    reader.readAsDataURL(file);
  }

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const r = await runDiagnosisModel(image, type);
      setResult(r);
      onResult && onResult(r.unsure ? null : r, image);
    } catch (e) {
      const msg = e.message || "";
      const isModelMissing =
        msg.includes("model.json") ||
        msg.includes("404") ||
        msg.includes("Failed to fetch") ||
        msg.includes("NetworkError");
      if (isModelMissing) {
        setError(type === "camel"
          ? t(
            "Camel model file not found. It should be at models/camel/camel_triage_model.onnx.",
            "ملف نموذج الإبل غير موجود. يجب أن يكون في models/camel/camel_triage_model.onnx."
          )
          : t(
            "Model files not found. Run the Colab notebook (Cell 8), download palm_model.zip, and place the files in models/palm/. See HOW_TO_ADD_MODEL.txt.",
            "ملفات النموذج غير موجودة. شغّل الـ Colab notebook (خلية 8)، نزّل palm_model.zip، وضع الملفات في models/palm/. راجع HOW_TO_ADD_MODEL.txt."
          ));
      } else {
        setError(t("Diagnosis failed: " + msg, "فشل التشخيص: " + msg));
      }
    }
    setBusy(false);
  }

  // A real file input inside each label, so the phone opens the picker itself.
  // "capture" goes straight to the camera; without it you can pick a saved photo.
  const fileInput = (props) => html`<input class="file-input" type="file" accept="image/*" disabled=${busy}
    onClick=${(e) => { e.target.value = ""; }} onChange=${pick} ...${props} />`;

  return html`<div class="stack gap-12">
    ${image
      ? html`<img class="diag-preview" src=${image} alt="preview" />`
      : html`<label class="diag-drop">
          ${fileInput()}
          <${Camera} size=${30} />
          <div style=${{ fontWeight: 700 }}>${t("Add a photo", "أضف صورة")}</div>
          <div style=${{ fontSize: "13px" }}>${t(type === "camel" ? "Capture the camel clearly" : "Capture the affected fronds/trunk", type === "camel" ? "صوّر الناقة بوضوح" : "صوّر السعف/الجذع المصاب")}</div>
        </label>`}

    <div class="row gap-8">
      <label class="btn btn-ghost grow">${fileInput({ capture: "environment" })}<${Camera} size=${16} /> ${t("Camera", "الكاميرا")}</label>
      <label class="btn btn-ghost grow">${fileInput()}<${Gallery} size=${16} /> ${t("Gallery", "المعرض")}</label>
    </div>
    ${image && html`<button class="btn btn-primary btn-block" disabled=${busy} onClick=${run}>
      <${Icon} size=${16} /> ${busy ? t("Analyzing…", "جارٍ التحليل…") : t("Run Diagnosis", "تشغيل التشخيص")}
    </button>`}

    <div class="muted" style=${{ fontSize: "13px" }}>${t("Photos are sent to an online AI service (Groq) for a second check.", "تُرسل الصور إلى خدمة ذكاء اصطناعي عبر الإنترنت (Groq) لفحص إضافي.")}</div>

    ${error && html`<div class="vet-banner" style=${{ background: "var(--danger-bg)", color: "var(--danger)" }}>
      <${AlertTriangle} size=${18} /> ${error}
    </div>`}

    ${result && html`<${DiagnosisResult} result=${result} />`}

    ${result && !result.unsure && onSave &&
      html`<button class="btn btn-accent" disabled=${saved} onClick=${() => { onSave(result); setSaved(true); }}>
        <${FileText} size=${16} /> ${saved ? t("Saved to health log ✓", "حُفظ في السجل ✓") : t("Save to health log", "حفظ في السجل الصحي")}
      </button>`}
  </div>`;
}
