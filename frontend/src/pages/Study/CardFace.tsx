import type { CSSProperties } from "react";
import type { Card } from "../../services/schoolCaseApi";
import { faceOptions, spokenLanguage } from "./studyData";

export function CardFace({ card, side, imageAlt }: {
  card: Card; side: "front" | "back"; imageAlt: string;
}) {
  const options = faceOptions(side === "front" ? card.frontOptions : card.backOptions);
  if (options.kind === "image") return <img className="card-face-image" src={options.image} alt={imageAlt}/>;
  const style: CSSProperties = {
    color: options.color, fontWeight: options.bold ? 750 : undefined,
    fontStyle: options.italic ? "italic" : undefined,
    textDecoration: options.underline ? "underline" : undefined,
  };
  return <span className="card-face-text" style={style} lang={options.language}>{card[side]}</span>;
}

export function readFace(card: Card, side: "front" | "back", enabled: boolean) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const options = faceOptions(side === "front" ? card.frontOptions : card.backOptions);
  if (!enabled || options.kind !== "text" || !options.speak || !card[side].trim()) return;
  const utterance = new SpeechSynthesisUtterance(card[side]);
  utterance.lang = options.language === "auto" ? spokenLanguage(card[side]) : options.language;
  const base = utterance.lang.toLowerCase().split("-")[0];
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find(v => v.lang.toLowerCase() === utterance.lang.toLowerCase()) ||
    voices.find(v => v.lang.toLowerCase().split("-")[0] === base);
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}
