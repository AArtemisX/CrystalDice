// Settings dialog: graphics quality of the palace (config/graphics-quality.js). The choice is stored for this
// device and sent to the running scene as a "palace-quality" event, so it applies without a reload.
import { QUALITY_LABEL, readQualityChoice, resolveQuality, saveQualityChoice } from "../config/graphics-quality.js";

export function bindQualitySettings(doc = globalThis.document) {
  const select = doc?.getElementById("palace-quality");
  const note = doc?.getElementById("palace-quality-now");
  if (!select) return;
  const show = () => {
    const choice = readQualityChoice();
    select.value = choice;
    if (note) note.textContent = choice === "auto" ? `ตอนนี้ใช้ระดับ${QUALITY_LABEL[resolveQuality(choice)]}` : "";
  };
  show();
  select.addEventListener("change", () => {
    saveQualityChoice(select.value);
    show();
    globalThis.dispatchEvent(new CustomEvent("palace-quality", { detail: select.value }));
  });
  globalThis.addEventListener("palace-quality-changed", show); // auto stepped down while playing
  doc.getElementById("lobby-settings-button")?.addEventListener("click", show);
}
