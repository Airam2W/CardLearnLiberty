import type { Card, FaceOptions, StudySettings } from "../../services/schoolCaseApi";
import type { Language } from "../../i18n/translations";


export const defaultSettings: StudySettings = {
  mix: "random", hardBase: "smart", voice: false,
  controls: "buttons", first: "front", mascot: "none",
};

export function faceOptions(options?: FaceOptions): FaceOptions {
  return {
    kind: "text", image: "", language: "en-US", speak: false, bold: false,
    italic: false, underline: false, color: "#263d59", ...options,
  };
}

export function speechLanguage(value: string | undefined, uiLanguage: Language): string {
  const defaults: Record<Language, string> = { es: "es-ES", ko: "ko-KR", en: "en-US", ja: "ja-JP" };
  return value && ["es-ES", "ko-KR", "en-US", "ja-JP"].includes(value) ? value : defaults[uiLanguage];
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function studyOrder(cards: Card[], settings: StudySettings): Card[] {
  const base = settings.mix === "hard" ? settings.hardBase : settings.mix;
  const ordered = shuffle(cards);
  if (base === "smart") {
    const difficulty = (card: Card) => {
      const errors = card.practice || 0;
      const total = errors + (card.remembered || 0);
      return total ? errors / total : 0.5;
    };
    ordered.sort((a, b) => difficulty(a) - difficulty(b));
  }
  if (settings.mix !== "hard") return ordered;
  const repeats = ordered.flatMap(card => Array.from({ length: Math.min(2, card.practice || 0) }, () => card));
  return [...ordered, ...repeats];
}

export async function imageData(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error("Invalid image");
  }
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.7, 0.55, 0.4, 0.25]) {
      const data = canvas.toDataURL("image/jpeg", quality);
      if (data.length <= 450000) return data;
    }
    throw new Error("Image too large");
  } finally { bitmap.close(); }
}

export function readFace(card: Card, side: "front" | "back", enabled: boolean) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const options = faceOptions(side === "front" ? card.frontOptions : card.backOptions);
  if (!enabled || options.kind !== "text" || !options.speak || !card[side].trim()) return;
  const utterance = new SpeechSynthesisUtterance(card[side]);
  utterance.lang = speechLanguage(options.language, "en");
  const base = utterance.lang.toLowerCase().split("-")[0];
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find(v => v.lang.toLowerCase() === utterance.lang.toLowerCase()) ||
    voices.find(v => v.lang.toLowerCase().split("-")[0] === base);
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}
