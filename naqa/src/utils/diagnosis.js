import { runPalmInference } from "./palmModel.js";
import { runCamelInference } from "./camelModel.js";
import { checkPhoto, shrinkPhoto, isBlank, blankPhoto, combine } from "./photoCheck.js";
export { preloadPalmModel } from "./palmModel.js";
export { preloadCamelModel } from "./camelModel.js";

// Runs our trained model and the online photo check side by side, then merges
// the two. Without the photo check the trained model's answer stands alone.
export async function runDiagnosisModel(imageDataUrl, type) {
  const run = { palm: runPalmInference, camel: runCamelInference }[type];
  if (!run) throw new Error("Unknown diagnosis type: " + type);
  if (await isBlank(imageDataUrl)) return blankPhoto();
  const [own, vision] = await Promise.all([run(type === "palm" ? await shrinkPhoto(imageDataUrl) : imageDataUrl), checkPhoto(imageDataUrl, type)]);
  return combine(type, own, vision);
}

export function resultToNote(result, type) {
  const pct = Math.round((result.confidence || 0) * 100);
  const concerns = [...(result.signs || []), result.cause && `possible ${result.cause}`].filter(Boolean).join(", ");
  return (
    `AI ${type} scan: ${result.condition}${result.confidence == null ? "" : ` (${pct}% confidence)`}. ` +
    (concerns ? `Seen: ${concerns}. ` : "") +
    result.recommendation
  );
}
